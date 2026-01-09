package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;

import com.microsoft.graph.models.PasswordProfile;
import com.microsoft.graph.requests.GraphServiceClient;
import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static io.netty.util.ResourceLeakDetector.isEnabled;

@Component
@Slf4j
public class MicrosoftGraphClient {


    private GraphServiceClient graphClient;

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

                graphClient = new GraphServiceClient(credential, "https://graph.microsoft.com/.default");
                log.info("Microsoft Graph client initialized successfully");
            } catch (Exception e) {
                log.error("Failed to initialize Microsoft Graph client: {}", e.getMessage());
            }
        } else {
            log.warn("Microsoft Graph client is disabled or not configured");
        }
    }


     //Reset user password via Microsoft Graph API

    public boolean resetPassword(String userId, String newPassword, boolean forceChangeOnNextLogin) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled, simulating password reset for: {}", userId);
            return true; // Simulate success for development
        }

        try {
            log.info("Resetting password via MS Graph for user: {}", userId);

            PasswordProfile passwordProfile = new PasswordProfile();
            passwordProfile.setPassword(newPassword);
            passwordProfile.setForceChangePasswordNextSignIn(forceChangeOnNextLogin);

            User user = new User();
            user.setPasswordProfile(passwordProfile);

            graphClient.users().byUserId(userId).patch(user);

            log.info("Password reset successful for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to reset password for user {}: {}", userId, e.getMessage());
            return false;
        }
    }


     //Reset MFA methods via Microsoft Graph API

    public boolean resetPassword(String userId, String newPassword, boolean forceChangeOnNextLogin) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled, simulating password reset for: {}", userId);
            return true; // Simulate success for development
        }

        try {
            log.info("Resetting password via MS Graph for user: {}", userId);

            PasswordProfile passwordProfile = new PasswordProfile();
            passwordProfile.setPassword(newPassword);
            passwordProfile.setForceChangePasswordNextSignIn(forceChangeOnNextLogin);

            User user = new User();
            user.setPasswordProfile(passwordProfile);

            graphClient.users().byUserId(userId).patch(user);

            log.info("Password reset successful for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to reset password for user {}: {}", userId, e.getMessage());
            return false;
        }
    }


     //Get active sign-in sessions
    public List<SessionResponse.SessionInfo> getActiveSessions(String userId) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled, returning empty sessions for: {}", userId);
            return Collections.emptyList();
        }

        try {
            log.info("Getting active sessions via MS Graph for user: {}", userId);

            var signInActivities = graphClient.users()
                    .byUserId(userId)
                    .get();

            List<SessionResponse.SessionInfo> sessions = new ArrayList<>();

            // Get sign-in activity
            if (signInActivities != null && signInActivities.getSignInActivity() != null) {
                var activity = signInActivities.getSignInActivity();

                SessionResponse.SessionInfo session = SessionResponse.SessionInfo.builder()
                        .sessionId("current")
                        .deviceInfo("Last Sign-In")
                        .ipAddress("N/A")
                        .location("N/A")
                        .createdAt(toLocalDateTime(activity.getLastSignInDateTime()))
                        .lastActivity(toLocalDateTime(activity.getLastNonInteractiveSignInDateTime()))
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


    //Revoke all sign-in sessions
    public boolean revokeAllSessions(String userId) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled, simulating session revocation for: {}", userId);
            return true;
        }

        try {
            log.info("Revoking all sessions via MS Graph for user: {}", userId);

            // Revoke all refresh tokens - forces re-authentication
            graphClient.users()
                    .byUserId(userId)
                    .revokeSignInSessions()
                    .post();

            log.info("All sessions revoked for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to revoke sessions for user {}: {}", userId, e.getMessage());
            return false;
        }
    }
    public User getUser(String userId) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled");
            return null;
        }

        try {
            return graphClient.users()
                    .byUserId(userId)
                    .get();
        } catch (Exception e) {
            log.error("Failed to get user {}: {}", userId, e.getMessage());
            return null;
        }
    }


     //check if user account is locked

    public boolean isAccountLocked(String userId) {
        if (!isEnabled()) {
            return false;
        }

        try {
            User user = graphClient.users()
                    .byUserId(userId)
                    .get();

            return user != null && Boolean.FALSE.equals(user.getAccountEnabled());
        } catch (Exception e) {
            log.error("Failed to check lock status for user {}: {}", userId, e.getMessage());
            return false;
        }
    }


     //Unlock user account (enable account)

    public boolean unlockAccount(String userId) {
        if (!isEnabled()) {
            log.warn("Graph client not enabled, simulating unlock for: {}", userId);
            return true;
        }

        try {
            log.info("Unlocking account via MS Graph for user: {}", userId);

            User user = new User();
            user.setAccountEnabled(true);

            graphClient.users().byUserId(userId).patch(user);

            log.info("Account unlocked for user: {}", userId);
            return true;

        } catch (Exception e) {
            log.error("Failed to unlock account for user {}: {}", userId, e.getMessage());
            return false;
        }
    }


     //Check if Graph client is enabled and configured

    private boolean isEnabled() {
        return enabled && graphClient != null;
    }


     //Convert OffsetDateTime to LocalDateTime

    private LocalDateTime toLocalDateTime(OffsetDateTime offsetDateTime) {
        if (offsetDateTime == null) {
            return null;
        }
        return offsetDateTime.toLocalDateTime();
    }
}
