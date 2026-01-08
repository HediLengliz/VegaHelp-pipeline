package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.service.AdUnlockService;
import com.vegaops.vegaopsidentityservice.service.MfaResetService;
import com.vegaops.vegaopsidentityservice.service.PasswordResetService;
import com.vegaops.vegaopsidentityservice.service.SessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/identity")
@RequiredArgsConstructor
@Tag(name = "Identity Management", description = "AD Unlock, Password Reset, MFA Reset, Session Management")
public class IdentityController {

    private final AdUnlockService adUnlockService;
    private final PasswordResetService passwordResetService;
    private final MfaResetService mfaResetService;
    private final SessionService sessionService;
    // user stats
    @GetMapping("/users/{userIdentifier}/status")
    @Operation(summary = "Get user account status")
    public ResponseEntity<UserStatusResponse> getUserStatus(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(adUnlockService.getUserStatus(userIdentifier));
    }
    //Active dir unlock
    @PostMapping("/users/unlock")
    @Operation(summary = "Unlock AD account")
    public ResponseEntity<OperationResponse> unlockAccount(
            @Valid @RequestBody UnlockAccountRequest request,
            HttpServletRequest httpRequest) {

        // TODO: Extract from JWT token
        String performedBy = "admin@vegaops.local";
        String performedByName = "Admin User";
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(adUnlockService.unlockAccount(
                request, performedBy, performedByName, ipAddress));
    }
    //password reset
    @PostMapping("/users/password/reset")
    @Operation(summary = "Reset user password")
    public ResponseEntity<OperationResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest) {

        String performedBy = "admin@vegaops.local";
        String performedByName = "Admin User";
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(passwordResetService.resetPassword(
                request, performedBy, performedByName, ipAddress));
    }
    //mfa reset
    @PostMapping("/users/mfa/reset")
    @Operation(summary = "Reset user MFA")
    public ResponseEntity<OperationResponse> resetMfa(
            @Valid @RequestBody ResetMfaRequest request,
            HttpServletRequest httpRequest) {

        String performedBy = "admin@vegaops.local";
        String performedByName = "Admin User";
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(mfaResetService.resetMfa(
                request, performedBy, performedByName, ipAddress));
    }
    //session open close
    @GetMapping("/users/{userIdentifier}/sessions")
    @Operation(summary = "Get active sessions")
    public ResponseEntity<SessionResponse> getActiveSessions(
            @PathVariable String userIdentifier) {

        return ResponseEntity.ok(sessionService.getActiveSessions(userIdentifier));
    }
    @PostMapping("/users/{userIdentifier}/sessions/terminate")
    @Operation(summary = "Terminate all sessions")
    public ResponseEntity<OperationResponse> terminateAllSessions(
            @PathVariable String userIdentifier,
            HttpServletRequest httpRequest) {

        String performedBy = "admin@vegaops.local";
        String performedByName = "Admin User";
        String ipAddress = httpRequest.getRemoteAddr();

        return ResponseEntity.ok(sessionService.terminateAllSessions(
                userIdentifier, performedBy, performedByName, ipAddress));
    }
    //health check
    @GetMapping("/health")
    @Operation(summary = "Service health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Identity Service is running");
    }
}
