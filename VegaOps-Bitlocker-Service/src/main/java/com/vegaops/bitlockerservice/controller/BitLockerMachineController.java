package com.vegaops.bitlockerservice.controller;

import com.vegaops.bitlockerservice.dto.request.RegisterMachineRequest;
import com.vegaops.bitlockerservice.dto.response.BitLockerMachineResponse;
import com.vegaops.bitlockerservice.service.BitLockerMachineService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/bitlocker/machines")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "BitLocker Machine Management", description = "Manage BitLocker-enabled machines")
public class BitLockerMachineController {

    private final BitLockerMachineService machineService;

    @PostMapping("/register")
    @Operation(summary = "Register a new BitLocker machine")
    public ResponseEntity<BitLockerMachineResponse> registerMachine(
            @Valid @RequestBody RegisterMachineRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
            @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

        BitLockerMachineResponse response = machineService.registerMachine(request, userName);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get all registered machines")
    public ResponseEntity<List<BitLockerMachineResponse>> getAllMachines(
            @RequestHeader(value = "X-User-Id", defaultValue = "system") String userId,
            @RequestHeader(value = "X-User-Role", defaultValue = "USER") String userRole) {

        // Role-based filtering (Gateway already validated the role)
        if ("USER".equals(userRole)) {
            return ResponseEntity.ok(machineService.getMachinesByUser(userId));
        } else {
            return ResponseEntity.ok(machineService.getAllMachines());
        }
    }

    @GetMapping("/{computerName}")
    @Operation(summary = "Get machine by computer name")
    public ResponseEntity<BitLockerMachineResponse> getMachine(@PathVariable String computerName) {
        return ResponseEntity.ok(machineService.getMachine(computerName));
    }

    @PostMapping("/{computerName}/enable")
    @Operation(summary = "Enable BitLocker on a machine")
    public ResponseEntity<BitLockerMachineResponse> enableBitLocker(
            @PathVariable String computerName,
            @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

        BitLockerMachineResponse response = machineService.enableBitLocker(computerName, userName);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{computerName}/disable")
    @Operation(summary = "Disable BitLocker on a machine")
    public ResponseEntity<BitLockerMachineResponse> disableBitLocker(
            @PathVariable String computerName,
            @RequestHeader(value = "X-User-Name", defaultValue = "System") String userName) {

        BitLockerMachineResponse response = machineService.disableBitLocker(computerName, userName);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{computerName}")
    @Operation(summary = "Unregister a machine")
    public ResponseEntity<Void> deleteMachine(@PathVariable String computerName) {
        machineService.deleteMachine(computerName);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{computerName}/status")
    @Operation(summary = "Get cached BitLocker status for a machine")
    public ResponseEntity<Map<String, Object>> getStatus(@PathVariable String computerName) {
        BitLockerMachineResponse machine = machineService.getMachine(computerName);
        return ResponseEntity.ok(Map.of(
                "computerName", machine.getComputerName(),
                "status", machine.getStatus(),
                "encryptionMethod", machine.getEncryptionMethod() != null ? machine.getEncryptionMethod() : "N/A",
                "encryptionPercentage",
                machine.getEncryptionPercentage() != null ? machine.getEncryptionPercentage() : 0,
                "lastChecked", machine.getLastChecked() != null ? machine.getLastChecked() : "Never"));
    }

    @GetMapping("/{computerName}/live-status")
    @Operation(summary = "Get live BitLocker status from machine via SuperOps")
    public ResponseEntity<Map<String, Object>> getLiveStatus(@PathVariable String computerName) {
        return ResponseEntity.ok(machineService.getLiveStatus(computerName));
    }
}
