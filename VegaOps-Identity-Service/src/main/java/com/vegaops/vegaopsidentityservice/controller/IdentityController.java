package com.vegaops.vegaopsidentityservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAzureAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.AzureAdUserDto;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.service.AdUnlockService;
import com.vegaops.vegaopsidentityservice.service.AuditService;
import com.vegaops.vegaopsidentityservice.service.AzureAdUserService;
import com.vegaops.vegaopsidentityservice.service.MfaResetService;
import com.vegaops.vegaopsidentityservice.service.PasswordResetService;
import com.vegaops.vegaopsidentityservice.service.SessionService;

import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.service.CompanyService;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/identity")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Identity Management", description = "Azure AD account management via Microsoft Graph")
public class IdentityController {

    private static final String DEFAULT_PERFORMER    = "admin@vegaops.local";
    private static final String DEFAULT_DISPLAY_NAME = "Admin User";

    @Value("${integration.msgraph.tenant-domain:veganext.com}")
    private String msGraphTenantDomain;

    private final AdUnlockService adUnlockService;
    private final PasswordResetService passwordResetService;
    private final MfaResetService mfaResetService;
    private final SessionService sessionService;
    private final AuditService auditService;
    private final AzureAdUserService azureAdUserService;
    private final CompanyService companyService;
    private final UserRepository userRepository;

    // ─── User Status ─────────────────────────────────────────────────────────────

    @GetMapping("/users/{userIdentifier}/status")
    @Operation(summary = "Get user account status (cached from local DB)")
    public ResponseEntity<UserStatusResponse> getUserStatus(@PathVariable String userIdentifier) {
        return ResponseEntity.ok(adUnlockService.getUserStatus(userIdentifier));
    }

    @GetMapping("/users/{userIdentifier}/status/live")
    @Operation(summary = "Get live user status from Azure AD via MS Graph")
    public ResponseEntity<?> getLiveUserStatus(@PathVariable String userIdentifier) {
        return ResponseEntity.ok(adUnlockService.getLiveUserStatus(userIdentifier));
    }

    @GetMapping("/users/{userIdentifier}/verify-lock-status")
    @Operation(summary = "Verify account lock state directly from Azure AD (not local DB)")
    public ResponseEntity<?> verifyLockStatus(@PathVariable String userIdentifier) {
        return ResponseEntity.ok(adUnlockService.verifyLockStatus(userIdentifier));
    }

    @GetMapping("/users/{userIdentifier}/audit-logs")
    @Operation(summary = "Get audit logs for a user")
    public ResponseEntity<?> getAuditLogs(@PathVariable String userIdentifier) {
        return ResponseEntity.ok(auditService.getAuditLogsByUser(userIdentifier));
    }

    // ─── Account Management ───────────────────────────────────────────────────────

