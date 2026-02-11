package com.vegaops.userservice.controller;

import com.vegaops.userservice.dto.mfa.MfaLoginRequest;
import com.vegaops.userservice.dto.request.*;
import com.vegaops.userservice.dto.response.ApiResponse;
import com.vegaops.userservice.dto.response.AuthResponse;
import com.vegaops.userservice.security.CurrentUser;
import com.vegaops.userservice.service.AuthService;
import com.vegaops.userservice.service.otp.OtpService;
import com.vegaops.userservice.service.verification.EmailVerificationService;
import com.vegaops.userservice.service.verification.PasswordResetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Authentication", description = "User authentication, verification, and password management endpoints")
public class AuthController {

    private final AuthService authService;
    private final EmailVerificationService emailVerificationService;
    private final PasswordResetService passwordResetService;
    private final OtpService otpService;

    @PostMapping("/register")
    @Operation(summary = "Register new user", description = "Create a new user account. A verification email will be sent automatically.")
    public ResponseEntity<ApiResponse<AuthResponse>> registerNewUser(
            @Valid @RequestBody RegisterRequest registrationRequest) {

        log.info("Processing registration request for username: {}", registrationRequest.getUsername());

        AuthResponse authenticationResponse = authService.register(registrationRequest);

        sendVerificationEmailAfterRegistration(authenticationResponse);

        String successMessage = "Registration successful. Please check your email to verify your account.";
        return ResponseEntity.ok(ApiResponse.success(successMessage, authenticationResponse));
    }

    @PostMapping("/login")
    @Operation(summary = "User login", description = "Authenticate with username/email and password. If MFA is enabled, requires additional verification step.")
    public ResponseEntity<ApiResponse<AuthResponse>> authenticateUser(
            @Valid @RequestBody LoginRequest loginRequest,
            jakarta.servlet.http.HttpServletRequest httpRequest) {

        log.info("Processing login request for: {}", loginRequest.getUsernameOrEmail());

        AuthResponse authenticationResponse = authService.login(loginRequest, httpRequest);

        // Check if MFA verification is required
        if (Boolean.TRUE.equals(authenticationResponse.getRequiresMfa())) {
            return ResponseEntity.ok(ApiResponse.success(
                    "Password verified. Please complete MFA verification.",
                    authenticationResponse));
        }

        return ResponseEntity.ok(ApiResponse.success("Login successful", authenticationResponse));
    }

    @PostMapping("/mfa/verify")
    @Operation(summary = "Verify MFA code", description = "Complete login by verifying TOTP code or backup code when MFA is enabled.")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyMfa(
            @Valid @RequestBody MfaLoginRequest mfaLoginRequest,
            jakarta.servlet.http.HttpServletRequest httpRequest) {

        log.info("Processing MFA verification request");

        AuthResponse authenticationResponse = authService.verifyMfaAndCompleteLogin(
                mfaLoginRequest.getTempToken(),
                mfaLoginRequest.getCode(),
                httpRequest);

        String message = authenticationResponse.getMessage() != null 
                ? "Login successful. " + authenticationResponse.getMessage()
                : "Login successful";
        
        return ResponseEntity.ok(ApiResponse.success(message, authenticationResponse));
    }

    @PostMapping("/social-login")
    @Operation(summary = "Social login", description = "Authenticate using a social provider token (Google/Microsoft).")
    public ResponseEntity<ApiResponse<AuthResponse>> socialLogin(
            @Valid @RequestBody SocialLoginRequest socialLoginRequest,
            jakarta.servlet.http.HttpServletRequest httpRequest) {

        log.info("Processing social login request for provider: {}", socialLoginRequest.getProvider());

        AuthResponse authenticationResponse = authService.socialLogin(socialLoginRequest, httpRequest);

        return ResponseEntity.ok(ApiResponse.success("Social login successful", authenticationResponse));
    }

    //
    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token", description = "Get a new access token using a valid refresh token.")
    public ResponseEntity<ApiResponse<AuthResponse>> refreshAccessToken(
            @Parameter(description = "Valid refresh token", required = true) @RequestParam String refreshToken) {

        log.debug("Processing token refresh request");

        AuthResponse authenticationResponse = authService.refreshToken(refreshToken);

        return ResponseEntity.ok(ApiResponse.success("Token refreshed successfully", authenticationResponse));
    }

