package com.vegaops.userservice.service;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.ApprovalStatus;
import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.dto.request.LoginRequest;
import com.vegaops.userservice.dto.request.RegisterRequest;
import com.vegaops.userservice.dto.request.SocialLoginRequest;
import com.vegaops.userservice.dto.response.AuthResponse;
import com.vegaops.userservice.dto.response.SocialUserInfo;
import com.vegaops.userservice.dto.response.UserDto;
import com.vegaops.userservice.exception.UserAlreadyExistsException;
import com.vegaops.userservice.repository.UserRepository;
import com.vegaops.userservice.service.mfa.MfaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

// Authentication Service
@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final KeycloakService keycloakService;
    private final RedisTemplate<String, Object> redisTemplate;
    private final LoginHistoryService loginHistoryService;
    private final SocialAuthService socialAuthService;
    private final AdLinkingService adLinkingService;
    private final IdentityServiceClient identityServiceClient;
    private final MfaService mfaService;

    private static final String TOKEN_CACHE_PREFIX = "vegaops:token:";
    private static final String MFA_PENDING_PREFIX = "vegaops:mfa_pending:";
    private static final long MFA_PENDING_TTL_SECONDS = 300; // 5 minutes to complete MFA
    private static final long TOKEN_CACHE_TTL_SECONDS = 3600; // 1 hour
    private static final long REMEMBER_ME_CACHE_TTL_SECONDS = 2592000; // 30 days
    private static final int MAX_FAILED_LOGIN_ATTEMPTS = 5;
    private static final int ACCOUNT_LOCKOUT_DURATION_MINUTES = 30;

    private static final String ALLOWED_EMAIL_DOMAIN = "@veganext.com";

    // Register new user
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        log.info("Registering new user: {}", request.getUsername());

        // Enforce corporate email domain
        String emailLower = request.getEmail().toLowerCase().trim();
        if (!emailLower.endsWith(ALLOWED_EMAIL_DOMAIN)) {
            log.warn("Registration blocked: email domain not allowed for {}", request.getUsername());
            throw new IllegalArgumentException(
                "Registration is restricted to @veganext.com email addresses");
        }

        // Check if user exists
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new UserAlreadyExistsException("Username already taken: " + request.getUsername());
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new UserAlreadyExistsException("Email already registered: " + request.getEmail());
        }

        // Create user in Keycloak first
        String keycloakId = keycloakService.createUser(request);

        // Create user in local database — pending admin approval
        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .phoneNumber(request.getPhoneNumber())
                .keycloakId(keycloakId)
                .role(request.getRole() != null ? request.getRole() : Role.IT_SUPPORT)
                .emailVerified(false)
                .phoneVerified(false)
                .enabled(false)
                .approvalStatus(ApprovalStatus.PENDING)
                .build();

        user = userRepository.save(user);
        log.info("User registered successfully: {} with ID: {}", user.getUsername(), user.getId());

        // AD provisioning runs asynchronously after this transaction commits so it never
        // blocks the registration response (identity-service calls can take several seconds).
        final UUID savedUserId = user.getId();
        final String adUname = user.getUsername();
        final String adEmail = user.getEmail();
        final String adDisplayName = user.getFirstName() + " " + user.getLastName();

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                CompletableFuture.runAsync(() -> {
                    try {
                        log.info("Async AD provisioning: creating AD user for: {}", adUname);
                        IdentityServiceClient.AdUserCreationResponse adResponse =
                                identityServiceClient.createAdUser(adUname, adEmail, adDisplayName);
                        if (adResponse != null && adResponse.isSuccess()) {
                            userRepository.findById(savedUserId).ifPresent(u -> {
                                if (adResponse.getObjectGuid() != null && !adResponse.getObjectGuid().isEmpty()) {
                                    u.setAdObjectGuid(adResponse.getObjectGuid());
                                    u.setAdUsername(adResponse.getAdUsername());
                                    u.setAdLinked(true);
                                    u.setAdLinkedAt(LocalDateTime.now());
                                    log.info("Async AD provisioning: linked {} (guid: {})", adUname, adResponse.getObjectGuid());
                                } else {
                                    u.setAdUsername(adResponse.getAdUsername());
                                    log.warn("Async AD provisioning: no objectGuid for {}, will try auto-link", adUname);
                                }
                                userRepository.save(u);
                            });
                        } else {
                            log.warn("Async AD provisioning: creation failed for {} — {}",
                                    adUname, adResponse != null ? adResponse.getErrorMessage() : "unknown");
                        }
                    } catch (Exception e) {
                        log.error("Async AD provisioning: exception for {}: {}", adUname, e.getMessage());
                    }
                    // Fallback auto-link + identity sync
                    userRepository.findById(savedUserId).ifPresent(u -> {
                        if (!Boolean.TRUE.equals(u.getAdLinked())) {
                            adLinkingService.autoLinkByEmail(u);
                        }
                        identityServiceClient.syncUser(u);
                    });
                });
            }
        });

        // Do NOT auto-login — account requires admin approval before access is granted
        AuthResponse authResponse = new AuthResponse();
        authResponse.setUser(UserDto.fromEntity(user));
        authResponse.setPendingApproval(true);
        log.info("User {} registered and is pending admin approval", user.getUsername());

        return authResponse;
    }

    // User login with account lockout, MFA, and login history
    @Transactional
    public AuthResponse login(LoginRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        log.info("User login attempt: {}", request.getUsernameOrEmail());

        // Find user in database
        User user = userRepository.findByUsernameOrEmail(
                request.getUsernameOrEmail(),
                request.getUsernameOrEmail())
                .orElseThrow(() -> new org.springframework.security.authentication.BadCredentialsException(
                        "Invalid credentials"));

        // Check if account is locked
        if (user.isAccountLocked()) {
            log.warn("Login attempt for locked account: {}", user.getUsername());
            loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                    httpRequest, "Account is locked until " + user.getAccountLockedUntil());
            throw new org.springframework.security.authentication.BadCredentialsException(
                    "Account is locked. Please try again later or contact support.");
        }

        // Check approval status before anything else
        if (user.getApprovalStatus() == ApprovalStatus.PENDING) {
            loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                    httpRequest, "Account pending admin approval");
            throw new org.springframework.security.authentication.BadCredentialsException(
                    "Your account is pending admin approval. You will be notified once access is granted.");
        }
        if (user.getApprovalStatus() == ApprovalStatus.REJECTED) {
            loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                    httpRequest, "Account rejected by admin");
            throw new org.springframework.security.authentication.BadCredentialsException(
                    "Your registration was rejected. Please contact support for more information.");
        }

        if (!user.getEnabled()) {
            loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                    httpRequest, "Account is disabled");
            throw new org.springframework.security.authentication.BadCredentialsException("Account is disabled");
        }

        try {
            // Authenticate with Keycloak
            AuthResponse authResponse = keycloakService.login(
                    user.getUsername(),
                    request.getPassword(),
                    request.isRememberMe());

            // Check if MFA is enabled
            if (Boolean.TRUE.equals(user.getMfaEnabled())) {
                // Generate temporary token for MFA verification
                String mfaToken = UUID.randomUUID().toString();
                cacheMfaPendingToken(mfaToken, user.getId().toString(), request.isRememberMe(), 
                        authResponse.getRefreshToken());

                // Don't return full auth yet - need MFA verification
                authResponse.setRequiresMfa(true);
                authResponse.setMfaToken(mfaToken);
                authResponse.setAccessToken(null); // Clear tokens until MFA verified
                authResponse.setRefreshToken(null);
                authResponse.setUser(UserDto.fromEntity(user));

                log.info("Password verified for user: {}. MFA verification required.", user.getUsername());
                return authResponse;
            }

            // Successful login without MFA - reset failed attempts and update last login
            user.resetFailedLoginAttempts();
            user.setLastLogin(LocalDateTime.now());
            userRepository.save(user);

            authResponse.setUser(UserDto.fromEntity(user));

            // Cache token in Redis with extended TTL for remember me
            long cacheTtl = request.isRememberMe() ? REMEMBER_ME_CACHE_TTL_SECONDS : TOKEN_CACHE_TTL_SECONDS;
            cacheToken(user.getId().toString(), authResponse.getAccessToken(), cacheTtl);

            // Record successful login
            loginHistoryService.recordSuccessfulLogin(user.getId(), user.getUsername(), httpRequest);

            log.info("User logged in successfully (no MFA): {}", user.getUsername());
            return authResponse;

        } catch (Exception e) {
            // Failed login - increment failed attempts
            user.incrementFailedLoginAttempts();

            // Check if account should be locked
            if (user.getFailedLoginAttempts() >= MAX_FAILED_LOGIN_ATTEMPTS) {
                user.lockAccount(ACCOUNT_LOCKOUT_DURATION_MINUTES);
                log.warn("Account locked due to failed login attempts: {}", user.getUsername());
                loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                        httpRequest, "Account locked after " + MAX_FAILED_LOGIN_ATTEMPTS + " failed attempts");
            } else {
                loginHistoryService.recordFailedLogin(user.getId(), user.getUsername(),
                        httpRequest, "Invalid credentials - Attempt " + user.getFailedLoginAttempts());
            }

            userRepository.save(user);

            log.warn("Failed login attempt for user: {} - Attempts: {}",
                    user.getUsername(), user.getFailedLoginAttempts());
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid credentials");
        }
    }

    // Verify MFA code during login and complete authentication.
    @Transactional
    public AuthResponse verifyMfaAndCompleteLogin(String mfaToken, String code,
                                                   jakarta.servlet.http.HttpServletRequest httpRequest) {
        log.info("Processing MFA verification");

        // Retrieve pending MFA authentication
        MfaPendingAuth pendingAuth = getMfaPendingAuth(mfaToken);
        if (pendingAuth == null) {
            throw new org.springframework.security.authentication.BadCredentialsException(
                    "MFA session expired or invalid. Please log in again.");
        }

        UUID userId = UUID.fromString(pendingAuth.getUserId());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Verify MFA code
        MfaService.MfaLoginVerificationResult verificationResult =
                mfaService.verifyLoginCodeWithBackup(userId, code);

        if (!verificationResult.isValid()) {
            log.warn("MFA verification failed for user: {}", user.getUsername());
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid MFA code");
        }

        // MFA verified - complete login
        removeMfaPendingToken(mfaToken);

        // Reset failed attempts and update last login
        user.resetFailedLoginAttempts();
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        // Get new tokens from Keycloak (we already authenticated, just need fresh tokens)
        AuthResponse authResponse = keycloakService.refreshToken(pendingAuth.getRefreshToken());
        authResponse.setUser(UserDto.fromEntity(user));
        authResponse.setRequiresMfa(false);
        authResponse.setMfaToken(null);

        // Cache token
        long cacheTtl = pendingAuth.isRememberMe() ? REMEMBER_ME_CACHE_TTL_SECONDS : TOKEN_CACHE_TTL_SECONDS;
        cacheToken(user.getId().toString(), authResponse.getAccessToken(), cacheTtl);

        // Record successful login
        loginHistoryService.recordSuccessfulLogin(user.getId(), user.getUsername(), httpRequest);

        log.info("User logged in successfully with MFA: {}", user.getUsername());
        
        // Add warning if backup code was used
        if (verificationResult.isBackupCodeUsed()) {
            authResponse.setMessage(verificationResult.getMessage());
        }
        
        return authResponse;
    }

    // Cache temporary token for MFA pending authentication
    private void cacheMfaPendingToken(String mfaToken, String userId, boolean rememberMe, String refreshToken) {
        String key = MFA_PENDING_PREFIX + mfaToken;
        MfaPendingAuth pendingAuth = new MfaPendingAuth(userId, rememberMe, refreshToken);
        redisTemplate.opsForValue().set(key, pendingAuth, MFA_PENDING_TTL_SECONDS, TimeUnit.SECONDS);
        log.debug("MFA pending token cached: {}", mfaToken);
    }

    // Get pending MFA authentication data
    private MfaPendingAuth getMfaPendingAuth(String mfaToken) {
        String key = MFA_PENDING_PREFIX + mfaToken;
        return (MfaPendingAuth) redisTemplate.opsForValue().get(key);
    }

    // Remove pending MFA token
    private void removeMfaPendingToken(String mfaToken) {
        String key = MFA_PENDING_PREFIX + mfaToken;
        redisTemplate.delete(key);
        log.debug("MFA pending token removed: {}", mfaToken);
    }

    // Simple DTO for MFA pending authentication
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    @lombok.Data
    private static class MfaPendingAuth implements java.io.Serializable {
        private static final long serialVersionUID = 1L;
        private String userId;
        private boolean rememberMe;
        private String refreshToken;
    }

    @Transactional
    public AuthResponse socialLogin(SocialLoginRequest request, jakarta.servlet.http.HttpServletRequest httpRequest) {
        log.info("Social login attempt for provider: {}", request.getProvider());

        // 1. Verify social token
        SocialUserInfo socialInfo = socialAuthService.verifyToken(request.getProvider(), request.getToken());
        log.info("Social token verified for email: {}", socialInfo.getEmail());

        // 2. Find or create user
        User user = userRepository.findByEmail(socialInfo.getEmail())
                .orElseGet(() -> createSocialUser(socialInfo));

        // 3. Update social info if needed
        if (user.getAuthProvider() == null) {
            user.setAuthProvider(socialInfo.getProvider());
            user.setProviderId(socialInfo.getProviderId());
            userRepository.save(user);
        }

        if (!user.getEnabled()) {
            throw new org.springframework.security.authentication.BadCredentialsException("Account is disabled");
        }

        // 4. Authenticate with Keycloak
        // Since we don't have the user's password, we need a way to get a token.
        // Option A: Token Exchange (Best)
        // Option B: Keycloak Direct Login if we know a "master secret" or use a
        // temporary password.
        // For this demo, let's assume we use a "Social Login" specific flow in
        // Keycloak.
        // In a real production setup with Keycloak, you'd use the Identity Broker flow.

        // Mocking Keycloak auth for social login by returning a token from Keycloak
        // In reality, this would be an exchange or we'd have a specific password for
        // social users.
        AuthResponse authResponse;
        try {
            // Attempt to login with a placeholder password for social users
            // Or use an admin-generated token if supported.
            // Here we use a dedicated method in KeycloakService if possible.
            authResponse = keycloakService.login(user.getUsername(), "SocialUser@123!", false);
        } catch (Exception e) {
            log.warn("Failed to login social user to Keycloak, resetting password and trying again");
            keycloakService.resetUserPassword(user.getKeycloakId(), "SocialUser@123!", false);
            authResponse = keycloakService.login(user.getUsername(), "SocialUser@123!", false);
        }

        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        authResponse.setUser(UserDto.fromEntity(user));
        cacheToken(user.getId().toString(), authResponse.getAccessToken(), TOKEN_CACHE_TTL_SECONDS);
        loginHistoryService.recordSuccessfulLogin(user.getId(), user.getUsername(), httpRequest);

        return authResponse;
    }

    private User createSocialUser(SocialUserInfo socialInfo) {
        log.info("Creating new social user for email: {}", socialInfo.getEmail());

        String username = socialInfo.getEmail();

        RegisterRequest registerRequest = RegisterRequest.builder()
                .username(username)
                .email(socialInfo.getEmail())
                .password("SocialUser@123!") // Default random password for social users
                .firstName(socialInfo.getFirstName())
                .lastName(socialInfo.getLastName())
                .role(Role.IT_SUPPORT)
                .build();

        // Create in Keycloak
        String keycloakId = keycloakService.createUser(registerRequest);
        keycloakService.verifyUserEmail(keycloakId);

        // Create locally
        User user = User.builder()
                .username(username)
                .email(socialInfo.getEmail())
                .firstName(socialInfo.getFirstName())
                .lastName(socialInfo.getLastName())
                .keycloakId(keycloakId)
                .role(Role.IT_SUPPORT)
                .authProvider(socialInfo.getProvider())
                .providerId(socialInfo.getProviderId())
                .emailVerified(true)
                .enabled(true)
                .build();

        User saved = userRepository.save(user);
        identityServiceClient.syncUser(saved);
        return saved;
    }

    // Refresh access token
    public AuthResponse refreshToken(String refreshToken) {
        log.info("Refreshing access token");
        return keycloakService.refreshToken(refreshToken);
    }

    // Logout user
    public void logout(String userId, String refreshToken) {
        log.info("Logging out user: {}", userId);

        // Invalidate token in Keycloak
        keycloakService.logout(refreshToken);

        // Remove token from Redis cache
        removeTokenFromCache(userId);

        log.info("User logged out successfully");
    }

    // Cache token in Redis
    private void cacheToken(String userId, String accessToken, long ttlSeconds) {
        String key = TOKEN_CACHE_PREFIX + userId;
        redisTemplate.opsForValue().set(key, accessToken, ttlSeconds, TimeUnit.SECONDS);
        log.debug("Token cached for user: {} (TTL: {}s)", userId, ttlSeconds);
    }

    // Get cached token from Redis
    public String getCachedToken(String userId) {
        String key = TOKEN_CACHE_PREFIX + userId;
        return (String) redisTemplate.opsForValue().get(key);
    }

    // Remove token from Redis cache
    private void removeTokenFromCache(String userId) {
        String key = TOKEN_CACHE_PREFIX + userId;
        redisTemplate.delete(key);
        log.debug("Token removed from cache for user: {}", userId);
    }

    // Check if token is valid (exists in cache)
    public boolean isTokenValid(String userId) {
        String key = TOKEN_CACHE_PREFIX + userId;
        return redisTemplate.hasKey(key);
    }
}
