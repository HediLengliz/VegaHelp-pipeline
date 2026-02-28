package com.vegaops.asset.service;

import com.vegaops.asset.dto.request.BitlockerKeyRequest;
import com.vegaops.asset.dto.response.BitlockerKeyResponse;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.BitlockerKey;
import com.vegaops.asset.event.AssetEventPublisher;
import com.vegaops.asset.exception.AssetNotFoundException;
import com.vegaops.asset.exception.BitlockerKeyNotFoundException;
import com.vegaops.asset.integration.msgraph.MsGraphBitlockerClient;
import com.vegaops.asset.integration.msgraph.MsGraphBitlockerKey;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.repository.BitlockerKeyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BitlockerService {

    private static final String BACKUP_SOURCE_AZURE_AD = "AzureAD";
    private static final String BACKUP_SOURCE_MANUAL   = "Manual";

    private final BitlockerKeyRepository bitlockerKeyRepository;
    private final AssetRepository assetRepository;
    private final AssetEventPublisher eventPublisher;
    private final MsGraphBitlockerClient msGraphBitlockerClient;

    // ─── Store ────────────────────────────────────────────────────────────────────

    public BitlockerKeyResponse storeKey(BitlockerKeyRequest request, String userId, String userName) {
        log.info("Storing BitLocker key for asset={} by user={}", request.getAssetId(), userName);

        Asset asset = assetRepository.findById(request.getAssetId())
                .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + request.getAssetId()));

        if (bitlockerKeyRepository.findByRecoveryKeyId(request.getRecoveryKeyId()).isPresent()) {
            throw new IllegalArgumentException("Recovery key ID already exists: " + request.getRecoveryKeyId());
        }

        BitlockerKey key = BitlockerKey.builder()
                .assetId(asset.getId())
                .assetTag(asset.getAssetTag())
                .hostname(asset.getHostname())
                .recoveryKeyId(request.getRecoveryKeyId())
                .recoveryKey(request.getRecoveryKey())
                .volumeId(request.getVolumeId())
                .volumeLetter(request.getVolumeLetter())
                .encryptionMethod(request.getEncryptionMethod())
                .keyCreatedDate(LocalDateTime.now())
                .keyBackupDate(LocalDateTime.now())
                .backedUpBy(userName)
                .backupSource(request.getBackupSource() != null ? request.getBackupSource() : BACKUP_SOURCE_MANUAL)
                .accessCount(0)
                .build();

        key = bitlockerKeyRepository.save(key);
        eventPublisher.publishBitlockerKeyStored(key, userName);

        log.info("BitLocker key stored for asset={}", asset.getAssetTag());
        return mapToResponse(key, false);
    }

    // ─── Retrieve ─────────────────────────────────────────────────────────────────

    @Transactional
    public BitlockerKeyResponse getKeyByAssetId(UUID assetId, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for asset={} by user={}", assetId, userName);

        List<BitlockerKey> keys = bitlockerKeyRepository.findByAssetId(assetId);
        if (!keys.isEmpty()) {
            return accessAndReturn(keys.get(0), userId, userName, reason);
        }

        // Fallback: try Azure AD via MS Graph using the asset's Azure AD device ID
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new AssetNotFoundException("Asset not found: " + assetId));

        if (asset.getAzureAdDeviceId() != null && msGraphBitlockerClient.isEnabled()) {
            BitlockerKeyResponse fromGraph = fetchFromMsGraph(asset, userId, userName, reason);
            if (fromGraph != null) return fromGraph;
        }

        throw new BitlockerKeyNotFoundException("No BitLocker key found for asset: " + assetId);
    }

    @Transactional
    public BitlockerKeyResponse getKeyByAssetTag(String assetTag, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for assetTag={} by user={}", assetTag, userName);

        BitlockerKey key = bitlockerKeyRepository.findByAssetTag(assetTag)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for assetTag: " + assetTag));

        return accessAndReturn(key, userId, userName, reason);
    }

    @Transactional
    public BitlockerKeyResponse getKeyByHostname(String hostname, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for hostname={} by user={}", hostname, userName);

        BitlockerKey key = bitlockerKeyRepository.findByHostname(hostname)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for hostname: " + hostname));

        return accessAndReturn(key, userId, userName, reason);
    }

    @Transactional
    public BitlockerKeyResponse getKeyByRecoveryKeyId(String recoveryKeyId, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key by recoveryKeyId={} by user={}", recoveryKeyId, userName);

        BitlockerKey key = bitlockerKeyRepository.findByRecoveryKeyId(recoveryKeyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + recoveryKeyId));

        return accessAndReturn(key, userId, userName, reason);
    }

    // ─── List / Exists ────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<BitlockerKeyResponse> listKeysByAssetId(UUID assetId) {
        return bitlockerKeyRepository.findByAssetId(assetId).stream()
                .map(key -> mapToResponse(key, false))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public boolean hasKey(UUID assetId) {
        return bitlockerKeyRepository.existsByAssetId(assetId);
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────

    public void deleteKey(UUID keyId, String userId, String userName) {
        log.info("Deleting BitLocker key={} by user={}", keyId, userName);
        BitlockerKey key = bitlockerKeyRepository.findById(keyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + keyId));
        bitlockerKeyRepository.delete(key);
        log.info("BitLocker key deleted for asset={}", key.getAssetTag());
    }

    public void deleteKeysByAssetId(UUID assetId, String userId, String userName) {
        log.info("Deleting all BitLocker keys for asset={} by user={}", assetId, userName);
        bitlockerKeyRepository.deleteByAssetId(assetId);
    }

    // ─── Audit / Stats ────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAuditLogsByComputer(String computerName) {
        return bitlockerKeyRepository.findByHostname(computerName)
                .map(key -> List.of(buildAuditEntry(key)))
                .orElse(List.of());
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRecentAuditLogs() {
        return bitlockerKeyRepository.findAll().stream()
                .filter(k -> k.getLastAccessedAt() != null)
                .sorted(Comparator.comparing(BitlockerKey::getLastAccessedAt).reversed())
                .limit(50)
                .map(this::buildAuditEntry)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        List<BitlockerKey> allKeys = bitlockerKeyRepository.findAll();

        LocalDateTime now = LocalDateTime.now();
        long accesses24h = allKeys.stream()
                .filter(k -> k.getLastAccessedAt() != null && k.getLastAccessedAt().isAfter(now.minusDays(1)))
                .count();
        long accesses7d = allKeys.stream()
                .filter(k -> k.getLastAccessedAt() != null && k.getLastAccessedAt().isAfter(now.minusDays(7)))
                .count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalKeys", (long) allKeys.size());
        stats.put("byEncryptionMethod", groupByField(allKeys, BitlockerKey::getEncryptionMethod));
        stats.put("bySource", groupByField(allKeys, BitlockerKey::getBackupSource));
        stats.put("totalAccessCount", allKeys.stream().mapToInt(BitlockerKey::getAccessCount).sum());
        stats.put("recentAccesses24h", accesses24h);
        stats.put("recentAccesses7d", accesses7d);
        stats.put("totalAssets", assetRepository.count());
        stats.put("assetsWithBitlocker", assetRepository.countWithBitlocker());
        stats.put("assetsWithoutBitlocker", assetRepository.count() - assetRepository.countWithBitlocker());
        return stats;
    }

    // ─── Private helpers ──────────────────────────────────────────────────────────

    private BitlockerKeyResponse accessAndReturn(BitlockerKey key, String userId, String userName, String reason) {
        recordKeyAccess(key, userId, userName, reason);
        return mapToResponse(key, true);
    }

    private void recordKeyAccess(BitlockerKey key, String userId, String userName, String reason) {
        key.setAccessCount(key.getAccessCount() + 1);
        key.setLastAccessedAt(LocalDateTime.now());
        key.setLastAccessedBy(userName);
        key.setLastAccessReason(reason);
        bitlockerKeyRepository.save(key);
        eventPublisher.publishBitlockerKeyAccessed(key, userId, userName, reason);
    }

    /**
     * Attempts to pull BitLocker recovery key from Azure AD via MS Graph,
     * stores a local copy, and returns the response.
     */
    private BitlockerKeyResponse fetchFromMsGraph(Asset asset, String userId, String userName, String reason) {
        log.info("Trying MS Graph for BitLocker key: azureAdDeviceId={}", asset.getAzureAdDeviceId());

        List<MsGraphBitlockerKey> msKeys = msGraphBitlockerClient.findRecoveryKeysByDeviceId(asset.getAzureAdDeviceId());
        if (msKeys.isEmpty()) {
            log.debug("No BitLocker keys found in Azure AD for device={}", asset.getAzureAdDeviceId());
            return null;
        }

        MsGraphBitlockerKey msKey = msKeys.get(0);
        String recoveryKeyValue = msGraphBitlockerClient.getRecoveryKey(msKey.getId());

        // Persist locally so future lookups skip the Graph call
        BitlockerKey localKey = BitlockerKey.builder()
                .assetId(asset.getId())
                .assetTag(asset.getAssetTag())
                .hostname(asset.getHostname())
                .recoveryKeyId(msKey.getId())
                .recoveryKey(recoveryKeyValue)
                .keyCreatedDate(LocalDateTime.now())
                .keyBackupDate(LocalDateTime.now())
                .backedUpBy("AzureAD-Sync")
                .backupSource(BACKUP_SOURCE_AZURE_AD)
                .accessCount(0)
                .build();

        localKey = bitlockerKeyRepository.save(localKey);
        recordKeyAccess(localKey, userId, userName, reason);

        log.info("BitLocker key pulled from Azure AD and cached locally for asset={}", asset.getAssetTag());
        return mapToResponse(localKey, true);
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

    private Map<String, Object> buildAuditEntry(BitlockerKey key) {
        Map<String, Object> entry = new HashMap<>();
        entry.put("computerName", key.getHostname());
        entry.put("assetTag", key.getAssetTag());
        entry.put("lastAccessedAt", key.getLastAccessedAt());
        entry.put("lastAccessedBy", key.getLastAccessedBy());
        entry.put("lastAccessReason", key.getLastAccessReason());
        entry.put("accessCount", key.getAccessCount());
        return entry;
    }

    private <T> Map<String, Long> groupByField(List<BitlockerKey> keys,
            java.util.function.Function<BitlockerKey, T> classifier) {
        return keys.stream()
                .filter(k -> classifier.apply(k) != null)
                .collect(Collectors.groupingBy(
                        k -> String.valueOf(classifier.apply(k)),
                        Collectors.counting()));
    }
}