    //
    @PostMapping("/logout")
    @Operation(summary = "User logout", description = "Invalidate the refresh token and clear the user session.")
    public ResponseEntity<ApiResponse<Void>> logoutUser(
            @Parameter(description = "Refresh token to invalidate", required = true) @RequestParam String refreshToken) {

        String currentUserId = CurrentUser.getUserId().orElse("unknown");
        log.info("Processing logout request for user: {}", currentUserId);

        authService.logout(currentUserId, refreshToken);

        return ResponseEntity.ok(ApiResponse.success("Logged out successfully", null));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify email address", description = "Verify email address using the token received in the verification email.")
    public ResponseEntity<ApiResponse<String>> verifyEmailAddress(
            @Parameter(description = "Verification token from email", required = true) @RequestParam String token) {

        log.info("Processing email verification request");

        emailVerificationService.verifyEmailWithToken(token);

        return ResponseEntity.ok(ApiResponse.success("Email verified successfully"));
    }

    //
    @GetMapping("/verify-email")
    @Operation(summary = "Verify email address (GET)", description = "Verify email by clicking the link in the verification email.")
    public ResponseEntity<ApiResponse<String>> verifyEmailAddressViaLink(
            @Parameter(description = "Verification token from email", required = true) @RequestParam String token) {

        log.info("Processing email verification request via link");

        emailVerificationService.verifyEmailWithToken(token);

        return ResponseEntity.ok(ApiResponse.success("Email verified successfully. You can now login."));
    }

    //
    @PostMapping("/resend-verification")
    @Operation(summary = "Resend verification email", description = "Request a new verification email to be sent.")
    public ResponseEntity<ApiResponse<String>> resendVerificationEmail(
            @Parameter(description = "User's email address", required = true) @RequestParam String email) {

        log.info("Processing resend verification request for email: {}", maskEmail(email));

        emailVerificationService.sendVerificationEmailByAddress(email);

        return ResponseEntity.ok(ApiResponse.success("Verification email sent. Please check your inbox."));
    }

    //
    @PostMapping("/send-otp")
    @Operation(summary = "Send OTP code", description = "Send a 6-digit OTP code to the user's phone number. In dev mode, OTP is also sent via email.")
    public ResponseEntity<ApiResponse<String>> sendOtpCode(
            @RequestBody SendOtpRequest sendOtpRequest) {

        log.info("Processing send OTP request");

        if (sendOtpRequest.getUserId() != null) {
            otpService.sendOtpToUser(sendOtpRequest.getUserId());
        } else if (sendOtpRequest.getPhoneNumber() != null) {
            otpService.sendOtpToPhoneNumber(sendOtpRequest.getPhoneNumber());
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Either userId or phoneNumber is required"));
        }

        String successMessage = "OTP sent successfully. Check your phone (and email in development mode).";
        return ResponseEntity.ok(ApiResponse.success(successMessage));
    }

    //
    @PostMapping("/verify-phone")
    @Operation(summary = "Verify phone number", description = "Verify phone number using the 6-digit OTP code received.")
    public ResponseEntity<ApiResponse<String>> verifyPhoneNumber(
            @Valid @RequestBody VerifyOtpRequest verifyOtpRequest) {

        log.info("Processing phone verification request");

        boolean isVerified;
        if (verifyOtpRequest.getUserId() != null) {
            isVerified = otpService.verifyOtpForUser(verifyOtpRequest.getUserId(), verifyOtpRequest.getOtp());
        } else if (verifyOtpRequest.getPhoneNumber() != null) {
            isVerified = otpService.verifyOtpForPhoneNumber(verifyOtpRequest.getPhoneNumber(),
                    verifyOtpRequest.getOtp());
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Either userId or phoneNumber is required"));
        }

        if (isVerified) {
            return ResponseEntity.ok(ApiResponse.success("Phone number verified successfully"));
        } else {
            return ResponseEntity.badRequest().body(ApiResponse.error("Invalid OTP code"));
        }
    }

    //
    @PostMapping("/forgot-password")
    @Operation(summary = "Request password reset", description = "Request a password reset email. Response is always successful to prevent email enumeration.")
    public ResponseEntity<ApiResponse<String>> requestPasswordReset(
            @Parameter(description = "User's email address", required = true) @RequestParam String email) {

        log.info("Processing password reset request for email: {}", maskEmail(email));

        passwordResetService.initiatePasswordReset(email);

        // Always return success to prevent email enumeration attacks
        String successMessage = "If an account exists with this email, you will receive a password reset link.";
        return ResponseEntity.ok(ApiResponse.success(successMessage));
    }

    //
    @GetMapping("/validate-reset-token")
    @Operation(summary = "Validate reset token", description = "Check if a password reset token is still valid before showing the reset form.")
    public ResponseEntity<ApiResponse<Boolean>> validatePasswordResetToken(
            @Parameter(description = "Password reset token", required = true) @RequestParam String token) {

        log.debug("Validating password reset token");

        boolean isTokenValid = passwordResetService.isResetTokenValid(token);

        if (isTokenValid) {
            return ResponseEntity.ok(ApiResponse.success("Token is valid", true));
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Token is invalid or expired", false));
        }
    }

    //
    @PostMapping("/reset-password")
    @Operation(summary = "Reset password", description = "Reset password using the token received in the password reset email.")
    public ResponseEntity<ApiResponse<String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest resetPasswordRequest) {

        log.info("Processing password reset request");

        passwordResetService.resetPasswordWithToken(
                resetPasswordRequest.getToken(),
                resetPasswordRequest.getNewPassword());

        String successMessage = "Password reset successfully. You can now login with your new password.";
        return ResponseEntity.ok(ApiResponse.success(successMessage));
    }

    @GetMapping("/reset-password")
    @Operation(summary = "Validate reset token (page)", description = "Validate token when user clicks the password reset link.")
    public ResponseEntity<ApiResponse<String>> validateResetTokenForPage(
            @Parameter(description = "Password reset token", required = true) @RequestParam String token) {

        boolean isTokenValid = passwordResetService.isResetTokenValid(token);

        if (isTokenValid) {
            return ResponseEntity.ok(ApiResponse.success(
                    "Token is valid. Submit your new password with POST /auth/reset-password"));
        } else {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Invalid or expired token. Please request a new password reset."));
        }
    }

    private void sendVerificationEmailAfterRegistration(AuthResponse authenticationResponse) {
        try {
            if (authenticationResponse.getUser() != null && authenticationResponse.getUser().getId() != null) {
                emailVerificationService.sendVerificationEmail(authenticationResponse.getUser().getId());
            }
        } catch (Exception emailException) {
            log.warn("Failed to send verification email after registration: {}", emailException.getMessage());
            // Don't fail registration if email sending fails
        }
    }

    private String maskEmail(String emailAddress) {
        if (emailAddress == null || !emailAddress.contains("@")) {
            return "***";
        }
        int atSignIndex = emailAddress.indexOf("@");
        if (atSignIndex <= 2) {
            return "***" + emailAddress.substring(atSignIndex);
        }
        return emailAddress.substring(0, 2) + "***" + emailAddress.substring(atSignIndex);
    }
}