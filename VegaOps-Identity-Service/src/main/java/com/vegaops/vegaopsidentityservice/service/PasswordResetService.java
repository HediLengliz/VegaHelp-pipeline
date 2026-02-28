package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PasswordResetService {

    private final UserRepository userRepository;
    private final MicrosoftGraphClient graphClient;
    private final AuditService auditService;
    private final IdentityEventPublisher eventPublisher;

    private static final String CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
    private static final SecureRandom RANDOM = new SecureRandom();

    @Transactional
    public OperationResponse resetPassword(ResetPasswordRequest request,
            String performedBy, String performedByName, String ipAddress) {
        User user = findUser(request.getUserIdentifier());
        String temporaryPassword = null;
        String errorMessage = null;
        boolean success = false;

        String adIdentifier = resolveAdIdentifier(user);
        if (adIdentifier == null) {
            throw new OperationFailedException("PASSWORD_RESET",
                    "User '" + user.getUsername() + "' has no Azure AD link. "
                    + "Use 'Link AD Account' to connect their Azure AD identity first.");
        }

        try {
            if (request.isGenerateTemporaryPassword()) {
                temporaryPassword = generateTemporaryPassword();
            }

            log.info("Resetting password via Azure AD (MS Graph) for: {}", adIdentifier);
            success = graphClient.resetPassword(adIdentifier, temporaryPassword,
                    request.isForceChangeOnNextLogin());

            if (!success) errorMessage = "Azure AD failed to reset password";

            if (success) {
                user.setLastPasswordReset(LocalDateTime.now());
                userRepository.save(user);
                eventPublisher.publishPasswordReset(
                        user.getId().toString(), user.getUsername(), performedBy);
            }

            auditService.logAction(AuditAction.PASSWORD_RESET, user.getAdObjectId(),
                    user.getUsername(), performedBy, performedByName, ipAddress, success, errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber());

        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to reset password: {}", user.getUsername(), e);
            auditService.logAction(AuditAction.PASSWORD_RESET, user.getAdObjectId(),
                    user.getUsername(), performedBy, performedByName, ipAddress, false, errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber());
        }

        if (!success) throw new OperationFailedException("PASSWORD_RESET", errorMessage);

        return OperationResponse.builder()
                .success(true).message("Password reset successfully via Azure AD")
                .targetUser(user.getUsername()).operation("PASSWORD_RESET")
                .temporaryPassword(temporaryPassword)
                .timestamp(LocalDateTime.now()).build();
    }

    private String generateTemporaryPassword() {
        StringBuilder password = new StringBuilder(14);
        for (int i = 0; i < 14; i++) {
            password.append(CHARS.charAt(RANDOM.nextInt(CHARS.length())));
        }
        return password.toString();
    }

    private User findUser(String identifier) {
        // Try UUID lookup first — the frontend often sends the VegaOps user UUID
        try {
            UUID id = UUID.fromString(identifier);
            Optional<User> byId = userRepository.findById(id);
            if (byId.isPresent()) return byId.get();
        } catch (IllegalArgumentException ignored) {
            // Not a UUID — fall through to name/email lookups
        }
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
