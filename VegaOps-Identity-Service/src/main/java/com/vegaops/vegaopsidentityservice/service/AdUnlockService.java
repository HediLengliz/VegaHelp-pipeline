package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.superops.SuperOpsClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdUnlockService {
    private final UserRepository userRepository;
    private final SuperOpsClient superOpsClient;
    private final AuditService auditService;

    public UserStatusResponse getUserStatus(String userIdentifier) {
        User user = findUser(userIdentifier);

        return UserStatusResponse.builder()
                .userId(user.getAdObjectId())
                .username(user.getUsername())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .department(user.getDepartment())
                .status(user.getStatus())
                .mfaEnabled(user.getMfaEnabled())
                .lastPasswordReset(user.getLastPasswordReset())
                .lastLogin(user.getLastLogin())
                .lockoutTime(user.getLockoutTime())
                .isLocked(user.getStatus() == UserStatus.LOCKED)
                .isDisabled(user.getStatus() == UserStatus.DISABLED)
                .passwordExpired(user.getStatus() == UserStatus.PASSWORD_EXPIRED)
                .build();
    }

    @Transactional
    public OperationResponse unlockAccount(UnlockAccountRequest request,
                                           String performedBy,
                                           String performedByName,
                                           String ipAddress) {
        User user = findUser(request.getUserIdentifier());
        String errorMessage = null;
        boolean success = false;

        try {
            // Call SuperOps to unlock via AD
            success = superOpsClient.unlockAccount(user.getUsername());

            if (success) {
                // Update local cache
                user.setStatus(UserStatus.ACTIVE);
                user.setLockoutTime(null);
                userRepository.save(user);
            } else {
                errorMessage = "SuperOps failed to unlock account";
            }
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to unlock account: {}", user.getUsername(), e);
        }

        // Audit log
        auditService.logAction(
                AuditAction.AD_UNLOCK,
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
            throw new OperationFailedException("AD_UNLOCK", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("Account unlocked successfully")
                .targetUser(user.getUsername())
                .operation("AD_UNLOCK")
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
