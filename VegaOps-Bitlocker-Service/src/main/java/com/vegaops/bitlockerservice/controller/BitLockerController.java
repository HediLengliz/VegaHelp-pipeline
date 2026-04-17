package com.vegaops.bitlockerservice.controller;

import com.vegaops.bitlockerservice.dto.response.AuditLogResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerActionResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerKeyResponse;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsRmmClient;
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
import java.util.Map;

@RestController
@RequestMapping("/bitlocker")
@RequiredArgsConstructor
@Tag(name = "BitLocker Management", description = "BitLocker recovery key retrieval and remote encryption management")
public class BitLockerController {

    private static final String DEFAULT_PERFORMER    = "admin@vegaops.local";
    private static final String DEFAULT_DISPLAY_NAME = "Admin User";

    private final BitLockerService bitLockerService;
    private final AuditService auditService;
    private final SuperOpsRmmClient superOpsRmmClient;

    // ─── Key retrieval endpoints ─────────────────────────────────────────────────

    @GetMapping("/computers/{computerName}/keys")
    @Operation(summary = "Get BitLocker recovery keys for a computer from AD")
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

    @GetMapping("/keys/hostname/{hostname}")
    @Operation(summary = "Get BitLocker recovery key by hostname")
    public ResponseEntity<BitLockerKeyResponse> getKeyByHostname(
            @PathVariable String hostname,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {

        BitLockerKeyResponse response = bitLockerService.getKeysByHostname(
                hostname,
                extractPerformedBy(jwt),
                extractDisplayName(jwt),
                httpRequest.getRemoteAddr());

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    @GetMapping("/keys/tag/{assetTag}")
    @Operation(summary = "Get BitLocker recovery key by asset tag")
    public ResponseEntity<BitLockerKeyResponse> getKeyByTag(
            @PathVariable String assetTag,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {

        BitLockerKeyResponse response = bitLockerService.getKeysByAssetTag(
                assetTag,
                extractPerformedBy(jwt),
                extractDisplayName(jwt),
                httpRequest.getRemoteAddr());

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    @GetMapping("/keys/asset/{assetId}")
    @Operation(summary = "Get BitLocker recovery key by SuperOps asset ID")
    public ResponseEntity<BitLockerKeyResponse> getKeyByAssetId(
            @PathVariable String assetId,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {

        BitLockerKeyResponse response = bitLockerService.getKeysByAssetId(
                assetId,
                extractPerformedBy(jwt),
                extractDisplayName(jwt),
                httpRequest.getRemoteAddr());

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    @GetMapping("/keys/asset/{assetId}/list")
    @Operation(summary = "List BitLocker keys for an asset (passwords redacted)")
    public ResponseEntity<BitLockerKeyResponse> listKeysByAssetId(@PathVariable String assetId) {
        return ResponseEntity.ok(bitLockerService.listKeysByAssetId(assetId));
    }

    @GetMapping("/keys/asset/{assetId}/exists")
    @Operation(summary = "Check if a BitLocker recovery key exists for an asset")
    public ResponseEntity<Map<String, Object>> hasKey(@PathVariable String assetId) {
        boolean hasKey = bitLockerService.hasKeyForAsset(assetId);
        return ResponseEntity.ok(Map.of("hasKey", hasKey, "assetId", assetId));
    }

    // ─── Enable / Disable endpoints ─────────────────────────────────────────────

    @PostMapping("/computers/{computerName}/enable")
    @Operation(summary = "Enable BitLocker on a remote computer")
    public ResponseEntity<BitLockerActionResponse> enableBitLocker(
            @PathVariable String computerName,
            @AuthenticationPrincipal Jwt jwt) {

        BitLockerActionResponse response = bitLockerService.enableBitLocker(
                computerName, extractPerformedBy(jwt));

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    @PostMapping("/computers/{computerName}/disable")
    @Operation(summary = "Disable BitLocker on a remote computer")
    public ResponseEntity<BitLockerActionResponse> disableBitLocker(
            @PathVariable String computerName,
            @AuthenticationPrincipal Jwt jwt) {

        BitLockerActionResponse response = bitLockerService.disableBitLocker(
                computerName, extractPerformedBy(jwt));

        return response.isSuccess()
                ? ResponseEntity.ok(response)
                : ResponseEntity.internalServerError().body(response);
    }

    // ─── Audit endpoints ─────────────────────────────────────────────────────────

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

    // ─── Health ──────────────────────────────────────────────────────────────────

    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("BitLocker Service is running");
    }

    @GetMapping("/health/rmm")
    @Operation(summary = "Check SuperOps RMM cookie health and expiry status")
    public ResponseEntity<Map<String, Object>> rmmCookieHealth() {
        return ResponseEntity.ok(superOpsRmmClient.getCookieHealth());
    }

    // ─── JWT claim helpers ───────────────────────────────────────────────────────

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