    @PostMapping("/users/unlock")
    @Operation(summary = "Unlock Azure AD account")
    public ResponseEntity<OperationResponse> unlockAccount(
            @Valid @RequestBody UnlockAccountRequest request,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(adUnlockService.unlockAccount(
                request, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    @PostMapping("/users/{userIdentifier}/lock")
    @Operation(summary = "Lock Azure AD account")
    public ResponseEntity<OperationResponse> lockAccount(
            @PathVariable String userIdentifier,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(adUnlockService.lockAccount(
                userIdentifier, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    @PostMapping("/users/password/reset")
    @Operation(summary = "Reset user password via Azure AD")
    public ResponseEntity<OperationResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(passwordResetService.resetPassword(
                request, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    @PostMapping("/users/mfa/reset")
    @Operation(summary = "Reset user MFA via Azure AD")
    public ResponseEntity<OperationResponse> resetMfa(
            @Valid @RequestBody ResetMfaRequest request,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(mfaResetService.resetMfa(
                request, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    // ─── Sessions ─────────────────────────────────────────────────────────────────

    @GetMapping("/users/{userIdentifier}/sessions")
    @Operation(summary = "Get active sessions from Azure AD")
    public ResponseEntity<SessionResponse> getActiveSessions(@PathVariable String userIdentifier) {
        return ResponseEntity.ok(sessionService.getActiveSessions(userIdentifier));
    }

    @PostMapping("/users/{userIdentifier}/sessions/terminate")
    @Operation(summary = "Terminate all sessions via Azure AD")
    public ResponseEntity<OperationResponse> terminateAllSessions(
            @PathVariable String userIdentifier,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(sessionService.terminateAllSessions(
                userIdentifier, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    @PostMapping("/users/{userIdentifier}/sessions/restore")
    @Operation(summary = "Restore session access — logs audit and notifies user")
    public ResponseEntity<OperationResponse> restoreSession(
            @PathVariable String userIdentifier,
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest) {
        return ResponseEntity.ok(sessionService.restoreSession(
                userIdentifier, extractPerformedBy(jwt), extractDisplayName(jwt),
                httpRequest.getRemoteAddr()));
    }

    // ─── AD Link Management ───────────────────────────────────────────────────────

    @PostMapping("/users/{userId}/link-ad")
    @Operation(summary = "Link VegaOps user to Azure AD UPN")
    public ResponseEntity<OperationResponse> linkAdAccount(
            @PathVariable String userId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(adUnlockService.linkAdAccount(
                userId, body.get("adUsername"), extractPerformedBy(jwt), extractDisplayName(jwt)));
    }

    @DeleteMapping("/users/{userId}/link-ad")
    @Operation(summary = "Unlink Azure AD account from VegaOps user")
    public ResponseEntity<OperationResponse> unlinkAdAccount(
            @PathVariable String userId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(adUnlockService.unlinkAdAccount(
                userId, extractPerformedBy(jwt), extractDisplayName(jwt)));
    }

    @GetMapping("/users/{userId}/ad-status")
    @Operation(summary = "Get live Azure AD status by VegaOps user ID")
    public ResponseEntity<?> getAdStatusByUserId(@PathVariable String userId) {
        return ResponseEntity.ok(adUnlockService.getAdStatusByUserId(userId));
    }

    @PostMapping("/users/{userId}/sync-ad")
    @Operation(summary = "Sync Azure AD profile info (department, title, display name)")
    public ResponseEntity<OperationResponse> syncAdInfoByUserId(
            @PathVariable String userId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(adUnlockService.syncAdInfoByUserId(
                userId, extractPerformedBy(jwt), extractDisplayName(jwt)));
    }

    // ─── Azure AD User Management ─────────────────────────────────────────────────

    @GetMapping("/ad-users/list")
    @Operation(summary = "List Azure AD users merged with VegaOps app users")
    public ResponseEntity<List<AzureAdUserDto>> listAzureAdUsers() {
        return ResponseEntity.ok(azureAdUserService.listAzureAdUsers());
    }

    @PostMapping("/ad-users/create-full")
    @Operation(summary = "Create user in Azure AD and register in VegaOps app")
    public ResponseEntity<OperationResponse> createFullAzureAdUser(
            @Valid @RequestBody CreateAzureAdUserRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(azureAdUserService.createAzureAdUser(request, extractPerformedBy(jwt)));
    }

    @PostMapping("/companies/{companyId}/provision-user")
    @Operation(summary = "Provision a new user into Azure AD and register them under a company")
    public ResponseEntity<OperationResponse> provisionCompanyUser(
            @PathVariable UUID companyId,
            @Valid @RequestBody CreateAzureAdUserRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        request.setCompanyId(companyId);
        return ResponseEntity.ok(azureAdUserService.createAzureAdUser(request, extractPerformedBy(jwt)));
    }

    @PatchMapping("/ad-users/{adObjectId}")
    @Operation(summary = "Update an Azure AD user's profile (displayName, department, jobTitle)")
    public ResponseEntity<OperationResponse> updateAzureAdUser(
            @PathVariable String adObjectId,
            @RequestBody Map<String, String> updates,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(azureAdUserService.updateAzureAdUser(adObjectId, updates, extractPerformedBy(jwt)));
    }

    @DeleteMapping("/ad-users/{adObjectId}")
    @Operation(summary = "Delete an Azure AD user and remove local identity record")
    public ResponseEntity<OperationResponse> deleteAzureAdUser(
            @PathVariable String adObjectId,
            @AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok(azureAdUserService.deleteAzureAdUser(adObjectId, extractPerformedBy(jwt)));
    }

    // ─── User CRUD (identity service store) ─────────────────────────────────────

    @GetMapping("/users/{userId}/summary")
    @Operation(summary = "Get user summary by UUID (for User Detail page)")
    public ResponseEntity<UserSummaryDto> getUserSummary(@PathVariable UUID userId) {
        return userRepository.findById(userId)
                .map(user -> {
                    String companyName = null;
                    if (user.getCompanyId() != null) {
                        companyName = companyService.getCompany(user.getCompanyId()).getDisplayName();
                    }
                    return ResponseEntity.ok(companyService.toUserSummary(user, companyName));
                })
                .orElseThrow(() -> new UserNotFoundException(userId.toString()));
    }

    @PatchMapping("/users/{userId}")
    @Operation(summary = "Update identity user profile fields (displayName, department, jobTitle)")
    public ResponseEntity<UserSummaryDto> updateIdentityUser(
            @PathVariable UUID userId,
            @RequestBody Map<String, String> updates) {
        return userRepository.findById(userId).map(user -> {
            if (updates.containsKey("displayName")) user.setDisplayName(updates.get("displayName"));
            if (updates.containsKey("department"))  user.setDepartment(updates.get("department"));
            if (updates.containsKey("jobTitle"))    user.setJobTitle(updates.get("jobTitle"));
            userRepository.save(user);
            String companyName = null;
            if (user.getCompanyId() != null) {
                try { companyName = companyService.getCompany(user.getCompanyId()).getDisplayName(); }
                catch (Exception ignored) {}
            }
            log.info("Updated identity user profile: {}", userId);
            return ResponseEntity.ok(companyService.toUserSummary(user, companyName));
        }).orElseThrow(() -> new UserNotFoundException(userId.toString()));
    }

    @DeleteMapping("/users/{userId}")
    @Operation(summary = "Permanently delete identity user from DB and Azure AD")
    public ResponseEntity<OperationResponse> deleteIdentityUser(
            @PathVariable UUID userId,
            @AuthenticationPrincipal Jwt jwt) {
        com.vegaops.vegaopsidentityservice.domain.entity.User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId.toString()));

        String adObjectId = user.getAdObjectId();
        String performedBy = extractPerformedBy(jwt);

        if (adObjectId != null && !adObjectId.isBlank()) {
            // User has an Azure AD account — delete from AD + local DB
            log.info("Deleting identity user {} with Azure AD account {}", userId, adObjectId);
            return ResponseEntity.ok(azureAdUserService.deleteAzureAdUser(adObjectId, performedBy));
        }

        // No Azure AD account — delete from local DB only
        userRepository.delete(user);
        log.info("Deleted identity user (no AD account): {}", userId);
        return ResponseEntity.ok(OperationResponse.builder()
                .success(true)
                .message("User permanently deleted (no Azure AD account was linked)")
                .targetUser(user.getEmail() != null ? user.getEmail() : userId.toString())
                .operation("DELETE_IDENTITY_USER")
                .timestamp(java.time.LocalDateTime.now())
                .build());
    }

    // ─── Azure AD tenant config ───────────────────────────────────────────────────

    @GetMapping("/tenant-domain")
    @Operation(summary = "Get the Azure AD verified tenant domain used for UPN construction")
    public ResponseEntity<Map<String, String>> getTenantDomain() {
        return ResponseEntity.ok(Map.of("tenantDomain", msGraphTenantDomain));
    }

    // ─── Health ───────────────────────────────────────────────────────────────────

    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Identity Service is running — Azure AD via MS Graph");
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
