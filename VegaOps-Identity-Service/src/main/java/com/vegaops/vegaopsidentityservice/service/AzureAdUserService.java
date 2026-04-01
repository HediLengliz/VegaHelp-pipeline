package com.vegaops.vegaopsidentityservice.service;

import com.microsoft.graph.models.User;
import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAzureAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.response.AzureAdUserDto;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import com.vegaops.vegaopsidentityservice.repository.CompanyRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AzureAdUserService {

    private final MicrosoftGraphClient graphClient;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final CompanyRepository companyRepository;
    private final IdentityEventPublisher eventPublisher;
    private final UserServiceClient userServiceClient;
    private final IdentityCacheService identityCacheService;

    /**
     * List all Azure AD users merged with VegaOps app user data.
     * AD users that also exist in the app will have appUserId and appRole populated.
     */
    public List<AzureAdUserDto> listAzureAdUsers() {
        log.info("Fetching merged Azure AD + app user list");

        // Fetch Azure AD users
        List<User> adUsers = graphClient.listUsers();

        // Build lookup map: UPN → app user (from identity service's local user store)
        // Note: local users in identity-service store UPN in userPrincipalName field

        Map<String, com.vegaops.vegaopsidentityservice.domain.entity.User> upnToAppUser =
                userRepository.findAll().stream()
                        .filter(u -> u.getUserPrincipalName() != null)
                        .collect(Collectors.toMap(
                                u -> u.getUserPrincipalName().toLowerCase(),
                                u -> u,
                                (a, b) -> a
                        ));

        // Also try to match by email
        Map<String, com.vegaops.vegaopsidentityservice.domain.entity.User> emailToAppUser =
                userRepository.findAll().stream()
                        .filter(u -> u.getEmail() != null)
                        .collect(Collectors.toMap(
                                u -> u.getEmail().toLowerCase(),
                                u -> u,
                                (a, b) -> a
                        ));

        List<AzureAdUserDto> result = adUsers.stream()
                .map(adUser -> {
                    String upn = adUser.userPrincipalName != null ? adUser.userPrincipalName.toLowerCase() : "";
                    String mail = adUser.mail != null ? adUser.mail.toLowerCase() : "";

                    com.vegaops.vegaopsidentityservice.domain.entity.User appUser =
                            upnToAppUser.getOrDefault(upn, emailToAppUser.get(mail));

                    return AzureAdUserDto.builder()
                            .id(adUser.id)
                            .displayName(adUser.displayName)
                            .mail(adUser.mail)
                            .userPrincipalName(adUser.userPrincipalName)
                            .accountEnabled(adUser.accountEnabled)
                            .department(adUser.department)
                            .jobTitle(adUser.jobTitle)
                            .onPremisesSyncEnabled(adUser.onPremisesSyncEnabled)
                            .onPremisesSamAccountName(adUser.onPremisesSamAccountName)
                            .appUserId(appUser != null ? appUser.getId().toString() : null)
                            .appRole(appUser != null ? appUser.getStatus().name() : null)
                            .build();
                })
                .collect(Collectors.toList());

        // If no AD users (Graph disabled), fall back to app users only
        if (result.isEmpty()) {
            log.info("No Azure AD users found (Graph may be disabled); returning app-only users");
            result = userRepository.findAll().stream()
                    .map(u -> AzureAdUserDto.builder()
                            .id(u.getAdObjectId() != null ? u.getAdObjectId() : u.getId().toString())
                            .displayName(u.getDisplayName() != null ? u.getDisplayName() : u.getUsername())
                            .mail(u.getEmail())
                            .userPrincipalName(u.getUserPrincipalName() != null ? u.getUserPrincipalName() : u.getEmail())
                            .accountEnabled(u.getStatus() != com.vegaops.vegaopsidentityservice.domain.enums.UserStatus.DISABLED
                                    && u.getStatus() != com.vegaops.vegaopsidentityservice.domain.enums.UserStatus.LOCKED)
                            .department(u.getDepartment())
                            .jobTitle(u.getJobTitle())
                            .onPremisesSyncEnabled(false)
                            .onPremisesSamAccountName(u.getUsername())
                            .appUserId(u.getId().toString())
                            .appRole(u.getStatus().name())
                            .build())
                    .collect(Collectors.toList());
        }

        log.info("Returning {} merged AD+app users", result.size());
        return result;
    }

    /**
     * Create a user in Azure AD (via MS Graph) and register them in VegaOps app.
     */
    public OperationResponse createAzureAdUser(CreateAzureAdUserRequest request, String performedBy) {
        log.info("Creating Azure AD user: upn={}, role={}", request.getUserPrincipalName(), request.getAppRole());

        String mailNickname = request.getMailNickname() != null
                ? request.getMailNickname()
                : request.getUserPrincipalName().split("@")[0];

        // 1. Create in Azure AD
        User adUser = graphClient.createUser(
                request.getDisplayName(),
                request.getUserPrincipalName(),
                mailNickname,
                request.getPassword(),
                request.isForceChangePasswordNextSignIn(),
                request.getDepartment(),
                request.getJobTitle()
        );

        if (adUser == null) {
            return OperationResponse.builder()
                    .success(false)
                    .message("Failed to create user in Azure AD. Check MS Graph configuration.")
                    .targetUser(request.getUserPrincipalName())
                    .operation("CREATE_AZURE_AD_USER")
                    .timestamp(LocalDateTime.now())
                    .build();
        }

        log.info("Created Azure AD user with id={}", adUser.id);

        // 2. Persist in local identity store (for merging)
        // Check for an existing record first to avoid duplicate-key / optimistic-lock errors
        try {
            com.vegaops.vegaopsidentityservice.domain.entity.User existingByEmail =
                    userRepository.findByEmail(request.getUserPrincipalName()).orElse(null);

            if (existingByEmail != null) {
                // User already exists — update the Azure AD object ID so the record is linked
                existingByEmail.setAdObjectId(adUser.id);
                existingByEmail.setUserPrincipalName(request.getUserPrincipalName());
                if (request.getCompanyId() != null) {
                    existingByEmail.setCompanyId(request.getCompanyId());
                }
                userRepository.save(existingByEmail);
                log.info("Linked existing local user {} to Azure AD object id={}", request.getUserPrincipalName(), adUser.id);
            } else {
                // New user — let Hibernate generate the UUID (do NOT set id manually,
                // otherwise Spring Data calls merge() instead of persist() and throws
                // StaleObjectStateException when the row doesn't exist yet)
                com.vegaops.vegaopsidentityservice.domain.entity.User localUser =
                        com.vegaops.vegaopsidentityservice.domain.entity.User.builder()
                                .username(mailNickname)
                                .email(request.getUserPrincipalName())
                                .displayName(request.getDisplayName())
                                .adObjectId(adUser.id)
                                .userPrincipalName(request.getUserPrincipalName())
                                .department(request.getDepartment())
                                .jobTitle(request.getJobTitle())
                                .status(com.vegaops.vegaopsidentityservice.domain.enums.UserStatus.ACTIVE)
                                .companyId(request.getCompanyId())
                                .build();
                userRepository.save(localUser);
                log.info("Created local identity record for {}", request.getUserPrincipalName());
            }
        } catch (Exception e) {
            log.warn("Failed to persist local identity record for {}: {}", request.getUserPrincipalName(), e.getMessage());
        }

        // 3. Create VegaOps login account in user-service so the user can sign in
        try {
            String appRole = request.getAppRole() != null ? request.getAppRole() : "USER";
            userServiceClient.createUser(
                    mailNickname,
                    request.getUserPrincipalName(),
                    request.getFirstName(),
                    request.getLastName(),
                    appRole,
                    request.getPassword()
            );
            log.info("Created VegaOps login account for {} with role={}", request.getUserPrincipalName(), appRole);
        } catch (Exception e) {
            log.warn("Could not create VegaOps login account for {}: {}", request.getUserPrincipalName(), e.getMessage());
        }

        // 5. Add user to company's Azure AD group (if company has one)
        if (request.getCompanyId() != null && adUser.id != null) {
            try {
                companyRepository.findById(request.getCompanyId()).ifPresent(company -> {
                    if (company.getAdGroupId() != null && !company.getAdGroupId().isBlank()) {
                        boolean added = graphClient.addMemberToGroup(company.getAdGroupId(), adUser.id);
                        if (added) {
                            log.info("Added user {} to Azure AD group {} (company: {})",
                                    adUser.id, company.getAdGroupId(), company.getDisplayName());
                        } else {
                            log.warn("Failed to add user {} to Azure AD group {}", adUser.id, company.getAdGroupId());
                        }
                    }
                });
            } catch (Exception e) {
                log.warn("Could not add user {} to company group: {}", adUser.id, e.getMessage());
            }
        }

        // 6. Audit log
        try {
            AuditLog audit = AuditLog.builder()
                    .targetUsername(request.getUserPrincipalName())
                    .performedBy(performedBy)
                    .auditAction(AuditAction.AD_USER_CREATE)
                    .success(true)
                    .details("Created Azure AD user " + request.getDisplayName()
                            + " (UPN: " + request.getUserPrincipalName() + ")"
                            + " with app role: " + request.getAppRole())
                    .build();
            auditLogRepository.save(audit);
        } catch (Exception e) {
            log.warn("Failed to save audit log for user creation: {}", e.getMessage());
        }

        eventPublisher.publishUserCreated(
                adUser.id, request.getUserPrincipalName(), request.getDisplayName(), performedBy);

        identityCacheService.evict();

        return OperationResponse.builder()
                .success(true)
                .message("User " + request.getDisplayName() + " created in Azure AD (id=" + adUser.id + ")")
                .targetUser(request.getUserPrincipalName())
                .operation("CREATE_AZURE_AD_USER")
                .timestamp(LocalDateTime.now())
                .auditId(adUser.id)
                .build();
    }

    /**
     * Update an Azure AD user's profile fields and sync the local identity record.
     */
    public OperationResponse updateAzureAdUser(String adObjectId, Map<String, String> updates, String performedBy) {
        log.info("Updating Azure AD user: adObjectId={}", adObjectId);

        String displayName = updates.get("displayName");
        String department  = updates.get("department");
        String jobTitle    = updates.get("jobTitle");

        boolean updated = graphClient.updateUser(adObjectId, displayName, department, jobTitle);

        if (!updated) {
            return OperationResponse.builder()
                    .success(false)
                    .message("Failed to update user in Azure AD. Check MS Graph configuration.")
                    .targetUser(adObjectId)
                    .operation("UPDATE_AZURE_AD_USER")
                    .timestamp(LocalDateTime.now())
                    .build();
        }

        // Sync local identity record
        userRepository.findByAdObjectId(adObjectId).ifPresent(user -> {
            if (displayName != null && !displayName.isBlank()) user.setDisplayName(displayName);
            if (department  != null && !department.isBlank())  user.setDepartment(department);
            if (jobTitle    != null && !jobTitle.isBlank())    user.setJobTitle(jobTitle);
            userRepository.save(user);
        });

        try {
            AuditLog audit = AuditLog.builder()
                    .targetUsername(adObjectId)
                    .performedBy(performedBy)
                    .auditAction(AuditAction.AD_USER_UPDATE)
                    .success(true)
                    .details("Updated Azure AD user profile: " + adObjectId)
                    .build();
            auditLogRepository.save(audit);
        } catch (Exception e) {
            log.warn("Failed to save audit log for user update: {}", e.getMessage());
        }

        return OperationResponse.builder()
                .success(true)
                .message("User updated successfully")
                .targetUser(adObjectId)
                .operation("UPDATE_AZURE_AD_USER")
                .timestamp(LocalDateTime.now())
                .build();
    }

    /**
     * Delete an Azure AD user and remove the corresponding local identity record.
     */
    public OperationResponse deleteAzureAdUser(String adObjectId, String performedBy) {
        log.info("Deleting Azure AD user: adObjectId={}", adObjectId);

        // Capture UPN before deletion for audit
        String targetUpn = userRepository.findByAdObjectId(adObjectId)
                .map(u -> u.getUserPrincipalName() != null ? u.getUserPrincipalName() : adObjectId)
                .orElse(adObjectId);

        boolean deleted = graphClient.deleteUser(adObjectId);

        if (!deleted) {
            return OperationResponse.builder()
                    .success(false)
                    .message("Failed to delete user from Azure AD. Check MS Graph configuration.")
                    .targetUser(adObjectId)
                    .operation("DELETE_AZURE_AD_USER")
                    .timestamp(LocalDateTime.now())
                    .build();
        }

        // Remove local identity record
        userRepository.findByAdObjectId(adObjectId).ifPresent(userRepository::delete);

        try {
            AuditLog audit = AuditLog.builder()
                    .targetUsername(targetUpn)
                    .performedBy(performedBy)
                    .auditAction(AuditAction.AD_USER_DELETE)
                    .success(true)
                    .details("Deleted Azure AD user: " + targetUpn + " (objectId=" + adObjectId + ")")
                    .build();
            auditLogRepository.save(audit);
        } catch (Exception e) {
            log.warn("Failed to save audit log for user deletion: {}", e.getMessage());
        }

        return OperationResponse.builder()
                .success(true)
                .message("User deleted from Azure AD and local store")
                .targetUser(targetUpn)
                .operation("DELETE_AZURE_AD_USER")
                .timestamp(LocalDateTime.now())
                .build();
    }
}
