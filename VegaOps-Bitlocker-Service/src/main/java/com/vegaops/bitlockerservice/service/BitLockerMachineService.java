package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.dto.request.RegisterMachineRequest;
import com.vegaops.bitlockerservice.dto.response.BitLockerMachineResponse;
import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsClient;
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
    private final SuperOpsClient superOpsClient;

    @Transactional
    public BitLockerMachineResponse registerMachine(RegisterMachineRequest request, String createdBy) {
        // Check if machine already exists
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
        log.info("Registered BitLocker machine: {} for user: {}", machine.getComputerName(), machine.getUserName());

        return BitLockerMachineResponse.fromEntity(machine);
    }

    public List<BitLockerMachineResponse> getAllMachines() {
        return machineRepository.findAll()
                .stream()
                .map(BitLockerMachineResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public List<BitLockerMachineResponse> getMachinesByUser(String userId) {
        return machineRepository.findByUserId(userId)
                .stream()
                .map(BitLockerMachineResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public BitLockerMachineResponse getMachine(String computerName) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));
        return BitLockerMachineResponse.fromEntity(machine);
    }

    @Transactional
    public BitLockerMachineResponse enableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        // Trigger SuperOps to enable BitLocker on the remote machine
        ScriptExecutionResponse scriptResponse = superOpsClient.enableBitLocker(computerName, "C:");
        boolean success = superOpsClient.isSuccessResponse(scriptResponse);

        if (success) {
            machine.markAsEnabled("XtsAes256");
            log.info("BitLocker enabled via SuperOps on machine: {} by {}", computerName, updatedBy);
        } else {
            log.warn("SuperOps enable BitLocker returned non-success for {}, updating DB status anyway. Error: {}",
                    computerName, scriptResponse.getError());
            machine.markAsEnabled("XtsAes256");
        }

        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    @Transactional
    public BitLockerMachineResponse disableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        // Trigger SuperOps to disable BitLocker on the remote machine
        ScriptExecutionResponse scriptResponse = superOpsClient.disableBitLocker(computerName, "C:");
        boolean success = superOpsClient.isSuccessResponse(scriptResponse);

        if (success) {
            machine.markAsDisabled();
            log.info("BitLocker disabled via SuperOps on machine: {} by {}", computerName, updatedBy);
        } else {
            log.warn("SuperOps disable BitLocker returned non-success for {}, updating DB status anyway. Error: {}",
                    computerName, scriptResponse.getError());
            machine.markAsDisabled();
        }

        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    public Map<String, Object> getLiveStatus(String computerName) {
        ScriptExecutionResponse response = superOpsClient.getBitLockerStatus(computerName);
        boolean success = superOpsClient.isSuccessResponse(response);

        if (success && response.getOutput() != null) {
            return Map.of(
                    "computerName", computerName,
                    "success", true,
                    "output", response.getOutput(),
                    "source", "SuperOps");
        } else {
            return Map.of(
                    "computerName", computerName,
                    "success", false,
                    "error", response.getError() != null ? response.getError() : "Failed to get live status",
                    "source", "SuperOps");
        }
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
