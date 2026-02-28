package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.dto.request.RegisterMachineRequest;
import com.vegaops.bitlockerservice.dto.response.BitLockerMachineResponse;
import com.vegaops.bitlockerservice.entity.BitLockerMachine;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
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

    @Transactional
    public BitLockerMachineResponse enableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        machine.markAsEnabled("XtsAes256");
        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);

        log.info("BitLocker status set to ENABLED for machine={} by {}", computerName, updatedBy);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    @Transactional
    public BitLockerMachineResponse disableBitLocker(String computerName, String updatedBy) {
        BitLockerMachine machine = machineRepository.findByComputerName(computerName)
                .orElseThrow(() -> new IllegalArgumentException("Machine not found: " + computerName));

        machine.markAsDisabled();
        machine.setUpdatedBy(updatedBy);
        machine = machineRepository.save(machine);

        log.info("BitLocker status set to DISABLED for machine={} by {}", computerName, updatedBy);
        return BitLockerMachineResponse.fromEntity(machine);
    }

    public Map<String, Object> getLiveStatus(String computerName) {
        return machineRepository.findByComputerName(computerName)
                .map(machine -> Map.<String, Object>of(
                        "computerName", computerName,
                        "success", true,
                        "status", machine.getStatus().name(),
                        "source", "VegaOps-DB"))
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
