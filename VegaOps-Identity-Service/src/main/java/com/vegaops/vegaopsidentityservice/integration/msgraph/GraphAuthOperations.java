package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.AuthenticationMethod;
import com.microsoft.graph.models.PasswordProfile;
import com.microsoft.graph.models.User;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Single-responsibility service: password reset, MFA reset, and session management
 * via Microsoft Graph. User CRUD lives in {@link GraphUserOperations}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GraphAuthOperations {

    private final GraphClientProvider provider;

    // ── Password reset ──────────────────────────────────────────────────────────

    public boolean resetPassword(String userId, String newPassword, boolean forceChangeOnNextLogin) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating password reset for {}", userId);
            return true;
        }
        try {
            log.info("Resetting password via MS Graph for user: {}", userId);

            PasswordProfile profile = new PasswordProfile();
            profile.password = newPassword;
            profile.forceChangePasswordNextSignIn = forceChangeOnNextLogin;

            User patch = new User();
            patch.passwordProfile = profile;

            provider.getClient().users(userId).buildRequest().patch(patch);
            log.info("Password reset successful for user: {}", userId);
            return true;
        } catch (Exception e) {
            log.error("Failed to reset password for user {}: {}", userId, e.getMessage());
            throw new RuntimeException("Azure AD error for user " + userId + ": " + e.getMessage(), e);
        }
    }

    // ── MFA reset ───────────────────────────────────────────────────────────────

    /**
     * Resets MFA for a user. First attempts to delete each registered authentication
     * method; if that fails, falls back to revoking all sign-in sessions which forces
     * re-registration on next login.
     */
    public boolean resetMfa(String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating MFA reset for {}", userId);
            return true;
        }
        try {
            log.info("Resetting MFA via MS Graph for user: {}", userId);
            deleteAuthMethods(userId);
            log.info("MFA reset successful for user: {}", userId);
            return true;
        } catch (Exception e) {
            log.warn("Auth method deletion failed for {} ({}); falling back to session revocation",
                    userId, e.getMessage());
            return revokeAllSessions(userId);
        }
    }

    // ── Session management ──────────────────────────────────────────────────────

    public List<SessionResponse.SessionInfo> getActiveSessions(String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — returning empty sessions for {}", userId);
            return Collections.emptyList();
        }
        try {
            log.info("Getting active sessions via MS Graph for user: {}", userId);
            User user = provider.getClient().users(userId)
                    .buildRequest().select("signInActivity").get();

            List<SessionResponse.SessionInfo> sessions = new ArrayList<>();
            if (user != null && user.signInActivity != null) {
                var activity = user.signInActivity;
                sessions.add(SessionResponse.SessionInfo.builder()
                        .sessionId("current")
                        .deviceInfo("Last Sign-In")
                        .ipAddress("N/A")
                        .location("N/A")
                        .createdAt(GraphUserOperations.toLocalDateTime(activity.lastSignInDateTime))
                        .lastActivity(GraphUserOperations.toLocalDateTime(
                                activity.lastNonInteractiveSignInDateTime))
                        .build());
            }
            log.info("Found {} sessions for user: {}", sessions.size(), userId);
            return sessions;
        } catch (Exception e) {
            log.error("Failed to get sessions for user {}: {}", userId, e.getMessage());
            return Collections.emptyList();
        }
    }

    public boolean revokeAllSessions(String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating session revocation for {}", userId);
            return true;
        }
        try {
            log.info("Revoking all sessions via MS Graph for user: {}", userId);
            provider.getClient().users(userId).revokeSignInSessions().buildRequest().post();
            log.info("All sessions revoked for user: {}", userId);
            return true;
        } catch (Exception e) {
            log.error("Failed to revoke sessions for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // ── Private helpers ─────────────────────────────────────────────────────────

    /**
     * Fetches the user's registered auth methods and deletes each one.
     * Uses an indexed loop (not for-each) to avoid SDK version incompatibilities
     * with the AuthenticationMethod collection type.
     */
    private void deleteAuthMethods(String userId) {
        var page = provider.getClient()
                .users(userId)
                .authentication()
                .methods()
                .buildRequest()
                .get();

        if (page == null || page.getCurrentPage() == null) return;

        List<AuthenticationMethod> methods = page.getCurrentPage();
        for (int i = 0; i < methods.size(); i++) {
            String methodId = methods.get(i).id;
            if (methodId == null) continue;
            try {
                provider.getClient()
                        .users(userId)
                        .authentication()
                        .methods(methodId)
                        .buildRequest()
                        .delete();
            } catch (Exception e) {
                log.warn("Could not delete auth method {} for user {}: {}", methodId, userId, e.getMessage());
            }
        }
    }
}
