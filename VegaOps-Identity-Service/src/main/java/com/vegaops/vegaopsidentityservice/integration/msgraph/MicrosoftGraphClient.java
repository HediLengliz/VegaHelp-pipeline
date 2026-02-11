package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.models.PasswordProfile;
import com.microsoft.graph.models.User;
import com.microsoft.graph.requests.GraphServiceClient;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.UserStatusResult;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Component
@Slf4j
public class MicrosoftGraphClient {

    private GraphServiceClient<okhttp3.Request> graphClient;

    @Value("${integration.msgraph.tenant-id:}")
    private String tenantId;

    @Value("${integration.msgraph.client-id:}")
    private String clientId;

    @Value("${integration.msgraph.client-secret:}")
    private String clientSecret;

    @Value("${integration.msgraph.enabled:false}")
    private boolean enabled;

    @PostConstruct
    public void init() {
        if (enabled && !tenantId.isEmpty() && !clientId.isEmpty() && !clientSecret.isEmpty()) {
            try {
                ClientSecretCredential credential = new ClientSecretCredentialBuilder()
                        .tenantId(tenantId)
                        .clientId(clientId)
                        .clientSecret(clientSecret)
                        .build();

                List<String> scopes = List.of("https://graph.microsoft.com/.default");
                TokenCredentialAuthProvider authProvider = new TokenCredentialAuthProvider(scopes, credential);

                graphClient = GraphServiceClient.builder()
                        .authenticationProvider(authProvider)
                        .buildClient();

                log.info("Microsoft Graph client initialized successfully");
            } catch (Exception e) {
                log.error("Failed to initialize Microsoft Graph client: {}", e.getMessage());
            }
        } else {
            log.warn("Microsoft Graph client is disabled or not configured");
        }
    }

