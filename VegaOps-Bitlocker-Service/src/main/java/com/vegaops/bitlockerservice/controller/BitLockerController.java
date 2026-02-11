package com.vegaops.bitlockerservice.controller;

import com.vegaops.bitlockerservice.dto.response.AuditLogResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerKeyResponse;
import com.vegaops.bitlockerservice.service.AuditService;
import com.vegaops.bitlockerservice.service.BitLockerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/bitlocker")
@RequiredArgsConstructor
@Tag(name = "BitLocker Management", description = "BitLocker recovery key retrieval from Active Directory via SuperOps")
public class BitLockerController {

    private final BitLockerService bitLockerService;
    private final AuditService auditService;

    @GetMapping("/computers/{computerName}/keys")
    @Operation(summary = "Get BitLocker recovery keys for a computer",
               description = "Executes a PowerShell script on the Domain Controller via SuperOps to retrieve BitLocker recovery keys stored in Active Directory")
    public ResponseEntity<BitLockerKeyResponse> getBitLockerKeys(
            @PathVariable String computerName,
            HttpServletRequest httpRequest) {

        String performedBy = "admin@vegaops.local";
        String performedByName = "Admin User";
        String ipAddress = httpRequest.getRemoteAddr();

        BitLockerKeyResponse response = bitLockerService.getBitLockerKeys(
                computerName, performedBy, performedByName, ipAddress);

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.internalServerError().body(response);
        }
    }

    @GetMapping("/audit/computer/{computerName}")
    @Operation(summary = "Get audit logs for a specific computer",
               description = "Returns all BitLocker key retrieval attempts for the specified computer")
    @Tag(name = "Audit")
    public ResponseEntity<List<AuditLogResponse>> getAuditLogsByComputer(
            @PathVariable String computerName) {
        return ResponseEntity.ok(auditService.getAuditLogsByComputer(computerName));
    }

    @GetMapping("/audit/recent")
    @Operation(summary = "Get recent audit logs",
               description = "Returns the 50 most recent BitLocker key retrieval audit entries")
    @Tag(name = "Audit")
    public ResponseEntity<List<AuditLogResponse>> getRecentAuditLogs() {
        return ResponseEntity.ok(auditService.getRecentAuditLogs());
    }

    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("BitLocker Service is running");
    }
}
