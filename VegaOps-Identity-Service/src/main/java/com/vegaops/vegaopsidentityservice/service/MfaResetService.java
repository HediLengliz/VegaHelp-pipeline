package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class MfaResetService {
    private final UserRepository userRepository;
    private final MicrosoftGraphClient graphClient;
    private final AuditService auditService;

    public OperationResponse resetMfa(ResetMfaRequest request,
                                      String performedBy,
                                      String performedByName,
                                      String ipAddress) {
        User user = findUser(request.getUserIdentifier());
        String errorMessage = null;
        boolean success = false;

        try {
            success = graphClient.resetMfa(user.getAdObjectId());

            if (success) {
                user.setMfaEnabled(false);
                userRepository.save(user);
            } else {
                errorMessage = "Microsoft Graph API failed to reset MFA";
            }
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to reset MFA: {}", user.getUsername(), e);
        }

        // Audit log
        auditService.logAction(
                AuditAction.MFA_RESET,
                user.getAdObjectId(),
                user.getUsername(),
                performedBy,
                performedByName,
                ipAddress,
                success,
                errorMessage,
                "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber()
        );

        if (!success) {
            throw new OperationFailedException("MFA_RESET", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("MFA reset successfully. User must re-enroll.")
                .targetUser(user.getUsername())
                .operation("MFA_RESET")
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
