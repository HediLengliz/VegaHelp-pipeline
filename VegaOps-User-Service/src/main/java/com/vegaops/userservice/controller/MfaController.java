package com.vegaops.userservice.controller;

import com.vegaops.userservice.dto.mfa.*;
import com.vegaops.userservice.dto.response.ApiResponse;
import com.vegaops.userservice.security.CurrentUser;
import com.vegaops.userservice.service.mfa.MfaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

// Controller for Multi-Factor Authentication (MFA) operations. Provides endpoints for MFA setup, verification, and mana...
@RestController
@RequestMapping("/mfa")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Multi-Factor Authentication", description = "MFA setup and management endpoints")
@SecurityRequirement(name = "bearer-jwt")
public class MfaController {

    private final MfaService mfaService;

    // Get current MFA status for the authenticated user.
    @GetMapping("/status")
    @Operation(summary = "Get MFA status", description = "Check if MFA is enabled and get backup codes count")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<MfaStatusResponse>> getMfaStatus() {
        UUID userId = CurrentUser.getUserId()
                .map(UUID::fromString)
                .orElseThrow(() -> new RuntimeException("User not authenticated"));

        MfaService.MfaStatusResponse status = mfaService.getMfaStatus(userId);

        return ResponseEntity.ok(ApiResponse.success("MFA status retrieved", MfaStatusResponse.builder()
                .enabled(status.isEnabled())
                .verifiedAt(status.getVerifiedAt())
                .remainingBackupCodes(status.getRemainingBackupCodes())
                .build()));
    }

    // Initiate MFA setup - generates secret and QR code.
    @PostMapping("/setup")
    @Operation(summary = "Setup MFA", description = "Generate MFA secret and QR code for authenticator app setup")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<MfaSetupResponse>> setupMfa() {
        UUID userId = CurrentUser.getUserId()
                .map(UUID::fromString)
                .orElseThrow(() -> new RuntimeException("User not authenticated"));

        MfaService.MfaSetupResponse setup = mfaService.generateSetup(userId);

        log.info("MFA setup initiated for user: {}", userId);

        return ResponseEntity.ok(ApiResponse.success("MFA setup initiated", MfaSetupResponse.builder()
                .secret(setup.getSecret())
                .qrCodeUri(setup.getQrCodeUri())
                .qrCodeImage(setup.getQrCodeImage())
                .manualEntryKey(setup.getManualEntryKey())
                .build()));
    }

    // Verify MFA setup code and enable MFA.
    @PostMapping("/verify-setup")
    @Operation(summary = "Verify MFA setup", description = "Verify the TOTP code and enable MFA")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<MfaVerificationResponse>> verifySetup(
            @Valid @RequestBody @Parameter(description = "Verification code", required = true)
            MfaVerifyRequest request) {
        UUID userId = CurrentUser.getUserId()
                .map(UUID::fromString)
                .orElseThrow(() -> new RuntimeException("User not authenticated"));

        MfaService.MfaVerificationResult result = mfaService.verifyAndEnable(userId, request.getCode());

        if (result.isSuccess()) {
            log.info("MFA enabled for user: {}", userId);
            return ResponseEntity.ok(ApiResponse.success(result.getMessage(), MfaVerificationResponse.builder()
                    .success(true)
                    .backupCodes(result.getBackupCodes())
                    .build()));
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(result.getMessage(), MfaVerificationResponse.builder()
                            .success(false)
                            .build()));
        }
    }

    // Disable MFA for the authenticated user.
    @PostMapping("/disable")
    @Operation(summary = "Disable MFA", description = "Disable MFA for the current user")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> disableMfa(
            @Valid @RequestBody @Parameter(description = "Password confirmation", required = true)
            MfaDisableRequest request) {
        UUID userId = CurrentUser.getUserId()
                .map(UUID::fromString)
                .orElseThrow(() -> new RuntimeException("User not authenticated"));

        boolean disabled = mfaService.disableMfa(userId, request.getPassword());

        if (disabled) {
            log.info("MFA disabled for user: {}", userId);
            return ResponseEntity.ok(ApiResponse.success("MFA has been disabled"));
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("MFA was not enabled or could not be disabled"));
        }
    }

    // Regenerate backup codes.
    @PostMapping("/regenerate-backup-codes")
    @Operation(summary = "Regenerate backup codes", description = "Generate new backup codes for MFA recovery")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<MfaBackupCodesResponse>> regenerateBackupCodes() {
        UUID userId = CurrentUser.getUserId()
                .map(UUID::fromString)
                .orElseThrow(() -> new RuntimeException("User not authenticated"));

        List<String> backupCodes = mfaService.regenerateBackupCodes(userId);

        log.info("Backup codes regenerated for user: {}", userId);

        return ResponseEntity.ok(ApiResponse.success(
                "Backup codes regenerated. Save these in a secure location - they will not be shown again.",
                MfaBackupCodesResponse.builder()
                        .backupCodes(backupCodes)
                        .build()));
    }

    // ============== Admin Endpoints ==============

    // Admin: Get MFA status for any user.
    @GetMapping("/admin/users/{userId}/status")
    @Operation(summary = "Admin: Get user MFA status", description = "Get MFA status for a specific user (Admin only)")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<MfaStatusResponse>> getUserMfaStatus(
            @PathVariable @Parameter(description = "User ID", required = true) UUID userId) {
        MfaService.MfaStatusResponse status = mfaService.getMfaStatus(userId);

        return ResponseEntity.ok(ApiResponse.success("MFA status retrieved", MfaStatusResponse.builder()
                .enabled(status.isEnabled())
                .verifiedAt(status.getVerifiedAt())
                .remainingBackupCodes(status.getRemainingBackupCodes())
                .build()));
    }

    // Admin: Disable MFA for a specific user.
    @PostMapping("/admin/users/{userId}/disable")
    @Operation(summary = "Admin: Disable user MFA", description = "Force disable MFA for a specific user (Admin only)")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> adminDisableMfa(
            @PathVariable @Parameter(description = "User ID", required = true) UUID userId,
            @RequestParam @Parameter(description = "Reason for disabling", required = true) String reason) {

        // Note: In a real implementation, you might want to verify admin password here
        // For now, we rely on the admin role check
        mfaService.disableMfa(userId, null); // Password not required for admin

        log.info("MFA disabled by admin for user: {}. Reason: {}", userId, reason);

        return ResponseEntity.ok(ApiResponse.success("MFA has been disabled for the user"));
    }
}
