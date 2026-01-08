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

        List<SessionResponse.SessionInfo> sessions = graphClient.getActiveSessions(user.getAdObjectId());

        return SessionResponse.builder()
                .userId(user.getAdObjectId())
                .username(user.getUsername())
                .activeSessionCount(sessions.size())
                .sessions(sessions)
                .build();
    }

    public OperationResponse terminateAllSessions(String userIdentifier,
                                                  String performedBy,
                                                  String performedByName,
                                                  String ipAddress) {
        User user = findUser(userIdentifier);
        String errorMessage = null;
        boolean success = false;

        try {
            success = graphClient.revokeAllSessions(user.getAdObjectId());
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to terminate sessions: {}", user.getUsername(), e);
        }

        // Audit log
        auditService.logAction(
                AuditAction.SESSION_TERMINATE_ALL,
                user.getAdObjectId(),
                user.getUsername(),
                performedBy,
                performedByName,
                ipAddress,
                success,
                errorMessage,
                "All sessions terminated"
        );

        if (!success) {
            throw new OperationFailedException("SESSION_TERMINATE_ALL", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("All sessions terminated successfully")
                .targetUser(user.getUsername())
                .operation("SESSION_TERMINATE_ALL")
                .timestamp(LocalDateTime.now())
                .build();
    }

    private User findUser(String identifier) {
        return userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserPrincipalName(identifier))
                .orElseThrow(() -> new UserNotFoundException(identifier));
    }
}
