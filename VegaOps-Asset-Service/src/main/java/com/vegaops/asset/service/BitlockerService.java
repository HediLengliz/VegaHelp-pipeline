package com.vegaops.asset.service;

import com.vegaops.asset.dto.request.BitlockerKeyRequest;
import com.vegaops.asset.dto.response.BitlockerKeyResponse;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.BitlockerKey;
import com.vegaops.asset.event.AssetEventPublisher;
import com.vegaops.asset.exception.AssetNotFoundException;
import com.vegaops.asset.exception.BitlockerKeyNotFoundException;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.repository.BitlockerKeyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BitlockerService {

    private final BitlockerKeyRepository bitlockerKeyRepository;
    private final AssetRepository assetRepository;
    private final AssetEventPublisher eventPublisher;

    /**
     * Store a new BitLocker recovery key
     */
    public BitlockerKeyResponse storeKey(BitlockerKeyRequest request, String userId, String userName) {
        log.info("Storing BitLocker key for asset: {} by user: {}", request.getAssetId(), userName);

        // Validate asset exists
        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + request.getAssetId()));

        // Check if key already exists for this recovery key ID
        if (bitlockerKeyRepository.findByRecoveryKeyId(request.getRecoveryKeyId()).isPresent()) {
            throw new IllegalArgumentException("Recovery key ID already exists: " + request.getRecoveryKeyId());
        }

        BitlockerKey key = BitlockerKey.builder()
                .assetId(asset.getId())
                .assetTag(asset.getAssetTag())
                .hostname(asset.getHostname())
                .recoveryKeyId(request.getRecoveryKeyId())
                .recoveryKey(request.getRecoveryKey()) // TODO: Encrypt before storing
                .volumeId(request.getVolumeId())
                .volumeLetter(request.getVolumeLetter())
                .encryptionMethod(request.getEncryptionMethod())
                .keyCreatedDate(LocalDateTime.now())
                .keyBackupDate(LocalDateTime.now())
                .backedUpBy(userName)
                .backupSource(request.getBackupSource() != null ? request.getBackupSource() : "Manual")
                .accessCount(0)
                .build();

        key = bitlockerKeyRepository.save(key);

        // Publish event
        eventPublisher.publishBitlockerKeyStored(key, userName);

        log.info("BitLocker key stored successfully for asset: {}", asset.getAssetTag());
        return mapToResponse(key, false);
    }

    /**
     * Retrieve BitLocker recovery key by asset ID
     */
    @Transactional
    public BitlockerKeyResponse getKeyByAssetId(UUID assetId, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for asset: {} by user: {} - Reason: {}", assetId, userName, reason);

        List<BitlockerKey> keys = bitlockerKeyRepository.findByAssetId(assetId);
        if (keys.isEmpty()) {
            throw new BitlockerKeyNotFoundException("No BitLocker key found for asset: " + assetId);
        }

        BitlockerKey key = keys.get(0); // Get the first (most recent) key
        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    /**
     * Retrieve BitLocker recovery key by asset tag
     */
    @Transactional
    public BitlockerKeyResponse getKeyByAssetTag(String assetTag, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for asset tag: {} by user: {} - Reason: {}", assetTag, userName, reason);

        BitlockerKey key = bitlockerKeyRepository.findByAssetTag(assetTag)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for asset tag: " + assetTag));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    /**
     * Retrieve BitLocker recovery key by hostname
     */
    @Transactional
    public BitlockerKeyResponse getKeyByHostname(String hostname, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for hostname: {} by user: {} - Reason: {}", hostname, userName, reason);

        BitlockerKey key = bitlockerKeyRepository.findByHostname(hostname)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for hostname: " + hostname));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    /**
     * Retrieve BitLocker recovery key by recovery key ID
     */
    @Transactional
    public BitlockerKeyResponse getKeyByRecoveryKeyId(String recoveryKeyId, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key by recovery key ID: {} by user: {}", recoveryKeyId, userName);

        BitlockerKey key = bitlockerKeyRepository.findByRecoveryKeyId(recoveryKeyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + recoveryKeyId));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    /**
     * List all keys for an asset (without revealing the actual recovery key)
     */
    @Transactional(readOnly = true)
    public List<BitlockerKeyResponse> listKeysByAssetId(UUID assetId) {
        return bitlockerKeyRepository.findByAssetId(assetId).stream()
                .map(key -> mapToResponse(key, false))
                .collect(Collectors.toList());
    }

    /**
     * Check if asset has BitLocker key
     */
    @Transactional(readOnly = true)
    public boolean hasKey(UUID assetId) {
        return bitlockerKeyRepository.existsByAssetId(assetId);
    }

    /**
     * Delete BitLocker key by ID
     */
    public void deleteKey(UUID keyId, String userId, String userName) {
        log.info("Deleting BitLocker key: {} by user: {}", keyId, userName);

        BitlockerKey key = bitlockerKeyRepository.findById(keyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + keyId));

        bitlockerKeyRepository.delete(key);
        log.info("BitLocker key deleted for asset: {}", key.getAssetTag());
    }

    /**
     * Delete all BitLocker keys for an asset
     */
    public void deleteKeysByAssetId(UUID assetId, String userId, String userName) {
        log.info("Deleting all BitLocker keys for asset: {} by user: {}", assetId, userName);
        bitlockerKeyRepository.deleteByAssetId(assetId);
    }

    // ═══════════════════════════════════════════════════════════════════
    // HELPER METHODS
    // ═══════════════════════════════════════════════════════════════════

    private void recordKeyAccess(BitlockerKey key, String userId, String userName, String reason) {
        key.setAccessCount(key.getAccessCount() + 1);
        key.setLastAccessedAt(LocalDateTime.now());
        key.setLastAccessedBy(userName);
        key.setLastAccessReason(reason);
        bitlockerKeyRepository.save(key);

        // Publish audit event for sensitive data access
        eventPublisher.publishBitlockerKeyAccessed(key, userId, userName, reason);
    }

    private BitlockerKeyResponse mapToResponse(BitlockerKey key, boolean includeRecoveryKey) {
        return BitlockerKeyResponse.builder()
                .id(key.getId())
                .assetId(key.getAssetId())
                .assetTag(key.getAssetTag())
                .hostname(key.getHostname())
                .recoveryKeyId(key.getRecoveryKeyId())
                .recoveryKey(includeRecoveryKey ? key.getRecoveryKey() : null)
                .volumeLetter(key.getVolumeLetter())
                .encryptionMethod(key.getEncryptionMethod())
                .keyBackupDate(key.getKeyBackupDate())
                .backupSource(key.getBackupSource())
                .accessCount(key.getAccessCount())
                .lastAccessedAt(key.getLastAccessedAt())
                .build();
    }
}

