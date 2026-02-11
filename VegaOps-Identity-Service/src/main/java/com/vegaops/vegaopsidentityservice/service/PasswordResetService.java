package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.integration.superops.SuperOpsClient;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionResponse;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class PasswordResetService {
    private final UserRepository userRepository;
    private final MicrosoftGraphClient graphClient;
    private final SuperOpsClient superOpsClient;
    private final AuditService auditService;

    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    private static final SecureRandom RANDOM = new SecureRandom();

    @Transactional
    public OperationResponse resetPassword(ResetPasswordRequest request,
            String performedBy,
            String performedByName,
            String ipAddress) {
        User user = findUser(request.getUserIdentifier());
        String temporaryPassword = null;
        String errorMessage = null;
        boolean success = false;

        try {
            if (request.isGenerateTemporaryPassword()) {
                temporaryPassword = generateTemporaryPassword();
            }

            String activityId = null;
            if (superOpsClient.isEnabled()) {
                log.info("Resetting password via SuperOps for user: {}", user.getUsername());
                ScriptExecutionResponse response = superOpsClient.resetPassword(
                        user.getUsername(),
                        temporaryPassword,
                        request.isForceChangeOnNextLogin());

                success = superOpsClient.isSuccessResponse(response);
                activityId = response.getActivityId();
                if (!success) {
                    errorMessage = response.getError() != null ? response.getError()
                            : "SuperOps API failed to reset password";
                }
            } else {
                log.info("Resetting password via MS Graph for user: {}", user.getAdObjectId());
                success = graphClient.resetPassword(
                        user.getAdObjectId(),
                        temporaryPassword,
                        request.isForceChangeOnNextLogin());

                if (!success) {
                    errorMessage = "Microsoft Graph API failed to reset password";
                }
            }

            if (success) {
                user.setLastPasswordReset(LocalDateTime.now());
                userRepository.save(user);
            }

            // Audit log inside try to have access to activityId
            auditService.logAction(
                    AuditAction.PASSWORD_RESET,
                    user.getAdObjectId(),
                    user.getUsername(),
                    performedBy,
                    performedByName,
                    ipAddress,
                    success,
                    errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber(),
                    activityId);
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to reset password: {}", user.getUsername(), e);

            auditService.logAction(
                    AuditAction.PASSWORD_RESET,
                    user.getAdObjectId(),
                    user.getUsername(),
                    performedBy,
                    performedByName,
                    ipAddress,
                    false,
                    errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber());
        }

        if (!success) {
            throw new OperationFailedException("PASSWORD_RESET", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("Password reset successfully")
                .targetUser(user.getUsername())
                .operation("PASSWORD_RESET")
                .temporaryPassword(temporaryPassword)
                .timestamp(LocalDateTime.now())
                .build();
    }

    private String generateTemporaryPassword() {
        StringBuilder password = new StringBuilder(12);
        for (int i = 0; i < 12; i++) {
            password.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        }
        return password.toString();
    }

    private User findUser(String identifier) {
        return userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserPrincipalName(identifier))
                .orElseThrow(() -> new UserNotFoundException(identifier));
    }
}
