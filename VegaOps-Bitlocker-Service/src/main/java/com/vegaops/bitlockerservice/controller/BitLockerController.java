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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/bitlocker")
@RequiredArgsConstructor
@Tag(name = "BitLocker Management", description = "BitLocker recovery key retrieval from Azure AD via Microsoft Graph")
public class BitLockerController {

    private static final String DEFAULT_PERFORMER    = "admin@vegaops.local";
    private static final String DEFAULT_DISPLAY_NAME = "Admin User";

    private final BitLockerService bitLockerService;
    private final AuditService auditService;

    @GetMapping("/computers/{computerName}/keys")
    @Operation(summary = "Get BitLocker recovery keys for a computer",
               description = "Retrieves BitLocker recovery keys stored in Azure AD via Microsoft Graph")
    public ResponseEntity<BitLockerKeyResponse> getBitLockerKeys(
            @PathVariable String computerName,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {

        BitLockerKeyResponse response = bitLockerService.getBitLockerKeys(
                computerName,
                extractPerformedBy(jwt),
                extractDisplayName(jwt),
                httpRequest.getRemoteAddr());

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    @GetMapping("/audit/computer/{computerName}")
    @Operation(summary = "Get audit logs for a specific computer")
    public ResponseEntity<List<AuditLogResponse>> getAuditLogsByComputer(
            @PathVariable String computerName) {
        return ResponseEntity.ok(auditService.getAuditLogsByComputer(computerName));
    }

    @GetMapping("/audit/recent")
    @Operation(summary = "Get recent audit logs")
    public ResponseEntity<List<AuditLogResponse>> getRecentAuditLogs() {
        return ResponseEntity.ok(auditService.getRecentAuditLogs());
    }

    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("BitLocker Service is running — Azure AD via MS Graph");
    }

    // ─── JWT claim helpers ────────────────────────────────────────────────────────

    private String extractPerformedBy(Jwt jwt) {
        if (jwt == null) return DEFAULT_PERFORMER;
        String username = jwt.getClaimAsString("preferred_username");
        if (username != null) return username;
        String email = jwt.getClaimAsString("email");
        return email != null ? email : DEFAULT_PERFORMER;
    }

    private String extractDisplayName(Jwt jwt) {
        if (jwt == null) return DEFAULT_DISPLAY_NAME;
        String name = jwt.getClaimAsString("name");
        if (name != null) return name;
        String givenName = jwt.getClaimAsString("given_name");
        return givenName != null ? givenName : DEFAULT_DISPLAY_NAME;
    }
}
