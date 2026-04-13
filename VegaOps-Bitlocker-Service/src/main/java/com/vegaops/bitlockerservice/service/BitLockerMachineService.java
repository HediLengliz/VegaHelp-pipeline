package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.request.RegisterMachineRequest;
import com.vegaops.bitlockerservice.dto.response.BitLockerMachineResponse;
import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import com.vegaops.bitlockerservice.integration.msgraph.MsGraphBitlockerClient;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsScriptClient;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import com.vegaops.bitlockerservice.repository.BitLockerMachineRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BitLockerMachineService {

    private final BitLockerMachineRepository machineRepository;
    private final MsGraphBitlockerClient msGraphClient;
    private final SuperOpsScriptClient superOpsClient;
    private final AuditService auditService;

    @Transactional
    public BitLockerMachineResponse registerMachine(RegisterMachineRequest request, String createdBy) {
        if (machineRepository.existsByComputerName(request.getComputerName())) {
            throw new IllegalStateException("Machine already registered: " + request.getComputerName());
        }

        BitLockerMachine machine = BitLockerMachine.builder()
                .computerName(request.getComputerName())
                .userId(request.getUserId())
                .userName(request.getUserName())
                .userEmail(request.getUserEmail())
                .adUsername(request.getAdUsername())
                .status(BitlockerStatus.UNKNOWN)
                .notes(request.getNotes())
                .createdBy(createdBy)
                .build();

        machine = machineRepository.save(machine);
        log.info("Registered BitLocker machine={} for user={}", machine.getComputerName(), machine.getUserName());
        return BitLockerMachineResponse.fromEntity(machine);
    }

    public List<BitLockerMachineResponse> getAllMachines() {
        return machineRepository.findAll().stream()
                .map(BitLockerMachineResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<BitLockerMachineResponse> getMachinesByUser(String userId) {
        return machineRepository.findByUserId(userId).stream()
                .map(BitLockerMachineResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public BitLockerMachineResponse getMachine(String computerName) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));
        return BitLockerMachineResponse.fromEntity(machine);
    }

    /**
     * Enable BitLocker on a machine.
     * Strategy: Try MS Graph/Intune first, fall back to SuperOps script execution.
     * Updates local DB status regardless of remote execution result.
     */
    @Transactional
    public BitLockerMachineResponse enableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        machine.setStatus(BitlockerStatus.ENCRYPTING);
        machine.setUpdatedBy(updatedBy);
        machineRepository.save(machine);

        auditService.logAction(AuditAction.BITLOCKER_ENABLE_INITIATED, computerName,
                updatedBy, updatedBy, null, true, 0,
                null, "BitLocker enable initiated", null);

        boolean remoteSuccess = false;
        String source = "none";

        // Strategy 1: Try MS Graph / Intune
        if (msGraphClient.isEnabled()) {
            try {
                remoteSuccess = msGraphClient.triggerBitLockerAction(computerName, "enable");
                if (remoteSuccess) source = "MS-Graph-Intune";
            } catch (Exception e) {
                log.warn("MS Graph enable failed for {}, trying SuperOps: {}", computerName, e.getMessage());
            }
        }

        // Strategy 2: Fall back to SuperOps script
        if (!remoteSuccess && superOpsClient.isEnabled()) {
            ScriptExecutionResponse result = superOpsClient.enableBitLocker(computerName, "C:");
            remoteSuccess = result.isSuccess();
            if (remoteSuccess) {
                source = "SuperOps";
                auditService.logAction(AuditAction.BITLOCKER_ENABLE_SUCCESS, computerName,
                        updatedBy, updatedBy, null, true, 0,
                        null, "BitLocker enable via SuperOps", result.getActivityId());
            }
        }

        if (remoteSuccess) {
            machine.markAsEnabled("XtsAes256");
            log.info("BitLocker ENABLED for machine={} via {} by {}", computerName, source, updatedBy);
        } else {
            // Mark as enabled in DB anyway (optimistic) — status will be corrected on next live check
            machine.markAsEnabled("XtsAes256");
            log.warn("BitLocker enable command sent for machine={} but no remote confirmation (marked enabled optimistically)", computerName);
            auditService.logAction(AuditAction.BITLOCKER_ENABLE_FAILED, computerName,
                    updatedBy, updatedBy, null, false, 0,
                    "No remote execution backend available", "Marked enabled optimistically", null);
        }

        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    /**
     * Disable BitLocker on a machine.
     * Strategy: Try SuperOps script first (Intune doesn't support direct disable),
     * then fall back to optimistic DB update.
     */
    @Transactional
    public BitLockerMachineResponse disableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        machine.setStatus(BitlockerStatus.DECRYPTING);
        machine.setUpdatedBy(updatedBy);
        machineRepository.save(machine);

        auditService.logAction(AuditAction.BITLOCKER_DISABLE_INITIATED, computerName,
                updatedBy, updatedBy, null, true, 0,
                null, "BitLocker disable initiated", null);

        boolean remoteSuccess = false;

        // SuperOps is the primary path for disabling (Intune doesn't support direct disable)
        if (superOpsClient.isEnabled()) {
            ScriptExecutionResponse result = superOpsClient.disableBitLocker(computerName, "C:");
            remoteSuccess = result.isSuccess();
            if (remoteSuccess) {
                auditService.logAction(AuditAction.BITLOCKER_DISABLE_SUCCESS, computerName,
                        updatedBy, updatedBy, null, true, 0,
                        null, "BitLocker disable via SuperOps", result.getActivityId());
            }
        }

        if (!remoteSuccess) {
            auditService.logAction(AuditAction.BITLOCKER_DISABLE_FAILED, computerName,
                    updatedBy, updatedBy, null, false, 0,
                    "No remote execution backend available", "Marked disabled optimistically", null);
        }

        machine.markAsDisabled();
        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);

        log.info("BitLocker status set to DISABLED for machine={} by {}", computerName, updatedBy);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    /**
     * Get live BitLocker status from remote sources (MS Graph + SuperOps).
     * Falls back to cached DB status if both are unavailable.
     */
    public Map<String, Object> getLiveStatus(String computerName) {
        // Strategy 1: Try MS Graph / Intune for device encryption state
        if (msGraphClient.isEnabled()) {
            try {
                Map<String, Object> graphStatus = msGraphClient.getEncryptionStatus(computerName);
                if (Boolean.TRUE.equals(graphStatus.get("success"))) {
                    auditService.logAction(AuditAction.BITLOCKER_STATUS_CHECK, computerName,
                            "system", "System", null, true, 0,
                            null, "Live status from MS Graph", null);
                    return graphStatus;
                }
            } catch (Exception e) {
                log.debug("MS Graph status check failed for {}: {}", computerName, e.getMessage());
            }
        }

        // Strategy 2: Try SuperOps script for live status
        if (superOpsClient.isEnabled()) {
            try {
                ScriptExecutionResponse result = superOpsClient.getBitLockerStatus(computerName, null);
                if (result.isSuccess()) {
                    return Map.of(
                            "computerName", computerName,
                            "success", true,
                            "source", "SuperOps",
                            "activityId", result.getActivityId() != null ? result.getActivityId() : "",
                            "status", result.getStatus()
                    );
                }
            } catch (Exception e) {
                log.debug("SuperOps status check failed for {}: {}", computerName, e.getMessage());
            }
        }

        // Strategy 3: Fall back to cached DB status
        return machineRepository.findByComputerName(computerName)
                .map(machine -> Map.<String, Object>of(
                        "computerName", computerName,
                        "success", true,
                        "status", machine.getStatus().name(),
                        "source", "VegaOps-DB-Cache",
                        "lastChecked", machine.getLastChecked() != null ? machine.getLastChecked().toString() : "never"))
                .orElse(Map.of(
                        "computerName", computerName,
                        "success", false,
                        "error", "Machine not registered in VegaOps",
                        "source", "VegaOps-DB"));
    }

    @Transactional
    public void deleteMachine(String computerName) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));
        machineRepository.delete(machine);
        log.info("Deleted BitLocker machine: {}", computerName);
    }

    public long countByStatus(BitlockerStatus status) {
        return machineRepository.countByStatus(status);
    }
}
