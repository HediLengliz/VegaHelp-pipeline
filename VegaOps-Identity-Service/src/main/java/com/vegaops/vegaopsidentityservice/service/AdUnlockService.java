package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdUnlockService {

    private final UserRepository userRepository;
    private final MicrosoftGraphClient graphClient;
    private final AuditService auditService;
    private final IdentityEventPublisher eventPublisher;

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

    public UserStatusResult getLiveUserStatus(String userIdentifier) {
        User user;
        try {
            user = findUser(userIdentifier);
        } catch (UserNotFoundException e) {
            // User not in local Identity Service DB — they may have registered via VegaOps
            // directly (not provisioned through Identity Service). If the identifier looks like
            // a real Azure AD UPN/email (not a .local domain), try querying Azure AD directly.
            if (!isLocalDomain(userIdentifier)) {
                log.info("User '{}' not in local Identity DB; querying Azure AD directly", userIdentifier);
                UserStatusResult direct = graphClient.getUserStatus(userIdentifier);
                if (direct != null && direct.isFound()) {
                    log.info("Found '{}' directly in Azure AD (objectId={})", userIdentifier, direct.getObjectGuid());
                    return direct;
                }
            }
            throw e;
        }
        log.info("Fetching live Azure AD status for: {}", user.getUsername());

        String identifier = resolveAdIdentifier(user);
        if (identifier == null) {
            log.warn("User '{}' has no Azure AD link — cannot fetch live status", user.getUsername());
            return UserStatusResult.notFound(user.getUsername());
        }

        UserStatusResult result = graphClient.getUserStatus(identifier);

        if (result != null && result.isFound()) {
            user.setStatus(result.isLocked() ? UserStatus.LOCKED
                    : result.isEnabled() ? UserStatus.ACTIVE : UserStatus.DISABLED);
            if (result.getDisplayName() != null) user.setDisplayName(result.getDisplayName());
            if (result.getEmail() != null) user.setEmail(result.getEmail());
            if (result.getDepartment() != null) user.setDepartment(result.getDepartment());
            if (result.getTitle() != null) user.setJobTitle(result.getTitle());
            // Auto-link: persist the Azure AD Object ID so the user is considered linked
            if (result.getObjectGuid() != null && (user.getAdObjectId() == null || user.getAdObjectId().isBlank())) {
                user.setAdObjectId(result.getObjectGuid());
                log.info("Auto-linked Azure AD objectId for user: {}", user.getUsername());
            }
            userRepository.save(user);
            log.info("Azure AD status retrieved for: {}", user.getUsername());
            return result;
        }

        // Not found in Azure AD — return local DB data so the dialog shows meaningful info
        log.warn("Azure AD user not found for: {}", identifier);
        return UserStatusResult.builder()
                .found(false)
                .username(user.getUsername())
                .displayName(user.getDisplayName() != null ? user.getDisplayName() : user.getUsername())
                .email(user.getEmail())
                .department(user.getDepartment())
                .enabled(user.getStatus() == UserStatus.ACTIVE)
                .locked(user.getStatus() == UserStatus.LOCKED)
                .passwordExpired(user.getStatus() == UserStatus.PASSWORD_EXPIRED)
                .error("User not found in Azure AD")
                .errorMessage("User not found in Azure AD — showing local VegaOps data")
                .build();
    }

    @Transactional
    public OperationResponse unlockAccount(UnlockAccountRequest request,
            String performedBy, String performedByName, String ipAddress) {
        User user = findUser(request.getUserIdentifier());
        requiresAzureAdLink(user, "AD_UNLOCK");
        String errorMessage = null;
        boolean success = false;

        try {
            String adId = resolveAdIdentifier(user);
            log.info("Unlocking account via Azure AD for: {}", adId);

            success = graphClient.unlockAccount(adId);
            if (!success) errorMessage = "Azure AD failed to unlock account";

            if (success) {
                user.setStatus(UserStatus.ACTIVE);
                user.setLockoutTime(null);
                userRepository.save(user);
                eventPublisher.publishAccountUnlocked(
                        user.getId().toString(), user.getUsername(), performedBy);
            }

            auditService.logAction(AuditAction.AD_UNLOCK, user.getAdObjectId(), user.getUsername(),
                    performedBy, performedByName, ipAddress, success, errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber());

        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to unlock account: {}", user.getUsername(), e);
            auditService.logAction(AuditAction.AD_UNLOCK, user.getAdObjectId(), user.getUsername(),
                    performedBy, performedByName, ipAddress, false, errorMessage,
                    "Reason: " + request.getReason() + ", Ticket: " + request.getTicketNumber());
        }

        if (!success) throw new OperationFailedException("AD_UNLOCK", errorMessage);

        // Verify the unlock actually took effect in Azure AD
        String adId = resolveAdIdentifier(user);
        boolean stillLocked = graphClient.isAccountLocked(adId);
        boolean verified = !stillLocked; // expected: account should NOT be locked after unlock
        String azureAdStatus = stillLocked ? "DISABLED" : "ENABLED";
        if (!verified) {
            log.warn("Post-unlock verification failed for {}: Azure AD still reports account as disabled", user.getUsername());
        } else {
            log.info("Post-unlock verification confirmed: {} is ENABLED in Azure AD", user.getUsername());
        }

        return OperationResponse.builder()
                .success(true).message("Account unlocked successfully")
                .targetUser(user.getUsername()).operation("AD_UNLOCK")
                .timestamp(LocalDateTime.now())
                .verifiedInAzureAd(verified)
                .azureAdStatus(azureAdStatus)
                .build();
    }

    @Transactional
    public OperationResponse lockAccount(String userIdentifier,
            String performedBy, String performedByName, String ipAddress) {
        User user = findUser(userIdentifier);
        requiresAzureAdLink(user, "AD_LOCK");
        String errorMessage = null;
        boolean success = false;

        try {
            String adId = resolveAdIdentifier(user);
            log.info("Locking account via Azure AD for: {}", adId);

            success = graphClient.lockAccount(adId);
            if (!success) errorMessage = "Azure AD failed to lock account";

            if (success) {
                user.setStatus(UserStatus.LOCKED);
                user.setLockoutTime(LocalDateTime.now());
                userRepository.save(user);
                eventPublisher.publishAccountLocked(
                        user.getId().toString(), user.getUsername(), performedBy);
            }

            auditService.logAction(AuditAction.AD_LOCK, user.getAdObjectId(), user.getUsername(),
                    performedBy, performedByName, ipAddress, success, errorMessage,
                    "Triggered via Management API");

        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to lock account: {}", user.getUsername(), e);
            auditService.logAction(AuditAction.AD_LOCK, user.getAdObjectId(), user.getUsername(),
                    performedBy, performedByName, ipAddress, false, errorMessage,
                    "Triggered via Management API");
        }

        if (!success) throw new OperationFailedException("AD_LOCK", errorMessage);

        // Verify the lock actually took effect in Azure AD
        String adId = resolveAdIdentifier(user);
        boolean isLocked = graphClient.isAccountLocked(adId);
        boolean verified = isLocked; // expected: account SHOULD be locked after lock
        String azureAdStatus = isLocked ? "DISABLED" : "ENABLED";
        if (!verified) {
            log.warn("Post-lock verification failed for {}: Azure AD still reports account as enabled", user.getUsername());
        } else {
            log.info("Post-lock verification confirmed: {} is DISABLED in Azure AD", user.getUsername());
        }

        return OperationResponse.builder()
                .success(true).message("Account locked successfully")
                .targetUser(user.getUsername()).operation("AD_LOCK")
                .timestamp(LocalDateTime.now())
                .verifiedInAzureAd(verified)
                .azureAdStatus(azureAdStatus)
                .build();
    }

    @Transactional
    public OperationResponse syncAdInfoByUserId(String userId,
            String performedBy, String performedByName) {
        User user = findUserById(userId);
        requiresAzureAdLink(user, "AD_SYNC");
        String identifier = resolveAdIdentifier(user);
        log.info("Syncing Azure AD info for: {} ({})", identifier, userId);

        try {
            UserStatusResult adStatus = graphClient.getUserStatus(identifier);

            if (adStatus != null && adStatus.isFound()) {
                if (adStatus.getDisplayName() != null) user.setDisplayName(adStatus.getDisplayName());
                if (adStatus.getEmail() != null) user.setEmail(adStatus.getEmail());
                if (adStatus.getDepartment() != null) user.setDepartment(adStatus.getDepartment());
                if (adStatus.getTitle() != null) user.setJobTitle(adStatus.getTitle());
                user.setStatus(adStatus.isLocked() ? UserStatus.LOCKED
                        : adStatus.isEnabled() ? UserStatus.ACTIVE : UserStatus.DISABLED);
                userRepository.save(user);
                log.info("Azure AD info synced for: {}", identifier);

                auditService.logAction(AuditAction.AD_SYNC, user.getAdObjectId(), user.getUsername(),
                        performedBy, performedByName, "0.0.0.0", true, null,
                        "Synced from Azure AD for user: " + userId);
                eventPublisher.publishAdSync(user.getId().toString(), user.getUsername(), performedBy);

                return OperationResponse.builder()
                        .success(true).message("AD info synced from Azure AD")
                        .targetUser(user.getUsername()).operation("AD_SYNC")
                        .timestamp(LocalDateTime.now()).build();
            } else {
                throw new OperationFailedException("AD_SYNC", "User not found in Azure AD: " + identifier);
            }
        } catch (OperationFailedException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to sync AD info for: {}", userId, e);
            throw new OperationFailedException("AD_SYNC", e.getMessage());
        }
    }

    public Object getAdStatusByUserId(String userId) {
        User user = findUserById(userId);
        return getLiveUserStatus(user.getUsername());
    }

    /**
     * Standalone Azure AD lock-status verification.
     * Reads accountEnabled directly from Azure AD (not from local DB) and returns a
     * human-readable status plus the raw boolean so the caller can take further action.
     */
    public java.util.Map<String, Object> verifyLockStatus(String userIdentifier) {
        User user = findUser(userIdentifier);
        String adId = resolveAdIdentifier(user);

        if (adId == null) {
            return java.util.Map.of(
                    "username", user.getUsername(),
                    "linkedToAzureAd", false,
                    "azureAdStatus", "NOT_LINKED",
                    "isLocked", false,
                    "message", "User has no Azure AD link — use 'Link AD Account' first"
            );
        }

        boolean locked = graphClient.isAccountLocked(adId);
        String status = locked ? "DISABLED" : "ENABLED";
        log.info("Verify lock status for {} (adId={}): accountEnabled={}", user.getUsername(), adId, !locked);

        return java.util.Map.of(
                "username", user.getUsername(),
                "adObjectId", adId,
                "linkedToAzureAd", true,
                "azureAdStatus", status,
                "isLocked", locked,
                "message", locked
                        ? "Account is LOCKED (disabled) in Azure AD"
                        : "Account is UNLOCKED (enabled) in Azure AD"
        );
    }

    @Transactional
    public OperationResponse linkAdAccount(String userId, String upn,
            String performedBy, String performedByName) {
        UUID uid = UUID.fromString(userId);

        // Bootstrap a minimal identity record if this SSO user was never provisioned
        // through the identity service. Use saveAndFlush so the INSERT is immediately
        // visible to the subsequent findById re-fetch (avoids Hibernate flush ordering
        // issues with the double-save pattern).
        if (!userRepository.existsById(uid)) {
            boolean emailTaken = userRepository.findByEmail(upn).isPresent();
            if (!emailTaken) {
                User bootstrapped = User.builder()
                        .id(uid)
                        .username(upn)
                        .email(upn)
                        .userPrincipalName(upn)
                        .status(UserStatus.ACTIVE)
                        .build();
                log.info("Bootstrapping identity record for SSO user {} ({})", upn, userId);
                userRepository.saveAndFlush(bootstrapped);
            }
        }

        try {
            UserStatusResult adStatus = graphClient.getUserStatus(upn);
            if (adStatus == null || !adStatus.isFound()) {
                throw new OperationFailedException("AD_LINK", "Azure AD user not found: " + upn);
            }

            // Re-fetch a fresh entity — the Azure AD call takes time and the sync
            // scheduler may have modified or replaced the row in the interim.
            User user = userRepository.findById(uid)
                    .or(() -> userRepository.findByEmail(upn))
                    .orElseThrow(() -> new OperationFailedException("AD_LINK",
                            "Identity record disappeared during operation — please retry"));

            user.setUserPrincipalName(upn);
            if (adStatus.getDisplayName() != null) user.setDisplayName(adStatus.getDisplayName());
            if (adStatus.getDepartment() != null) user.setDepartment(adStatus.getDepartment());
            if (adStatus.getTitle() != null) user.setJobTitle(adStatus.getTitle());
            if (adStatus.getObjectGuid() != null) user.setAdObjectId(adStatus.getObjectGuid());
            userRepository.save(user);

            auditService.logAction(AuditAction.AD_LINK, user.getAdObjectId(), upn,
                    performedBy, performedByName, "0.0.0.0", true, null,
                    "Linked to Azure AD UPN: " + upn);
            eventPublisher.publishAdLink(user.getId().toString(), user.getUsername(), upn, performedBy);

            return OperationResponse.builder()
                    .success(true).message("Azure AD account linked successfully")
                    .targetUser(upn).operation("AD_LINK")
                    .timestamp(LocalDateTime.now()).build();

        } catch (OperationFailedException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to link AD account: {}", upn, e);
            throw new OperationFailedException("AD_LINK", e.getMessage());
        }
    }

    @Transactional
    public OperationResponse unlinkAdAccount(String userId,
            String performedBy, String performedByName) {
        User user = findUserById(userId);
        String upn = user.getUserPrincipalName();

        user.setUserPrincipalName(null);
        user.setAdObjectId(null);
        userRepository.save(user);

        auditService.logAction(AuditAction.AD_UNLINK, user.getAdObjectId(), upn,
                performedBy, performedByName, "0.0.0.0", true, null,
                "Unlinked from Azure AD, web user: " + userId);
        eventPublisher.publishAdUnlink(user.getId().toString(), user.getUsername(), performedBy);

        return OperationResponse.builder()
                .success(true).message("Azure AD account unlinked successfully")
                .targetUser(upn).operation("AD_UNLINK")
                .timestamp(LocalDateTime.now()).build();
    }

    /**
     * Returns the best Azure AD identifier for MS Graph calls, in priority order:
     *   1. adObjectId (UUID) — always works, immune to UPN renames
     *   2. userPrincipalName — if set and not a local-domain account
     *   3. email — if not a local-domain address
     * Returns null when the user has no valid Azure AD link.
     */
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

    private void requiresAzureAdLink(User user, String operation) {
        if (resolveAdIdentifier(user) == null) {
            throw new OperationFailedException(operation,
                    "User '" + user.getUsername() + "' has no Azure AD link. "
                    + "Use 'Link AD Account' to connect their Azure AD identity first.");
        }
    }

    private boolean isLocalDomain(String identifier) {
        if (identifier == null) return true;
        String lower = identifier.toLowerCase();
        return lower.endsWith(".local") || lower.endsWith(".internal") || lower.endsWith(".lan");
    }

    private User findUser(String identifier) {
        try {
            UUID uuid = UUID.fromString(identifier);
            Optional<User> byId = userRepository.findById(uuid);
            if (byId.isPresent()) return byId.get();
        } catch (IllegalArgumentException ignored) {
        }
        return userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserPrincipalName(identifier))
                .orElseThrow(() -> new UserNotFoundException(identifier));
    }

    private User findUserById(String userId) {
        return userRepository.findById(UUID.fromString(userId))
                .orElseThrow(() -> new UserNotFoundException(userId));
    }
}
