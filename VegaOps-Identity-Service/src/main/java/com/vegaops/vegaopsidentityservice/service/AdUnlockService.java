package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.ldap.LdapClient;
import com.vegaops.vegaopsidentityservice.integration.ldap.UserStatusResult;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.integration.superops.PowerShellExecutor;
import com.vegaops.vegaopsidentityservice.integration.superops.SuperOpsClient;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionResponse;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdUnlockService {
    private final UserRepository userRepository;
    private final SuperOpsClient superOpsClient;
    private final LdapClient ldapClient;
    private final MicrosoftGraphClient graphClient;
    private final AuditService auditService;
    private final PowerShellExecutor powerShellExecutor;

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

    public Object getLiveUserStatus(String userIdentifier) {
        User user = findUser(userIdentifier);
        log.info("Fetching live AD status for user: {}", user.getUsername());

        // 1. Try LDAP first (direct, fast, returns full on-prem user details)
        if (ldapClient.isEnabled()) {
            log.info("Trying direct LDAP query for user: {}", user.getUsername());
            UserStatusResult liveStatus = ldapClient.getUserStatus(user.getUsername());

            if (liveStatus != null && liveStatus.isFound()) {
                user.setStatus(liveStatus.isLocked() ? UserStatus.LOCKED :
                        liveStatus.isEnabled() ? UserStatus.ACTIVE : UserStatus.DISABLED);
                userRepository.save(user);
                return liveStatus;
            }
            log.warn("LDAP query failed or user not found, trying Microsoft Graph");
        }

        // 2. Try Microsoft Graph (cloud, returns Azure AD data including on-prem synced attributes)
        UserStatusResult graphStatus = graphClient.getUserStatus(user.getUsername());
        if (graphStatus != null && graphStatus.isFound()) {
            log.info("Got user status from Microsoft Graph for: {}", user.getUsername());
            user.setStatus(graphStatus.isLocked() ? UserStatus.LOCKED :
                    graphStatus.isEnabled() ? UserStatus.ACTIVE : UserStatus.DISABLED);
            if (graphStatus.getDisplayName() != null) {
                user.setDisplayName(graphStatus.getDisplayName());
            }
            if (graphStatus.getEmail() != null) {
                user.setEmail(graphStatus.getEmail());
            }
            if (graphStatus.getDepartment() != null) {
                user.setDepartment(graphStatus.getDepartment());
            }
            if (graphStatus.getTitle() != null) {
                user.setJobTitle(graphStatus.getTitle());
            }
            userRepository.save(user);
            return graphStatus;
        }
        log.warn("Microsoft Graph query failed or user not found, falling back to SuperOps");

        // 3. Fallback: use SuperOps (slower, script-based, limited output)
        var liveStatus = superOpsClient.getUserStatus(user.getUsername());

        if (liveStatus != null && liveStatus.isFound()) {
            user.setStatus(liveStatus.isLocked() ? UserStatus.LOCKED : UserStatus.ACTIVE);
            userRepository.save(user);
        }

        return liveStatus;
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
            ScriptExecutionResponse response = superOpsClient.unlockAccount(user.getUsername());
            success = superOpsClient.isSuccessResponse(response);
            String activityId = response.getActivityId();

            if (success) {
                // Update local cache
                user.setStatus(UserStatus.ACTIVE);
                user.setLockoutTime(null);
                userRepository.save(user);
            } else {
                errorMessage = response.getError() != null ? response.getError() : "SuperOps failed to unlock account";
            }

            // Audit log inside try to have access to activityId
            auditService.logAction(
                    AuditAction.AD_UNLOCK,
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
            log.error("Failed to unlock account: {}", user.getUsername(), e);

            auditService.logAction(
                    AuditAction.AD_UNLOCK,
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

    @Transactional
    public OperationResponse lockAccount(String userIdentifier,
            String performedBy,
            String performedByName,
            String ipAddress) {
        User user = findUser(userIdentifier);
        String errorMessage = null;
        boolean success = false;

        try {
            // Call SuperOps to lock via AD
            ScriptExecutionResponse response = superOpsClient.lockAccount(user.getUsername());
            success = superOpsClient.isSuccessResponse(response);
            String activityId = response.getActivityId();

            if (success) {
                // Update local cache
                user.setStatus(UserStatus.LOCKED);
                user.setLockoutTime(LocalDateTime.now());
                userRepository.save(user);
            } else {
                errorMessage = response.getError() != null ? response.getError() : "SuperOps failed to lock account";
            }

            // Audit log
            auditService.logAction(
                    AuditAction.AD_LOCK,
                    user.getAdObjectId(),
                    user.getUsername(),
                    performedBy,
                    performedByName,
                    ipAddress,
                    success,
                    errorMessage,
                    "Triggered via Management API",
                    activityId);
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to lock account: {}", user.getUsername(), e);

            auditService.logAction(
                    AuditAction.AD_LOCK,
                    user.getAdObjectId(),
                    user.getUsername(),
                    performedBy,
                    performedByName,
                    ipAddress,
                    false,
                    errorMessage,
                    "Triggered via Management API");
        }

        if (!success) {
            throw new OperationFailedException("AD_LOCK", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("Account locked successfully")
                .targetUser(user.getUsername())
                .operation("AD_LOCK")
                .timestamp(LocalDateTime.now())
                .build();
    }

    @Transactional
    public OperationResponse createAdUser(CreateAdUserRequest request,
            String performedBy,
            String performedByName,
            String ipAddress) {
        log.info("Request to create AD user: {}", request.getUsername());

        String errorMessage = null;
        boolean success = false;

        try {
            // Call SuperOps to create user in AD
            ScriptExecutionResponse response = superOpsClient.createAdUser(
                    request.getUsername(),
                    request.getEmail(),
                    request.getDisplayName());

            success = superOpsClient.isSuccessResponse(response);
            String activityId = response.getActivityId();

            if (success) {
                log.info("AD user created successfully in SuperOps: {}", request.getUsername());
            } else {
                errorMessage = response.getError() != null ? response.getError() : "SuperOps failed to create AD user";
            }

            // Audit log
            auditService.logAction(
                    AuditAction.valueOf("AD_USER_CREATE"), // We might need to add this to AuditAction enum
                    null,
                    request.getUsername(),
                    performedBy,
                    performedByName,
                    ipAddress,
                    success,
                    errorMessage,
                    "Automated AD Sync during registration",
                    activityId);
        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to create AD user: {}", request.getUsername(), e);

            // Note: AuditAction enum might need to be updated. If it fails, we fall back or
            // use a string if possible.
            try {
                auditService.logAction(
                        AuditAction.valueOf("AD_USER_CREATE"),
                        null,
                        request.getUsername(),
                        performedBy,
                        performedByName,
                        ipAddress,
                        false,
                        errorMessage,
                        "Automated AD Sync during registration");
            } catch (Exception auditEx) {
                log.error("Failed to log audit for AD user creation", auditEx);
            }
        }

        if (!success) {
            throw new OperationFailedException("AD_USER_CREATE", errorMessage);
        }

        return OperationResponse.builder()
                .success(true)
                .message("AD User created successfully")
                .targetUser(request.getUsername())
                .operation("AD_USER_CREATE")
                .timestamp(LocalDateTime.now())
                .build();
    }

    public Object testSuperOpsConnection(String username) {
        log.info("Testing SuperOps connection for user: {}", username);
        return superOpsClient.getUserStatus(username);
    }

    private User findUser(String identifier) {
        // First try UUID lookup (for frontend userId)
        try {
            java.util.UUID uuid = java.util.UUID.fromString(identifier);
            Optional<User> byId = userRepository.findById(uuid);
            if (byId.isPresent()) {
                return byId.get();
            }
        } catch (IllegalArgumentException e) {
            // Not a UUID, continue with other lookups
        }
        
        // Try username, email, or UPN lookup
        return userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserPrincipalName(identifier))
                .orElseThrow(() -> new UserNotFoundException(identifier));
    }

    private User findUserById(String userId) {
        return userRepository.findById(java.util.UUID.fromString(userId))
                .orElseThrow(() -> new UserNotFoundException(userId));
    }

    @Transactional
    public OperationResponse linkAdAccount(String userId, String adUsername, 
            String performedBy, String performedByName) {
        User user = findUserById(userId);
        
        try {
            // Verify the AD user exists
            UserStatusResult adStatus = ldapClient.getUserStatus(adUsername);
            if (adStatus == null || !adStatus.isFound()) {
                throw new OperationFailedException("AD_LINK", "AD user not found: " + adUsername);
            }
            
            // Execute PowerShell script to link AD account
            Map<String, String> scriptParams = new HashMap<>();
            scriptParams.put("Username", adUsername);
            scriptParams.put("UserId", userId);
            scriptParams.put("Domain", "vegaops.local");
            
            var scriptResult = powerShellExecutor.executeScript("1-Link-ADUser.ps1", scriptParams);
            
            if (!scriptResult.isSuccess()) {
                log.warn("PowerShell script failed for user {}: {}", adUsername, scriptResult.getErrorMessage());
                // Continue even if script fails, as LDAP link is still useful
            }
            
            user.setUsername(adUsername);
            user.setUserPrincipalName(adUsername + "@vegaops.local");
            user.setDisplayName(adStatus.getDisplayName());
            user.setDepartment(adStatus.getDepartment());
            user.setJobTitle(adStatus.getTitle());
            userRepository.save(user);
            
            auditService.logAction(
                    AuditAction.AD_LINK,
                    user.getAdObjectId(),
                    adUsername,
                    performedBy,
                    performedByName,
                    "0.0.0.0",
                    true,
                    null,
                    String.format("Linked to web user: %s. Script execution: %s", userId, 
                        scriptResult.isSuccess() ? "SUCCESS" : "FAILED - " + scriptResult.getErrorMessage()));
            
            return OperationResponse.builder()
                    .success(true)
                    .message("AD account linked successfully" + (scriptResult.isSuccess() ? "" : " (with script warnings)"))
                    .targetUser(adUsername)
                    .operation("AD_LINK")
                    .timestamp(LocalDateTime.now())
                    .build();
                    
        } catch (Exception e) {
            log.error("Failed to link AD account: {}", adUsername, e);
            throw new OperationFailedException("AD_LINK", e.getMessage());
        }
    }

    @Transactional
    public OperationResponse unlinkAdAccount(String userId,
            String performedBy, String performedByName) {
        User user = findUserById(userId);
        String adUsername = user.getUsername();
        
        try {
            // Execute PowerShell script to unlink AD account if available
            if (adUsername != null && !adUsername.isEmpty()) {
                Map<String, String> scriptParams = new HashMap<>();
                scriptParams.put("Username", adUsername);
                scriptParams.put("UserId", userId);
                scriptParams.put("Domain", "vegaops.local");
                
                var scriptResult = powerShellExecutor.executeScript("2-Unlink-ADUser.ps1", scriptParams);
                
                if (!scriptResult.isSuccess()) {
                    log.warn("PowerShell unlink script failed for user {}: {}", adUsername, scriptResult.getErrorMessage());
                    // Continue even if script fails
                }
            }
            
            user.setUserPrincipalName(null);
            userRepository.save(user);
            
            auditService.logAction(
                    AuditAction.AD_UNLINK,
                    user.getAdObjectId(),
                    adUsername,
                    performedBy,
                    performedByName,
                    "0.0.0.0",
                    true,
                    null,
                    "Unlinked from web user: " + userId);
            
            return OperationResponse.builder()
                    .success(true)
                    .message("AD account unlinked successfully")
                    .targetUser(adUsername)
                    .operation("AD_UNLINK")
                    .timestamp(LocalDateTime.now())
                    .build();
                    
        } catch (Exception e) {
            log.error("Failed to unlink AD account for user: {}", userId, e);
            throw new OperationFailedException("AD_UNLINK", e.getMessage());
        }
    }

    public Object getAdStatusByUserId(String userId) {
        User user = findUserById(userId);
        return getLiveUserStatus(user.getUsername());
    }

    @Transactional
    public OperationResponse syncAdInfoByUserId(String userId,
            String performedBy, String performedByName) {
        User user = findUserById(userId);
        String username = user.getUsername();
        log.info("Syncing AD info for user: {} ({})", username, userId);

        try {
            UserStatusResult adStatus = null;
            String source = null;

            // 1. Try LDAP first (direct, fast)
            if (ldapClient.isEnabled()) {
                log.info("Trying LDAP sync for user: {}", username);
                adStatus = ldapClient.getUserStatus(username);
                if (adStatus != null && adStatus.isFound()) {
                    source = "LDAP";
                } else {
                    log.warn("LDAP sync failed or user not found, trying Microsoft Graph");
                    adStatus = null;
                }
            }

            // 2. Try Microsoft Graph (cloud, Azure AD synced attributes)
            if (adStatus == null) {
                log.info("Trying Microsoft Graph sync for user: {}", username);
                UserStatusResult graphStatus = graphClient.getUserStatus(username);
                if (graphStatus != null && graphStatus.isFound()) {
                    adStatus = graphStatus;
                    source = "Microsoft Graph";
                } else {
                    log.warn("Microsoft Graph sync failed, falling back to SuperOps");
                }
            }

            // 3. Fallback: SuperOps (slower, script-based)
            if (adStatus == null) {
                log.info("Trying SuperOps sync for user: {}", username);
                adStatus = superOpsClient.getUserStatus(username);
                if (adStatus != null && adStatus.isFound()) {
                    source = "SuperOps";
                }
            }

            if (adStatus != null && adStatus.isFound()) {
                if (adStatus.getDisplayName() != null) {
                    user.setDisplayName(adStatus.getDisplayName());
                }
                if (adStatus.getEmail() != null) {
                    user.setEmail(adStatus.getEmail());
                }
                if (adStatus.getDepartment() != null) {
                    user.setDepartment(adStatus.getDepartment());
                }
                if (adStatus.getTitle() != null) {
                    user.setJobTitle(adStatus.getTitle());
                }
                user.setStatus(adStatus.isLocked() ? UserStatus.LOCKED :
                        adStatus.isEnabled() ? UserStatus.ACTIVE : UserStatus.DISABLED);

                userRepository.save(user);
                log.info("AD info synced successfully via {} for user: {}", source, username);

                auditService.logAction(
                        AuditAction.AD_SYNC,
                        user.getAdObjectId(),
                        user.getUsername(),
                        performedBy,
                        performedByName,
                        "0.0.0.0",
                        true,
                        null,
                        "Synced AD info via " + source + " for user: " + userId);

                return OperationResponse.builder()
                        .success(true)
                        .message("AD info synced successfully via " + source)
                        .targetUser(user.getUsername())
                        .operation("AD_SYNC")
                        .timestamp(LocalDateTime.now())
                        .build();
            } else {
                throw new OperationFailedException("AD_SYNC", "User not found in any AD source (LDAP, Graph, SuperOps)");
            }

        } catch (OperationFailedException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to sync AD info for user: {}", userId, e);
            throw new OperationFailedException("AD_SYNC", e.getMessage());
        }
    }
}
