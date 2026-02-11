package com.vegaops.asset.controller;

import com.vegaops.asset.dto.request.BitlockerKeyRequest;
import com.vegaops.asset.dto.response.BitlockerKeyResponse;
import com.vegaops.asset.service.BitlockerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/assets/bitlocker")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "BitLocker Key Management", description = "Secure storage and retrieval of BitLocker recovery keys")
public class BitlockerController {

    private final BitlockerService bitlockerService;

    // STORE KEY
    @PostMapping("/keys")
    @Operation(summary = "Store BitLocker recovery key", description = "Store a new BitLocker recovery key for an asset")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Key stored successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid request data"),
            @ApiResponse(responseCode = "404", description = "Asset not found"),
            @ApiResponse(responseCode = "409", description = "Recovery key ID already exists")
    })
    public ResponseEntity<BitlockerKeyResponse> storeKey(
            @Valid @RequestBody BitlockerKeyRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        BitlockerKeyResponse response = bitlockerService.storeKey(request, userId, userName);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // RETRIEVE KEY - High security endpoints
    @GetMapping("/keys/asset/{assetId}")
    @Operation(summary = "Get BitLocker key by asset ID", description = "Retrieve BitLocker recovery key for an asset. Access is logged.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Key retrieved successfully"),
            @ApiResponse(responseCode = "404", description = "Key not found")
    })
    public ResponseEntity<BitlockerKeyResponse> getKeyByAssetId(
            @Parameter(description = "Asset UUID") @PathVariable UUID assetId,
            @Parameter(description = "Reason for accessing the key") @RequestParam @NotBlank String reason,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        return ResponseEntity.ok(bitlockerService.getKeyByAssetId(assetId, userId, userName, reason));
    }

    @GetMapping("/keys/tag/{assetTag}")
    @Operation(summary = "Get BitLocker key by asset tag")
    public ResponseEntity<BitlockerKeyResponse> getKeyByAssetTag(
            @Parameter(description = "Asset tag (e.g., LT000001)") @PathVariable String assetTag,
            @Parameter(description = "Reason for accessing the key") @RequestParam @NotBlank String reason,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        return ResponseEntity.ok(bitlockerService.getKeyByAssetTag(assetTag, userId, userName, reason));
    }

    @GetMapping("/keys/hostname/{hostname}")
    @Operation(summary = "Get BitLocker key by hostname")
    public ResponseEntity<BitlockerKeyResponse> getKeyByHostname(
            @Parameter(description = "Device hostname") @PathVariable String hostname,
            @Parameter(description = "Reason for accessing the key") @RequestParam @NotBlank String reason,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        return ResponseEntity.ok(bitlockerService.getKeyByHostname(hostname, userId, userName, reason));
    }

    @GetMapping("/keys/recovery-key-id/{recoveryKeyId}")
    @Operation(summary = "Get BitLocker key by recovery key ID", description = "Retrieve key using the first 8 characters shown on BitLocker recovery screen")
    public ResponseEntity<BitlockerKeyResponse> getKeyByRecoveryKeyId(
            @Parameter(description = "Recovery Key ID (first 8 chars)") @PathVariable String recoveryKeyId,
            @Parameter(description = "Reason for accessing the key") @RequestParam @NotBlank String reason,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        return ResponseEntity.ok(bitlockerService.getKeyByRecoveryKeyId(recoveryKeyId, userId, userName, reason));
    }

    // LIST KEYS - Without revealing actual recovery key
    @GetMapping("/keys/asset/{assetId}/list")
    @Operation(summary = "List BitLocker keys for asset", description = "List all stored keys for an asset without revealing the actual recovery key")
    public ResponseEntity<List<BitlockerKeyResponse>> listKeysByAssetId(
            @PathVariable UUID assetId) {
        return ResponseEntity.ok(bitlockerService.listKeysByAssetId(assetId));
    }

    @GetMapping("/keys/asset/{assetId}/exists")
    @Operation(summary = "Check if asset has BitLocker key")
    public ResponseEntity<Boolean> hasKey(
            @PathVariable UUID assetId) {
        return ResponseEntity.ok(bitlockerService.hasKey(assetId));
    }

    // DELETE KEY
    @DeleteMapping("/keys/{keyId}")
    @Operation(summary = "Delete BitLocker key")
    public ResponseEntity<Void> deleteKey(
            @PathVariable UUID keyId,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        bitlockerService.deleteKey(keyId, userId, userName);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/keys/asset/{assetId}")
    @Operation(summary = "Delete all BitLocker keys for asset")
    public ResponseEntity<Void> deleteKeysByAssetId(
            @PathVariable UUID assetId,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        bitlockerService.deleteKeysByAssetId(assetId, userId, userName);
        return ResponseEntity.noContent().build();
    }

    // AD RETRIEVAL - Dual source: local DB first, then Active Directory via SuperOps
    @GetMapping("/computers/{computerName}/keys")
    @Operation(summary = "Get BitLocker key from DB or Active Directory",
            description = "Retrieves BitLocker recovery key. Checks local database first, then falls back to Active Directory via SuperOps PowerShell script on the Win Server 2022 VM.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Key retrieved successfully"),
            @ApiResponse(responseCode = "404", description = "Key not found in DB or AD")
    })
    public ResponseEntity<Map<String, Object>> getKeyFromDBOrAD(
            @Parameter(description = "Computer/hostname name") @PathVariable String computerName,
            @Parameter(description = "Reason for accessing the key") @RequestParam(defaultValue = "Key recovery request") String reason,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        Map<String, Object> result = bitlockerService.getKeyFromDBOrAD(computerName, userId, userName, reason);
        return ResponseEntity.ok(result);
    }

    // STATS ENDPOINT
    @GetMapping("/stats")
    @Operation(summary = "Get BitLocker statistics", description = "Returns total keys, keys by encryption method, access counts, and asset encryption coverage")
    public ResponseEntity<Map<String, Object>> getStats() {
        return ResponseEntity.ok(bitlockerService.getStats());
    }

    // ENABLE BITLOCKER
    @PostMapping("/computers/{computerName}/enable")
    @Operation(summary = "Enable BitLocker on remote computer",
            description = "Executes enable-BitLocker PowerShell script on the target machine via SuperOps")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Command sent successfully"),
            @ApiResponse(responseCode = "404", description = "Asset not found")
    })
    public ResponseEntity<Map<String, Object>> enableBitLocker(
            @Parameter(description = "Computer hostname") @PathVariable String computerName,
            @Parameter(description = "Drive letter to encrypt") @RequestParam(defaultValue = "C:") String driveLetter,
            @AuthenticationPrincipal Jwt jwt) {

        String userId = extractUserId(jwt);
        String userName = extractUserName(jwt);

        Map<String, Object> result = bitlockerService.enableBitLocker(computerName, driveLetter, userId, userName);
        return ResponseEntity.ok(result);
    }

    // AUDIT ENDPOINTS
    @GetMapping("/audit/computer/{computerName}")
    @Operation(summary = "Get BitLocker audit logs for a computer")
    public ResponseEntity<List<Map<String, Object>>> getAuditLogsByComputer(
            @PathVariable String computerName) {
        return ResponseEntity.ok(bitlockerService.getAuditLogsByComputer(computerName));
    }

    @GetMapping("/audit/recent")
    @Operation(summary = "Get recent BitLocker audit logs")
    public ResponseEntity<List<Map<String, Object>>> getRecentAuditLogs() {
        return ResponseEntity.ok(bitlockerService.getRecentAuditLogs());
    }

    // HELPER METHODS
    private String extractUserId(Jwt jwt) {
        if (jwt == null)
            return "system";
        return jwt.getClaimAsString("sub");
    }

    private String extractUserName(Jwt jwt) {
        if (jwt == null)
            return "System";
        String name = jwt.getClaimAsString("preferred_username");
        if (name == null) {
            name = jwt.getClaimAsString("name");
        }
        return name != null ? name : "Unknown User";
    }
}
