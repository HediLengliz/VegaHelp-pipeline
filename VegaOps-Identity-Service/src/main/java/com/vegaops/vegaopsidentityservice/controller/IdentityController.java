package com.vegaops.vegaopsidentityservice.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.service.AdUnlockService;
import com.vegaops.vegaopsidentityservice.service.AuditService;
import com.vegaops.vegaopsidentityservice.service.MfaResetService;
import com.vegaops.vegaopsidentityservice.service.PasswordResetService;
import com.vegaops.vegaopsidentityservice.service.SessionService;

@RestController
@RequestMapping("/identity")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Identity Management", description = "AD Unlock, Password Reset, MFA Reset, Session Management")
public class IdentityController {

    private final AdUnlockService adUnlockService;
    private final PasswordResetService passwordResetService;
    private final MfaResetService mfaResetService;
    private final SessionService sessionService;
    private final AuditService auditService;
    private final com.vegaops.vegaopsidentityservice.service.AdUserCreationService adUserCreationService;

    private static final ObjectMapper objectMapper = new ObjectMapper();

    private String extractClaimFromJwt(HttpServletRequest request, String claim, String defaultValue) {
        try {
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                String[] parts = token.split("\\.");
                if (parts.length >= 2) {
                    String payload = new String(java.util.Base64.getUrlDecoder().decode(parts[1]));
                    JsonNode json = objectMapper.readTree(payload);
                    JsonNode node = json.get(claim);
                    if (node != null && !node.isNull()) {
                        return node.asText();
                    }
                }
            }
        } catch (Exception e) {
            log.debug("Failed to extract {} from JWT: {}", claim, e.getMessage());
        }
        return defaultValue;
    }

    private String getPerformedBy(HttpServletRequest request) {
        return extractClaimFromJwt(request, "preferred_username",
                extractClaimFromJwt(request, "email", "admin@vegaops.local"));
    }

    private String getPerformedByName(HttpServletRequest request) {
        return extractClaimFromJwt(request, "name",
                extractClaimFromJwt(request, "given_name", "Admin User"));
    }

    // user stats
    @GetMapping("/users/{userIdentifier}/status")
    @Operation(summary = "Get user account status (cached)")
    public ResponseEntity<UserStatusResponse> getUserStatus(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(adUnlockService.getUserStatus(userIdentifier));
    }

    @GetMapping("/users/{userIdentifier}/status/live")
    @Operation(summary = "Get LIVE user account status from Active Directory")
    public ResponseEntity<?> getLiveUserStatus(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(adUnlockService.getLiveUserStatus(userIdentifier));
    }

    // get audit logs for a certain user
    @GetMapping("/users/{userIdentifier}/audit-logs")
    @Operation(summary = "Get user audit logs")
    public ResponseEntity<?> getAuditLogs(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(auditService.getAuditLogsByUser(userIdentifier));
    }

    // Active dir unlock
    @PostMapping("/users/unlock")
    @Operation(summary = "Unlock AD account")
    public ResponseEntity<OperationResponse> unlockAccount(
            @Valid @RequestBody UnlockAccountRequest request,
            HttpServletRequest httpRequest) {

        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(adUnlockService.unlockAccount(
                request, performedBy, performedByName, ipAddress));
    }

    @PostMapping("/users/{userIdentifier}/lock")
    @Operation(summary = "Lock AD account")
    public ResponseEntity<OperationResponse> lockAccount(
            @PathVariable String userIdentifier,
            HttpServletRequest httpRequest) {

        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(adUnlockService.lockAccount(
                userIdentifier, performedBy, performedByName, ipAddress));
    }

    // password reset
    @PostMapping("/users/password/reset")
    @Operation(summary = "Reset user password")
    public ResponseEntity<OperationResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest) {

        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(passwordResetService.resetPassword(
                request, performedBy, performedByName, ipAddress));
    }

    // mfa reset
    @PostMapping("/users/mfa/reset")
    @Operation(summary = "Reset user MFA")
    public ResponseEntity<OperationResponse> resetMfa(
            @Valid @RequestBody ResetMfaRequest request,
            HttpServletRequest httpRequest) {

        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(mfaResetService.resetMfa(
                request, performedBy, performedByName, ipAddress));
    }

    // session open close
    @GetMapping("/users/{userIdentifier}/sessions")
    @Operation(summary = "Get active sessions")
    public ResponseEntity<SessionResponse> getActiveSessions(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(sessionService.getActiveSessions(userIdentifier));
    }

    @PostMapping("/users/terminate-sessions")
    public ResponseEntity<OperationResponse> terminateAllSessions(
            @PathVariable String userIdentifier,
            HttpServletRequest httpRequest) {

        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(sessionService.terminateAllSessions(
                userIdentifier, performedBy, performedByName, ipAddress));
    }

    @PostMapping("/users/create-ad")
    @Operation(summary = "Create user in Active Directory")
    public ResponseEntity<OperationResponse> createAdUser(
            @Valid @RequestBody CreateAdUserRequest request,
            HttpServletRequest httpRequest) {

        log.info("Request to create AD user: {}", request.getUsername());

        String performedBy = "system@vegaops.local";
        String performedByName = "System Automator";
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(adUnlockService.createAdUser(
                request, performedBy, performedByName, ipAddress));
    }

    @PostMapping("/ad-users/create")
    @Operation(summary = "Create AD user via SuperOps script (for registration automation)")
    public ResponseEntity<com.vegaops.vegaopsidentityservice.dto.AdUserCreationResponse> createAdUserAutomated(
            @Valid @RequestBody com.vegaops.vegaopsidentityservice.dto.AdUserCreateRequest request) {

        log.info("Automated AD user creation request: {}", request.getUsername());

        return ResponseEntity.ok(adUserCreationService.createAdUser(request));
    }

    // health check
    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Identity Service is running");
    }

    @GetMapping("/test/superops/{username}")
    @Operation(summary = "Test SuperOps AD user status - for debugging")
    public ResponseEntity<?> testSuperOpsStatus(@PathVariable String username) {
        return ResponseEntity.ok(adUnlockService.testSuperOpsConnection(username));
    }

    // User-AD Link Management
    @PostMapping("/users/{userId}/link-ad")
    @Operation(summary = "Link web user to AD account")
    public ResponseEntity<OperationResponse> linkAdAccount(
            @PathVariable String userId,
            @RequestParam String adUsername,
            HttpServletRequest httpRequest) {
        
        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        
        log.info("Linking user {} to AD account {}", userId, adUsername);
        return ResponseEntity.ok(adUnlockService.linkAdAccount(
                userId, adUsername, performedBy, performedByName));
    }

    @DeleteMapping("/users/{userId}/link-ad")
    @Operation(summary = "Unlink AD account from web user")
    public ResponseEntity<OperationResponse> unlinkAdAccount(
            @PathVariable String userId,
            HttpServletRequest httpRequest) {
        
        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        
        log.info("Unlinking AD account from user {}", userId);
        return ResponseEntity.ok(adUnlockService.unlinkAdAccount(
                userId, performedBy, performedByName));
    }

    @GetMapping("/users/{userId}/ad-status")
    @Operation(summary = "Get live AD status for a linked user by user ID")
    public ResponseEntity<?> getAdStatusByUserId(
            @PathVariable String userId) {
        
        return ResponseEntity.ok(adUnlockService.getAdStatusByUserId(userId));
    }

    @PostMapping("/users/{userId}/sync-ad")
    @Operation(summary = "Sync AD info (department, title, display name) from AD by user ID")
    public ResponseEntity<OperationResponse> syncAdInfoByUserId(
            @PathVariable String userId,
            HttpServletRequest httpRequest) {
        
        String performedBy = getPerformedBy(httpRequest);
        String performedByName = getPerformedByName(httpRequest);
        
        log.info("Syncing AD info for user {}", userId);
        return ResponseEntity.ok(adUnlockService.syncAdInfoByUserId(
                userId, performedBy, performedByName));
    }
}