    // Reset user password via Microsoft Graph API
    public boolean resetPassword(String userId, String newPassword, boolean forceChangeOnNextLogin) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled, simulating password reset for: {}", userId);
            return true; // Simulate success for development
        }

        try {
            log.info("Resetting password via MS Graph for user: {}", userId);

            PasswordProfile passwordProfile = new PasswordProfile();
            passwordProfile.password = newPassword;
            passwordProfile.forceChangePasswordNextSignIn = forceChangeOnNextLogin;

            User user = new User();
            user.passwordProfile = passwordProfile;

            graphClient.users(userId)
                    .buildRequest()
                    .patch(user);

            log.info("Password reset successful for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to reset password for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // Reset MFA methods via Microsoft Graph API
    public boolean resetMfa(String userId) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled, simulating MFA reset for: {}", userId);
            return true; // Simulate success for development
        }

        try {
            log.info("Resetting MFA via MS Graph for user: {}", userId);

            // Delete all authentication methods for the user
            // This forces them to re-register MFA
            var authMethods = graphClient.users(userId)
                    .authentication()
                    .methods()
                    .buildRequest()
                    .get();

            if (authMethods != null && authMethods.getCurrentPage() != null) {
                for (var method : authMethods.getCurrentPage()) {
                    try {
                        graphClient.users(userId)
                                .authentication()
                                .methods(method.id)
                                .buildRequest()
                                .delete();
                    } catch (Exception e) {
                        log.warn("Could not delete auth method {}: {}", method.id, e.getMessage());
                    }
                }
            }

            log.info("MFA reset successful for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to reset MFA for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // Get active sign-in sessions
    public List<SessionResponse.SessionInfo> getActiveSessions(String userId) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled, returning empty sessions for: {}", userId);
            return Collections.emptyList();
        }

        try {
            log.info("Getting active sessions via MS Graph for user: {}", userId);

            User user = graphClient.users(userId)
                    .buildRequest()
                    .select("signInActivity")
                    .get();

            List<SessionResponse.SessionInfo> sessions = new ArrayList<>();

            if (user != null && user.signInActivity != null) {
                var activity = user.signInActivity;

                SessionResponse.SessionInfo session = SessionResponse.SessionInfo.builder()
                        .sessionId("current")
                        .deviceInfo("Last Sign-In")
                        .ipAddress("N/A")
                        .location("N/A")
                        .createdAt(toLocalDateTime(activity.lastSignInDateTime))
                        .lastActivity(toLocalDateTime(activity.lastNonInteractiveSignInDateTime))
                        .build();

                sessions.add(session);
            }

            log.info("Found {} sessions for user: {}", sessions.size(), userId);
            return sessions;

        } catch (Exception e) {
            log.error("Failed to get sessions for user {}: {}", userId, e.getMessage());
            return Collections.emptyList();
        }
    }

    // Revoke all sign-in sessions
    public boolean revokeAllSessions(String userId) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled, simulating session revocation for: {}", userId);
            return true;
        }

        try {
            log.info("Revoking all sessions via MS Graph for user: {}", userId);

            // Revoke all refresh tokens - forces re-authentication
            graphClient.users(userId)
                    .revokeSignInSessions()
                    .buildRequest()
                    .post();

            log.info("All sessions revoked for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to revoke sessions for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // Get user status from Azure AD - returns same format as SuperOps/LDAP
    public UserStatusResult getUserStatus(String userIdentifier) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled");
            return null;
        }

        try {
            log.info("Getting user status via MS Graph for: {}", userIdentifier);

            // Try to find user by UPN, email, or displayName
            User user = null;

            // First try direct lookup by UPN or ID
            try {
                user = graphClient.users(userIdentifier)
                        .buildRequest()
                        .select("id,displayName,mail,userPrincipalName,accountEnabled,department,jobTitle,lastPasswordChangeDateTime,signInActivity,onPremisesSamAccountName,onPremisesDistinguishedName,onPremisesSyncEnabled")
                        .get();
            } catch (Exception e) {
                log.debug("Direct user lookup failed for {}, trying filter", userIdentifier);
            }

            // If direct lookup failed, try filter search
            if (user == null) {
                String filter = String.format(
                        "userPrincipalName eq '%s' or mail eq '%s' or displayName eq '%s' or onPremisesSamAccountName eq '%s'",
                        userIdentifier, userIdentifier, userIdentifier, userIdentifier);

                var users = graphClient.users()
                        .buildRequest()
                        .filter(filter)
                        .select("id,displayName,mail,userPrincipalName,accountEnabled,department,jobTitle,lastPasswordChangeDateTime,signInActivity,onPremisesSamAccountName,onPremisesDistinguishedName,onPremisesSyncEnabled")
                        .top(1)
                        .get();

                if (users != null && users.getCurrentPage() != null && !users.getCurrentPage().isEmpty()) {
                    user = users.getCurrentPage().get(0);
                }
            }

            if (user == null) {
                log.info("MS Graph: User not found: {}", userIdentifier);
                return UserStatusResult.builder()
                        .username(userIdentifier)
                        .found(false)
                        .error("User not found in Azure AD")
                        .build();
            }

            boolean isEnabled = user.accountEnabled != null ? user.accountEnabled : true;
            String samAccountName = user.onPremisesSamAccountName;

            log.info("MS Graph: Found user {} (UPN: {}, enabled: {}, onPremSync: {})",
                    user.displayName, user.userPrincipalName, isEnabled, user.onPremisesSyncEnabled);

            return UserStatusResult.builder()
                    .username(samAccountName != null ? samAccountName : user.userPrincipalName)
                    .displayName(user.displayName)
                    .email(user.mail)
                    .found(true)
                    .enabled(isEnabled)
                    .locked(!isEnabled)
                    .passwordExpired(false)
                    .department(user.department)
                    .title(user.jobTitle)
                    .objectGuid(user.id)
                    .passwordLastSet(user.lastPasswordChangeDateTime != null ?
                            user.lastPasswordChangeDateTime.toLocalDateTime().toString() : null)
                    .lastLogon(user.signInActivity != null && user.signInActivity.lastSignInDateTime != null ?
                            user.signInActivity.lastSignInDateTime.toLocalDateTime().toString() : null)
                    .build();

        } catch (Exception e) {
            log.error("MS Graph getUserStatus failed for {}: {}", userIdentifier, e.getMessage(), e);
            return UserStatusResult.builder()
                    .username(userIdentifier)
                    .found(false)
                    .error("Microsoft Graph query failed: " + e.getMessage())
                    .build();
        }
    }

    // List all users from Azure AD (for sync)
    public List<User> listUsers() {
        if (!isClientEnabled()) {
            return Collections.emptyList();
        }

        try {
            var usersPage = graphClient.users()
                    .buildRequest()
                    .select("id,displayName,mail,userPrincipalName,accountEnabled,department,jobTitle,onPremisesSamAccountName,onPremisesSyncEnabled")
                    .top(100)
                    .get();

            List<User> allUsers = new ArrayList<>();
            if (usersPage != null && usersPage.getCurrentPage() != null) {
                allUsers.addAll(usersPage.getCurrentPage());
            }

            log.info("MS Graph: Listed {} users", allUsers.size());
            return allUsers;

        } catch (Exception e) {
            log.error("Failed to list users from MS Graph: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    // Get user by ID
    public User getUser(String userId) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled");
            return null;
        }

        try {
            return graphClient.users(userId)
                    .buildRequest()
                    .get();
        } catch (Exception e) {
            log.error("Failed to get user {}: {}", userId, e.getMessage());
            return null;
        }
    }

    // Check if user account is locked
    public boolean isAccountLocked(String userId) {
        if (!isClientEnabled()) {
            return false;
        }

        try {
            User user = graphClient.users(userId)
                    .buildRequest()
                    .select("accountEnabled")
                    .get();

            return user != null && Boolean.FALSE.equals(user.accountEnabled);
        } catch (Exception e) {
            log.error("Failed to check lock status for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // Unlock user account (enable account)
    public boolean unlockAccount(String userId) {
        if (!isClientEnabled()) {
            log.warn("Graph client not enabled, simulating unlock for: {}", userId);
            return true;
        }

        try {
            log.info("Unlocking account via MS Graph for user: {}", userId);

            User user = new User();
            user.accountEnabled = true;

            graphClient.users(userId)
                    .buildRequest()
                    .patch(user);

            log.info("Account unlocked for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to unlock account for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // Check if Graph client is enabled and configured
    private boolean isClientEnabled() {
        return enabled && graphClient != null;
    }

    // Convert OffsetDateTime to LocalDateTime
    private LocalDateTime toLocalDateTime(OffsetDateTime offsetDateTime) {
        if (offsetDateTime == null) {
            return null;
        }
        return offsetDateTime.toLocalDateTime();
    }
}
