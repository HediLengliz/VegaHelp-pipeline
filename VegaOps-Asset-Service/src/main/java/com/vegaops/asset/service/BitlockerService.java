package com.vegaops.asset.service;

import com.vegaops.asset.dto.request.BitlockerKeyRequest;
import com.vegaops.asset.dto.response.BitlockerKeyResponse;
import com.vegaops.asset.entity.Asset;
import com.vegaops.asset.entity.BitlockerKey;
import com.vegaops.asset.event.AssetEventPublisher;
import com.vegaops.asset.exception.AssetNotFoundException;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import com.vegaops.asset.exception.BitlockerKeyNotFoundException;
import com.vegaops.asset.repository.AssetRepository;
import com.vegaops.asset.repository.BitlockerKeyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.asset.integration.superops.SuperOpsAssetClient;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BitlockerService {

    private final BitlockerKeyRepository bitlockerKeyRepository;
    private final AssetRepository assetRepository;
    private final AssetEventPublisher eventPublisher;
    private final SuperOpsAssetClient superOpsClient;
    private final ObjectMapper objectMapper;

    // Store a new BitLocker recovery key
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

    // Retrieve BitLocker recovery key by asset ID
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

    // Retrieve BitLocker recovery key by asset tag
    @Transactional
    public BitlockerKeyResponse getKeyByAssetTag(String assetTag, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for asset tag: {} by user: {} - Reason: {}", assetTag, userName, reason);

        BitlockerKey key = bitlockerKeyRepository.findByAssetTag(assetTag)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for asset tag: " + assetTag));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    // Retrieve BitLocker recovery key by hostname
    @Transactional
    public BitlockerKeyResponse getKeyByHostname(String hostname, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for hostname: {} by user: {} - Reason: {}", hostname, userName, reason);

        BitlockerKey key = bitlockerKeyRepository.findByHostname(hostname)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("No BitLocker key found for hostname: " + hostname));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    // Retrieve BitLocker recovery key by recovery key ID
    @Transactional
    public BitlockerKeyResponse getKeyByRecoveryKeyId(String recoveryKeyId, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key by recovery key ID: {} by user: {}", recoveryKeyId, userName);

        BitlockerKey key = bitlockerKeyRepository.findByRecoveryKeyId(recoveryKeyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + recoveryKeyId));

        recordKeyAccess(key, userId, userName, reason);

        return mapToResponse(key, true);
    }

    // List all keys for an asset (without revealing the actual recovery key)
    @Transactional(readOnly = true)
    public List<BitlockerKeyResponse> listKeysByAssetId(UUID assetId) {
        return bitlockerKeyRepository.findByAssetId(assetId).stream()
                .map(key -> mapToResponse(key, false))
                .collect(Collectors.toList());
    }

    // Check if asset has BitLocker key
    @Transactional(readOnly = true)
    public boolean hasKey(UUID assetId) {
        return bitlockerKeyRepository.existsByAssetId(assetId);
    }

    // Delete BitLocker key by ID
    public void deleteKey(UUID keyId, String userId, String userName) {
        log.info("Deleting BitLocker key: {} by user: {}", keyId, userName);

        BitlockerKey key = bitlockerKeyRepository.findById(keyId)
                .orElseThrow(() -> new BitlockerKeyNotFoundException("BitLocker key not found: " + keyId));

        bitlockerKeyRepository.delete(key);
        log.info("BitLocker key deleted for asset: {}", key.getAssetTag());
    }

    // Delete all BitLocker keys for an asset
    public void deleteKeysByAssetId(UUID assetId, String userId, String userName) {
        log.info("Deleting all BitLocker keys for asset: {} by user: {}", assetId, userName);
        bitlockerKeyRepository.deleteByAssetId(assetId);
    }

    // Dual-source BitLocker key retrieval: DB first, then Active Directory via SuperOps
    @Transactional
    public Map<String, Object> getKeyFromDBOrAD(String computerName, String userId, String userName, String reason) {
        log.info("Retrieving BitLocker key for computer: {} - checking DB first, then AD", computerName);

        // Try local database first
        Optional<BitlockerKey> dbKey = bitlockerKeyRepository.findByHostname(computerName);
        if (dbKey.isPresent()) {
            BitlockerKey key = dbKey.get();
            recordKeyAccess(key, userId, userName, reason);
            Map<String, Object> result = new HashMap<>();
            result.put("source", "DATABASE");
            result.put("computerName", computerName);
            result.put("recoveryKey", key.getRecoveryKey());
            result.put("recoveryKeyId", key.getRecoveryKeyId());
            result.put("volumeLetter", key.getVolumeLetter());
            result.put("encryptionMethod", key.getEncryptionMethod());
            result.put("backupDate", key.getKeyBackupDate());
            result.put("assetTag", key.getAssetTag());
            log.info("BitLocker key found in local database for: {}", computerName);
            return result;
        }

        // Fall back to Active Directory via SuperOps PowerShell script
        log.info("No BitLocker key in DB for: {}, querying AD via SuperOps", computerName);
        return getKeyFromAD(computerName, userId, userName, reason);
    }

    // Retrieve BitLocker key from Active Directory via SuperOps PowerShell execution
    private Map<String, Object> getKeyFromAD(String computerName, String userId, String userName, String reason) {
        if (!superOpsClient.isEnabled()) {
            log.warn("SuperOps integration is disabled, cannot query AD for BitLocker key");
            Map<String, Object> result = new HashMap<>();
            result.put("source", "NONE");
            result.put("computerName", computerName);
            result.put("error", "SuperOps integration is disabled. No BitLocker key found in local database.");
            return result;
        }

        try {
            // Find asset by hostname to get SuperOps asset ID
            List<Asset> assets = assetRepository.findByHostname(computerName);
            if (assets.isEmpty()) {
                Map<String, Object> result = new HashMap<>();
                result.put("source", "NONE");
                result.put("computerName", computerName);
                result.put("error", "Asset not found for hostname: " + computerName);
                return result;
            }

            Asset asset = assets.get(0);
            String superOpsAssetId = asset.getSuperOpsAssetId();

            if (superOpsAssetId == null || superOpsAssetId.isEmpty()) {
                Map<String, Object> result = new HashMap<>();
                result.put("source", "NONE");
                result.put("computerName", computerName);
                result.put("error", "Asset exists but has no SuperOps ID. Cannot query AD.");
                return result;
            }

            // Execute PowerShell script on the Win Server 2022 VM via SuperOps
            // Script queries AD for msFVE-RecoveryInformation
            String scriptId = "bitlocker-recovery-key"; // SuperOps script ID
            Map<String, String> args = new HashMap<>();
            args.put("ComputerName", computerName);

            String rawResponse = superOpsClient.executeScript(superOpsAssetId, scriptId, args);

            if (rawResponse != null) {
                // Parse the raw JSON response from SuperOps
                JsonNode responseNode = objectMapper.readTree(rawResponse);
                JsonNode dataNode = responseNode.path("data").path("runScriptOnAsset");

                String status = dataNode.path("status").asText("");
                if ("Success".equalsIgnoreCase(status) || "SUCCESS".equalsIgnoreCase(status)) {
                    String output = dataNode.path("output").asText(rawResponse);
                    Map<String, Object> result = new HashMap<>();
                    result.put("source", "ACTIVE_DIRECTORY");
                    result.put("computerName", computerName);
                    result.put("recoveryKey", output);
                    result.put("assetTag", asset.getAssetTag());
                    result.put("retrievedAt", LocalDateTime.now());
                    result.put("retrievedBy", userName);
                    log.info("BitLocker key retrieved from AD for: {}", computerName);

                    // Publish audit event
                    eventPublisher.publishBitlockerADKeyAccessed(computerName, userId, userName, reason);
                    return result;
                } else {
                    String error = dataNode.path("error").asText("Script execution did not return success");
                    Map<String, Object> result = new HashMap<>();
                    result.put("source", "NONE");
                    result.put("computerName", computerName);
                    result.put("error", "Failed to retrieve BitLocker key from AD: " + error);
                    return result;
                }
            } else {
                Map<String, Object> result = new HashMap<>();
                result.put("source", "NONE");
                result.put("computerName", computerName);
                result.put("error", "No response from SuperOps script execution");
                return result;
            }
        } catch (Exception e) {
            log.error("Error retrieving BitLocker key from AD for: {}", computerName, e);
            Map<String, Object> result = new HashMap<>();
            result.put("source", "NONE");
            result.put("computerName", computerName);
            result.put("error", "Error querying AD: " + e.getMessage());
            return result;
        }
    }

    // Get audit logs for a specific computer's BitLocker key access
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAuditLogsByComputer(String computerName) {
        Optional<BitlockerKey> key = bitlockerKeyRepository.findByHostname(computerName);
        if (key.isEmpty()) {
            return List.of();
        }

        Map<String, Object> entry = new HashMap<>();
        entry.put("computerName", computerName);
        entry.put("lastAccessedAt", key.get().getLastAccessedAt());
        entry.put("lastAccessedBy", key.get().getLastAccessedBy());
        entry.put("lastAccessReason", key.get().getLastAccessReason());
        entry.put("accessCount", key.get().getAccessCount());
        return List.of(entry);
    }

    // Get recent BitLocker key access audit logs
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getRecentAuditLogs() {
        return bitlockerKeyRepository.findAll().stream()
                .filter(k -> k.getLastAccessedAt() != null)
                .sorted((a, b) -> b.getLastAccessedAt().compareTo(a.getLastAccessedAt()))
                .limit(50)
                .map(k -> {
                    Map<String, Object> entry = new HashMap<>();
                    entry.put("computerName", k.getHostname());
                    entry.put("assetTag", k.getAssetTag());
                    entry.put("lastAccessedAt", k.getLastAccessedAt());
                    entry.put("lastAccessedBy", k.getLastAccessedBy());
                    entry.put("lastAccessReason", k.getLastAccessReason());
                    entry.put("accessCount", k.getAccessCount());
                    return entry;
                })
                .collect(Collectors.toList());
    }

    // Get BitLocker statistics: total keys, by encryption method, access counts
    @Transactional(readOnly = true)
    public Map<String, Object> getStats() {
        List<BitlockerKey> allKeys = bitlockerKeyRepository.findAll();
        long totalKeys = allKeys.size();

        // Keys by encryption method
        Map<String, Long> byEncryptionMethod = allKeys.stream()
                .filter(k -> k.getEncryptionMethod() != null)
                .collect(Collectors.groupingBy(BitlockerKey::getEncryptionMethod, Collectors.counting()));

        // Keys by backup source
        Map<String, Long> bySource = allKeys.stream()
                .filter(k -> k.getBackupSource() != null)
                .collect(Collectors.groupingBy(BitlockerKey::getBackupSource, Collectors.counting()));

        // Total access count
        int totalAccessCount = allKeys.stream()
                .mapToInt(BitlockerKey::getAccessCount)
                .sum();

        // Recent accesses (last 24h and last 7d)
        LocalDateTime now = LocalDateTime.now();
        long accesses24h = allKeys.stream()
                .filter(k -> k.getLastAccessedAt() != null && k.getLastAccessedAt().isAfter(now.minusDays(1)))
                .count();
        long accesses7d = allKeys.stream()
                .filter(k -> k.getLastAccessedAt() != null && k.getLastAccessedAt().isAfter(now.minusDays(7)))
                .count();

        // Asset stats from asset repository
        long totalAssets = assetRepository.count();
        long assetsWithBitlocker = assetRepository.countWithBitlocker();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalKeys", totalKeys);
        stats.put("byEncryptionMethod", byEncryptionMethod);
        stats.put("bySource", bySource);
        stats.put("totalAccessCount", totalAccessCount);
        stats.put("recentAccesses24h", accesses24h);
        stats.put("recentAccesses7d", accesses7d);
        stats.put("totalAssets", totalAssets);
        stats.put("assetsWithBitlocker", assetsWithBitlocker);
        stats.put("assetsWithoutBitlocker", totalAssets - assetsWithBitlocker);
        return stats;
    }

    // Enable BitLocker on a remote computer via SuperOps PowerShell script execution
    public Map<String, Object> enableBitLocker(String computerName, String driveLetter, String userId, String userName) {
        log.info("Enabling BitLocker on {} drive {} by user {}", computerName, driveLetter, userName);

        if (!superOpsClient.isEnabled()) {
            Map<String, Object> result = new HashMap<>();
            result.put("success", false);
            result.put("error", "SuperOps integration is disabled");
            return result;
        }

        try {
            // Find asset by hostname to get SuperOps asset ID
            List<Asset> assets = assetRepository.findByHostname(computerName);
            if (assets.isEmpty()) {
                Map<String, Object> result = new HashMap<>();
                result.put("success", false);
                result.put("error", "Asset not found for hostname: " + computerName);
                return result;
            }

            Asset asset = assets.get(0);
            String superOpsAssetId = asset.getSuperOpsAssetId();

            if (superOpsAssetId == null || superOpsAssetId.isEmpty()) {
                Map<String, Object> result = new HashMap<>();
                result.put("success", false);
                result.put("error", "Asset has no SuperOps ID. Cannot execute remote script.");
                return result;
            }

            // Execute enable-BitLocker PowerShell script via SuperOps
            String scriptId = "enable-bitlocker";
            Map<String, String> args = new HashMap<>();
            args.put("DriveLetter", driveLetter != null ? driveLetter : "C:");

            String rawResponse = superOpsClient.executeScript(superOpsAssetId, scriptId, args);

            if (rawResponse != null) {
                JsonNode responseNode = objectMapper.readTree(rawResponse);
                JsonNode dataNode = responseNode.path("data").path("runScriptOnAsset");
                String status = dataNode.path("status").asText("");
                String activityId = dataNode.path("activityId").asText(null);

                if ("Success".equalsIgnoreCase(status) || "SUCCESS".equalsIgnoreCase(status)) {
                    // Update asset BitLocker status
                    asset.setBitlockerStatus(BitlockerStatus.ENABLED);
                    asset.setUpdatedBy(userId);
                    assetRepository.save(asset);

                    // Publish audit event
                    eventPublisher.publishBitlockerADKeyAccessed(computerName, userId, userName, "BitLocker enabled on " + driveLetter);

                    Map<String, Object> result = new HashMap<>();
                    result.put("success", true);
                    result.put("computerName", computerName);
                    result.put("message", "BitLocker enable command sent successfully");
                    result.put("activityId", activityId);
                    return result;
                } else {
                    String error = dataNode.path("error").asText("Script execution did not return success");
                    Map<String, Object> result = new HashMap<>();
                    result.put("success", false);
                    result.put("error", error);
                    result.put("activityId", activityId);
                    return result;
                }
            } else {
                Map<String, Object> result = new HashMap<>();
                result.put("success", false);
                result.put("error", "No response from SuperOps script execution");
                return result;
            }
        } catch (Exception e) {
            log.error("Error enabling BitLocker on {}: {}", computerName, e.getMessage(), e);
            Map<String, Object> result = new HashMap<>();
            result.put("success", false);
            result.put("error", "Error: " + e.getMessage());
            return result;
        }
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

