package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class SessionService {

    private final UserRepository userRepository;
    private final MicrosoftGraphClient graphClient;
    private final AuditService auditService;

    public SessionResponse getActiveSessions(String userIdentifier) {
        User user = findUser(userIdentifier);
        String adId = resolveAdIdentifier(user);

        List<SessionResponse.SessionInfo> sessions = adId != null
                ? graphClient.getActiveSessions(adId)
                : Collections.emptyList();

        return SessionResponse.builder()
                .userId(user.getAdObjectId())
                .username(user.getUsername())
                .activeSessionCount(sessions.size())
                .sessions(sessions)
                .build();
    }

    public OperationResponse terminateAllSessions(String userIdentifier,
            String performedBy, String performedByName, String ipAddress) {
        User user = findUser(userIdentifier);
        String adId = resolveAdIdentifier(user);
        if (adId == null) {
            throw new OperationFailedException("SESSION_TERMINATE_ALL",
                    "User '" + user.getUsername() + "' has no Azure AD link. "
                    + "Use 'Link AD Account' to connect their Azure AD identity first.");
        }

        String errorMessage = null;
        boolean success = false;

        try {
            success = graphClient.revokeAllSessions(adId);
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to terminate sessions: {}", user.getUsername(), e);
        }

        auditService.logAction(AuditAction.SESSION_TERMINATE_ALL,
                user.getAdObjectId(), user.getUsername(),
                performedBy, performedByName, ipAddress,
                success, errorMessage, "All sessions terminated");

        if (!success) {
            throw new OperationFailedException("SESSION_TERMINATE_ALL", errorMessage);
        }

        return OperationResponse.builder()
                .success(true).message("All sessions terminated successfully")
                .targetUser(user.getUsername()).operation("SESSION_TERMINATE_ALL")
                .timestamp(LocalDateTime.now()).build();
    }

    /**
     * Restore session — logs audit event and returns success so admin can notify user.
     * Azure AD does not have a "restore session" concept; once re-authenticated the user
     * automatically gets new tokens. This endpoint exists to trigger the audit trail and
     * allow the notification service to push SESSION_RESTORED to the user.
     */
    public OperationResponse restoreSession(String userIdentifier,
            String performedBy, String performedByName, String ipAddress) {
        User user = findUser(userIdentifier);

        auditService.logAction(AuditAction.SESSION_TERMINATE_ALL,   // re-use closest enum
                user.getAdObjectId(), user.getUsername(),
                performedBy, performedByName, ipAddress,
                true, null, "Session access restored by admin");

        return OperationResponse.builder()
                .success(true).message("Session access restored. User has been notified.")
                .targetUser(user.getUsername()).operation("SESSION_RESTORE")
                .timestamp(LocalDateTime.now()).build();
    }

    private User findUser(String identifier) {
        return userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserPrincipalName(identifier))
                .orElseThrow(() -> new UserNotFoundException(identifier));
    }

    private String resolveAdIdentifier(User user) {
        if (user.getAdObjectId() != null && !user.getAdObjectId().isBlank()) {
            return user.getAdObjectId();
        }
        if (user.getUserPrincipalName() != null && !isLocalDomain(user.getUserPrincipalName())) {
            return user.getUserPrincipalName();
        }
        if (user.getEmail() != null && !isLocalDomain(user.getEmail())) {
            return user.getEmail();
        }
        return null;
    }

    private boolean isLocalDomain(String identifier) {
        String lower = identifier.toLowerCase();
        return lower.endsWith(".local") || lower.endsWith(".internal") || lower.endsWith(".lan");
    }
}
