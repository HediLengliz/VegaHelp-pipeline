package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.request.RegisterMachineRequest;
import com.vegaops.bitlockerservice.dto.response.BitLockerActionResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerKeyResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerMachineResponse;
import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.integration.msgraph.MsGraphBitlockerClient;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsBitLockerClient;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsRmmClient;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsScriptClient;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import com.vegaops.bitlockerservice.repository.BitLockerMachineRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BitLockerService {

    private final MsGraphBitlockerClient msGraphBitlockerClient;
    private final SuperOpsBitLockerClient superOpsBitLockerClient;
    private final SuperOpsRmmClient superOpsRmmClient;
    private final SuperOpsScriptClient superOpsScriptClient;
    private final BitLockerMachineRepository machineRepository;
    private final BitLockerMachineService machineService;
    private final AuditService auditService;

    public BitLockerKeyResponse getBitLockerKeys(String computerName,
            String performedBy, String performedByName, String ipAddress) {

        log.info("Retrieving BitLocker recovery keys for computer={}", computerName);

        // Strategy 1: SuperOps RMM portal API (richest data — requires asset ID)
        if (superOpsRmmClient.isEnabled() && superOpsBitLockerClient.isEnabled()) {
            String assetId = superOpsBitLockerClient.resolveAssetId(computerName);
            if (assetId != null) {
                BitLockerKeyResponse rmmResponse = tryGetKeysViaRmm(assetId, computerName);
                if (rmmResponse != null) {
                    logAudit(rmmResponse.isSuccess()
                                    ? AuditAction.BITLOCKER_KEY_RETRIEVAL
                                    : AuditAction.BITLOCKER_LOOKUP_FAILED,
                            computerName, performedBy, performedByName, ipAddress,
                            rmmResponse.isSuccess(), rmmResponse.getKeysFound(),
                            rmmResponse.getError(), "Key retrieval via SuperOps RMM portal");
                    return rmmResponse;
                }
            }
        }

        // Strategy 2: SuperOps script execution (fallback — runs PS script on DC)
        if (superOpsScriptClient.isEnabled()) {
            BitLockerKeyResponse scriptResponse = tryGetKeysViaScript(computerName);
            if (scriptResponse != null) {
                logAudit(scriptResponse.isSuccess()
                                ? AuditAction.BITLOCKER_KEY_RETRIEVAL
                                : AuditAction.BITLOCKER_LOOKUP_FAILED,
                        computerName, performedBy, performedByName, ipAddress,
                        scriptResponse.isSuccess(), scriptResponse.getKeysFound(),
                        scriptResponse.getError(), "Key retrieval via SuperOps script (fallback)");
                return scriptResponse;
            }
        }

        // Strategy 3: MS Graph / Azure AD (last resort)
        if (msGraphBitlockerClient.isEnabled()) {
            BitLockerKeyResponse msGraphResponse = tryGetKeysFromMsGraph(computerName);
            if (msGraphResponse != null) {
                AuditAction action = msGraphResponse.getKeysFound() > 0
                        ? AuditAction.BITLOCKER_KEY_RETRIEVAL
                        : AuditAction.BITLOCKER_KEY_NOT_FOUND;
                logAudit(action, computerName, performedBy, performedByName, ipAddress,
                        msGraphResponse.isSuccess(), msGraphResponse.getKeysFound(),
                        msGraphResponse.getError(), "Key retrieval via MS Graph (fallback)");
                return msGraphResponse;
            }
        }

        // All strategies exhausted
        BitLockerKeyResponse failResponse = BitLockerKeyResponse.builder()
                .success(false)
                .computerName(computerName)
                .keysFound(0)
                .error("All key retrieval strategies exhausted (RMM portal, SuperOps script, MS Graph)")
                .timestamp(LocalDateTime.now())
                .build();

        logAudit(AuditAction.BITLOCKER_LOOKUP_FAILED, computerName, performedBy,
                performedByName, ipAddress, false, 0,
                failResponse.getError(), "All key retrieval strategies exhausted");

        return failResponse;
    }

    /** Retrieve keys by hostname — alias for getBitLockerKeys with system user context. */
    public BitLockerKeyResponse getKeysByHostname(String hostname, String performedBy,
                                                   String performedByName, String ipAddress) {
        return getBitLockerKeys(hostname, performedBy, performedByName, ipAddress);
    }

    /** Retrieve keys by asset tag — resolves tag to hostname via SuperOps, then fetches keys. */
    public BitLockerKeyResponse getKeysByAssetTag(String assetTag, String performedBy,
                                                   String performedByName, String ipAddress) {
        if (superOpsBitLockerClient.isEnabled()) {
            String assetId = superOpsBitLockerClient.resolveAssetId(assetTag);
            if (assetId != null) {
                SuperOpsBitLockerClient.AssetInfo info = superOpsBitLockerClient.getAssetInfo(assetId);
                if (info != null && info.name() != null) {
                    BitLockerKeyResponse response = getBitLockerKeys(info.name(), performedBy, performedByName, ipAddress);
                    response.setAssetTag(assetTag);
                    return response;
                }
            }
        }
        return BitLockerKeyResponse.builder()
                .success(false)
                .computerName(assetTag)
                .assetTag(assetTag)
                .keysFound(0)
                .source("NONE")
                .error("Could not resolve asset tag to a computer name")
                .timestamp(LocalDateTime.now())
                .build();
    }

    /** Retrieve keys by SuperOps asset ID — tries RMM portal directly, then resolves to hostname. */
    public BitLockerKeyResponse getKeysByAssetId(String assetId, String performedBy,
                                                  String performedByName, String ipAddress) {
        // Try RMM portal directly with the asset ID (no name resolution needed)
        if (superOpsRmmClient.isEnabled()) {
            BitLockerKeyResponse rmmResponse = tryGetKeysViaRmm(assetId, null);
            if (rmmResponse != null) {
                logAudit(rmmResponse.isSuccess()
                                ? AuditAction.BITLOCKER_KEY_RETRIEVAL
                                : AuditAction.BITLOCKER_LOOKUP_FAILED,
                        rmmResponse.getComputerName(), performedBy, performedByName, ipAddress,
                        rmmResponse.isSuccess(), rmmResponse.getKeysFound(),
                        rmmResponse.getError(), "Key retrieval via RMM portal (by asset ID)");
                return rmmResponse;
            }
        }

        // Fallback: resolve asset ID to hostname, then use full fallback chain
        if (superOpsBitLockerClient.isEnabled()) {
            SuperOpsBitLockerClient.AssetInfo info = superOpsBitLockerClient.getAssetInfo(assetId);
            if (info != null && info.name() != null) {
                return getBitLockerKeys(info.name(), performedBy, performedByName, ipAddress);
            }
        }
        return BitLockerKeyResponse.builder()
                .success(false)
                .keysFound(0)
                .source("NONE")
                .error("Could not retrieve BitLocker info for asset ID: " + assetId)
                .timestamp(LocalDateTime.now())
                .build();
    }

    /** List keys for an asset without revealing recovery passwords. */
    public BitLockerKeyResponse listKeysByAssetId(String assetId) {
        BitLockerKeyResponse full = getKeysByAssetId(assetId, "system", "System", null);
        if (full.getRecoveryKeys() != null) {
            List<BitLockerKeyResponse.RecoveryKey> redacted = full.getRecoveryKeys().stream()
                    .map(k -> BitLockerKeyResponse.RecoveryKey.builder()
                            .keyId(k.getKeyId())
                            .createdDate(k.getCreatedDate())
                            .recoveryPassword("********")
                            .build())
                    .toList();
            full.setRecoveryKeys(redacted);
            full.setRecoveryKey(null);
        }
        return full;
    }

    /** Check if a recovery key exists for a given asset. */
    public boolean hasKeyForAsset(String assetId) {
        BitLockerKeyResponse response = getKeysByAssetId(assetId, "system", "System", null);
        return response.isSuccess() && response.getKeysFound() > 0;
    }

    /** Enable BitLocker on a computer, auto-registering the machine if needed. */
    public BitLockerActionResponse enableBitLocker(String computerName, String performedBy) {
        try {
            ensureMachineRegistered(computerName, performedBy);
            BitLockerMachineResponse result = machineService.enableBitLocker(computerName, performedBy);
            return BitLockerActionResponse.builder()
                    .success(true)
                    .computerName(computerName)
                    .status(result.getStatus() != null ? result.getStatus().name() : "ENCRYPTING")
                    .message("BitLocker enable command sent")
                    .build();
        } catch (Exception e) {
            log.error("Enable BitLocker failed for {}: {}", computerName, e.getMessage());
            return BitLockerActionResponse.builder()
                    .success(false)
                    .computerName(computerName)
                    .error(e.getMessage())
                    .build();
        }
    }

    /** Disable BitLocker on a computer, auto-registering the machine if needed. */
    public BitLockerActionResponse disableBitLocker(String computerName, String performedBy) {
        try {
            ensureMachineRegistered(computerName, performedBy);
            BitLockerMachineResponse result = machineService.disableBitLocker(computerName, performedBy);
            return BitLockerActionResponse.builder()
                    .success(true)
                    .computerName(computerName)
                    .status(result.getStatus() != null ? result.getStatus().name() : "DECRYPTING")
                    .message("BitLocker disable command sent")
                    .build();
        } catch (Exception e) {
            log.error("Disable BitLocker failed for {}: {}", computerName, e.getMessage());
            return BitLockerActionResponse.builder()
                    .success(false)
                    .computerName(computerName)
                    .error(e.getMessage())
                    .build();
        }
    }

    private void ensureMachineRegistered(String computerName, String createdBy) {
        if (!machineRepository.existsByComputerName(computerName)) {
            log.info("Auto-registering machine {} for BitLocker operation", computerName);
            machineService.registerMachine(RegisterMachineRequest.builder()
                    .computerName(computerName)
                    .userId(createdBy)
                    .userName(createdBy)
                    .build(), createdBy);
        }
    }

    // ─── Private helpers ─────────────────────────────────────────────────────────

    private BitLockerKeyResponse tryGetKeysViaRmm(String assetId, String computerName) {
        try {
            List<SuperOpsRmmClient.BitLockerDriveInfo> drives = superOpsRmmClient.getAssetBitlockerInfo(assetId);
            if (drives.isEmpty()) {
                log.debug("RMM portal returned no BitLocker info for asset {}", assetId);
                return null;
            }

            // Collect all recovery keys across all drives
            List<BitLockerKeyResponse.RecoveryKey> allKeys = new ArrayList<>();
            StringBuilder statusInfo = new StringBuilder();

            for (SuperOpsRmmClient.BitLockerDriveInfo drive : drives) {
                if (drive.hasRecoveryKeys()) {
                    for (String key : drive.recoveryKeys()) {
                        allKeys.add(BitLockerKeyResponse.RecoveryKey.builder()
                                .recoveryPassword(key)
                                .keyId(drive.drive())
                                .build());
                    }
                }
                statusInfo.append(String.format("[%s] Protection: %s, Volume: %s, Lock: %s, Method: %s; ",
                        drive.drive(),
                        drive.protStatusLabel() != null ? drive.protStatusLabel() : drive.protStatus(),
                        drive.volumeStatusLabel() != null ? drive.volumeStatusLabel() : drive.volumeStatus(),
                        drive.lockStatusLabel() != null ? drive.lockStatusLabel() : drive.lockStatus(),
                        drive.encMethod()));
            }

            String firstKey = allKeys.isEmpty() ? null : allKeys.get(0).getRecoveryPassword();

            return BitLockerKeyResponse.builder()
                    .success(true)
                    .computerName(computerName)
                    .keysFound(allKeys.size())
                    .recoveryKey(firstKey)
                    .source("SUPEROPS_RMM")
                    .message(statusInfo.toString().trim())
                    .recoveryKeys(allKeys)
                    .timestamp(LocalDateTime.now())
                    .build();

        } catch (Exception e) {
            log.error("RMM portal key retrieval failed for asset {}: {}", assetId, e.getMessage());
            return null;
        }
    }

    private BitLockerKeyResponse tryGetKeysViaScript(String computerName) {
        try {
            ScriptExecutionResponse result = superOpsScriptClient.getBitLockerKey(computerName);
            if (result.isSuccess()) {
                String key = result.getOutput();
                return BitLockerKeyResponse.builder()
                        .success(true)
                        .computerName(computerName)
                        .keysFound(key != null ? 1 : 0)
                        .recoveryKey(key)
                        .source("AD")
                        .message("Script executed on DC — activityId: " + result.getActivityId())
                        .timestamp(LocalDateTime.now())
                        .build();
            }
            log.debug("SuperOps script execution failed for {}: {}", computerName, result.getErrorMessage());
            return null;
        } catch (Exception e) {
            log.error("SuperOps script key retrieval failed for {}: {}", computerName, e.getMessage());
            return null;
        }
    }

    private BitLockerKeyResponse tryGetKeysFromMsGraph(String computerName) {
        try {
            var msKeys = msGraphBitlockerClient.getRecoveryKeys(computerName);

            List<BitLockerKeyResponse.RecoveryKey> keys = msKeys.stream()
                    .map(k -> BitLockerKeyResponse.RecoveryKey.builder()
                            .keyId(k.keyId())
                            .recoveryPassword(k.recoveryPassword())
                            .createdDate(k.createdDate())
                            .build())
                    .toList();

            String firstKey = keys.isEmpty() ? null : keys.get(0).getRecoveryPassword();

            return BitLockerKeyResponse.builder()
                    .success(true)
                    .computerName(computerName)
                    .keysFound(keys.size())
                    .recoveryKey(firstKey)
                    .source("DATABASE")
                    .message(keys.isEmpty()
                            ? "No BitLocker recovery keys found in Azure AD"
                            : "Found " + keys.size() + " recovery key(s) in Azure AD")
                    .recoveryKeys(keys)
                    .timestamp(LocalDateTime.now())
                    .build();

        } catch (Exception e) {
            log.error("MS Graph key retrieval failed for {}: {}", computerName, e.getMessage());
            return null;
        }
    }

    private void logAudit(AuditAction action, String computerName, String performedBy,
                          String performedByName, String ipAddress, boolean success,
                          int keysFound, String errorMessage, String details) {
        auditService.logAction(action, computerName, performedBy, performedByName,
                ipAddress, success, keysFound, errorMessage, details, null);
    }
}
