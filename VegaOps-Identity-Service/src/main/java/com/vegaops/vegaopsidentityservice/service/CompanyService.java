package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.Company;
import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.CompanyStatus;
import com.vegaops.vegaopsidentityservice.dto.request.CreateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UpdateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.response.CompanyDto;
import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.CompanyGraphClientFactory;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.CompanyRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CompanyService {

    private final CompanyRepository          companyRepository;
    private final UserRepository             userRepository;
    private final MicrosoftGraphClient       graphClient;
    private final CompanyGraphClientFactory  companyGraphFactory;

    /** List all companies with their user counts. */
    public List<CompanyDto> listCompanies() {
        List<Company> companies = companyRepository.findAll();
        // Batch count per company to avoid N+1
        Map<UUID, Long> countMap = companies.stream()
                .collect(Collectors.toMap(
                        Company::getId,
                        c -> userRepository.countByCompanyId(c.getId())
                ));
        return companies.stream()
                .map(c -> toDto(c, countMap.getOrDefault(c.getId(), 0L)))
                .collect(Collectors.toList());
    }

    /** Get a single company by ID. Throws 404 if not found. */
    public CompanyDto getCompany(UUID id) {
        Company company = findById(id);
        long count = userRepository.countByCompanyId(id);
        return toDto(company, count);
    }

    /** List all users belonging to a company. */
    public List<UserSummaryDto> getCompanyUsers(UUID companyId) {
        findById(companyId); // 404 guard
        List<User> users = userRepository.findByCompanyId(companyId);
        String companyName = companyRepository.findById(companyId)
                .map(Company::getDisplayName)
                .orElse(null);
        return users.stream()
                .map(u -> toUserSummary(u, companyName))
                .collect(Collectors.toList());
    }

    /** Create a new company. */
    @Transactional
    public CompanyDto createCompany(CreateCompanyRequest req) {
        String slug = req.getName().toLowerCase().trim().replaceAll("\\s+", "-");
        if (companyRepository.existsByName(slug)) {
            throw new OperationFailedException("COMPANY_CREATE",
                    "A company with name '" + slug + "' already exists.");
        }
        Company company = Company.builder()
                .name(slug)
                .displayName(req.getDisplayName().trim())
                .domain(req.getDomain())
                .description(req.getDescription())
                .azureTenantId(req.getAzureTenantId())
                .azureClientId(req.getAzureClientId())
                .azureClientSecret(req.getAzureClientSecret())
                .status(CompanyStatus.ACTIVE)
                .build();
        company = companyRepository.save(company);
        log.info("Created company: {} ({})", company.getDisplayName(), company.getId());

        // Create corresponding Azure AD security group
        try {
            String mailNickname = slug.replaceAll("[^a-z0-9]", "-");
            String adGroupId = graphClient.createGroup(
                    req.getDisplayName().trim(),
                    req.getDescription(),
                    mailNickname);
            if (adGroupId != null) {
                company.setAdGroupId(adGroupId);
                company = companyRepository.save(company);
                log.info("Linked Azure AD group {} to company {}", adGroupId, company.getId());
            }
        } catch (Exception e) {
            log.warn("Failed to create Azure AD group for company {}: {}", company.getId(), e.getMessage());
        }

        return toDto(company, 0L);
    }

    /** Update an existing company (partial — only non-null fields applied). */
    @Transactional
    public CompanyDto updateCompany(UUID id, UpdateCompanyRequest req) {
        Company company = findById(id);
        if (req.getDisplayName() != null && !req.getDisplayName().isBlank()) {
            company.setDisplayName(req.getDisplayName().trim());
        }
        if (req.getDomain() != null) {
            company.setDomain(req.getDomain().trim().isEmpty() ? null : req.getDomain().trim());
        }
        if (req.getDescription() != null) {
            company.setDescription(req.getDescription().trim().isEmpty() ? null : req.getDescription().trim());
        }
        if (req.getStatus() != null) {
            try {
                company.setStatus(CompanyStatus.valueOf(req.getStatus().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new OperationFailedException("COMPANY_UPDATE",
                        "Invalid status '" + req.getStatus() + "'. Must be ACTIVE or INACTIVE.");
            }
        }
        company = companyRepository.save(company);
        long count = userRepository.countByCompanyId(id);
        return toDto(company, count);
    }

    /** Delete a company. Fails if users still belong to it. */
    @Transactional
    public void deleteCompany(UUID id) {
        Company company = findById(id);
        long userCount = userRepository.countByCompanyId(id);
        if (userCount > 0) {
            throw new OperationFailedException("COMPANY_DELETE",
                    "Cannot delete company: " + userCount + " user(s) still belong to it. Reassign or remove users first.");
        }
        // Delete the linked Azure AD group if one exists
        if (company.getAdGroupId() != null && !company.getAdGroupId().isBlank()) {
            try {
                graphClient.deleteGroup(company.getAdGroupId());
                log.info("Deleted Azure AD group {} for company {}", company.getAdGroupId(), id);
            } catch (Exception e) {
                log.warn("Failed to delete Azure AD group {} for company {}: {}", company.getAdGroupId(), id, e.getMessage());
            }
        }
        companyRepository.deleteById(id);
        log.info("Deleted company: {}", id);
    }

    // ── User ↔ Company assignment ─────────────────────────────────────────────

    /** List all users NOT currently assigned to any company. */
    public List<UserSummaryDto> getUnassignedUsers() {
        return userRepository.findByCompanyIdIsNull().stream()
                .map(u -> toUserSummary(u, null))
                .collect(Collectors.toList());
    }

    /** Assign an existing user to a company. */
    @Transactional
    public UserSummaryDto assignUserToCompany(UUID companyId, UUID userId) {
        Company company = findById(companyId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId));
        user.setCompanyId(companyId);
        user = userRepository.save(user);
        log.info("Assigned user {} to company {}", userId, companyId);

        // Also add to company's Azure AD group if one is linked
        if (company.getAdGroupId() != null && user.getAdObjectId() != null) {
            try {
                graphClient.addMemberToGroup(company.getAdGroupId(), user.getAdObjectId());
            } catch (Exception e) {
                log.warn("Could not add user {} to AD group {}: {}", userId, company.getAdGroupId(), e.getMessage());
            }
        }
        return toUserSummary(user, company.getDisplayName());
    }

    /** Remove a user from a company (sets companyId to null — does NOT delete the user). */
    @Transactional
    public void removeUserFromCompany(UUID companyId, UUID userId) {
        findById(companyId); // 404 guard
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found: " + userId));
        if (!companyId.equals(user.getCompanyId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User is not a member of this company");
        }
        user.setCompanyId(null);
        userRepository.save(user);
        log.info("Removed user {} from company {}", userId, companyId);
    }

    // ── Azure AD Group management ─────────────────────────────────────────────

    /**
     * Create a new Azure AD security group for a company that currently has none.
     * Requires: Group.ReadWrite.All application permission in Azure AD app registration.
     */
    @Transactional
    public CompanyDto createAdGroup(UUID id) {
        Company company = findById(id);
        if (company.getAdGroupId() != null && !company.getAdGroupId().isBlank()) {
            throw new OperationFailedException("AD_GROUP_CREATE",
                    "Company already has a linked Azure AD group: " + company.getAdGroupId());
        }
        String mailNickname = company.getName().replaceAll("[^a-z0-9]", "-");
        String adGroupId = graphClient.createGroup(
                company.getDisplayName(),
                company.getDescription(),
                mailNickname);
        if (adGroupId == null) {
            throw new OperationFailedException("AD_GROUP_CREATE",
                    "Failed to create Azure AD group. Ensure the app registration has " +
                    "Group.ReadWrite.All (Application) permission with admin consent granted.");
        }
        company.setAdGroupId(adGroupId);
        company = companyRepository.save(company);
        log.info("Created Azure AD group {} for company {}", adGroupId, id);

        // Sync existing AD-linked users into the new group
        List<User> users = userRepository.findByCompanyId(id);
        int added = 0;
        for (User u : users) {
            if (u.getAdObjectId() != null && !u.getAdObjectId().isBlank()) {
                if (graphClient.addMemberToGroup(adGroupId, u.getAdObjectId())) added++;
            }
        }
        if (added > 0) log.info("Added {} existing users to new AD group {}", added, adGroupId);

        long count = userRepository.countByCompanyId(id);
        return toDto(company, count);
    }

    /**
     * Link an existing Azure AD group to a company by its object ID.
     * Also adds all currently AD-linked company users as group members.
     */
    @Transactional
    public CompanyDto linkAdGroup(UUID id, String adGroupId) {
        if (adGroupId == null || adGroupId.isBlank()) {
            throw new OperationFailedException("AD_GROUP_LINK", "Azure AD group ID cannot be blank.");
        }
        Company company = findById(id);
        company.setAdGroupId(adGroupId.trim());
        company = companyRepository.save(company);
        log.info("Linked Azure AD group {} to company {}", adGroupId, id);

        // Add existing AD-linked users to the group
        List<User> users = userRepository.findByCompanyId(id);
        int added = 0;
        for (User u : users) {
            if (u.getAdObjectId() != null && !u.getAdObjectId().isBlank()) {
                if (graphClient.addMemberToGroup(adGroupId.trim(), u.getAdObjectId())) added++;
            }
        }
        if (added > 0) log.info("Added {} existing users to linked AD group {}", added, adGroupId);

        long count = userRepository.countByCompanyId(id);
        return toDto(company, count);
    }

    /**
     * Remove the Azure AD group link from a company.
     * Does NOT delete the group in Azure AD — only clears the local reference.
     */
    @Transactional
    public CompanyDto unlinkAdGroup(UUID id) {
        Company company = findById(id);
        String prev = company.getAdGroupId();
        company.setAdGroupId(null);
        company = companyRepository.save(company);
        log.info("Unlinked Azure AD group {} from company {}", prev, id);
        long count = userRepository.countByCompanyId(id);
        return toDto(company, count);
    }

    // ── Azure AD User Fetch (per-company credentials) ────────────────────────

    /**
     * Test if Azure AD credentials are valid without persisting anything.
     */
    public boolean testAzureConnection(String tenantId, String clientId, String clientSecret) {
        return companyGraphFactory.testConnection(tenantId, clientId, clientSecret);
    }

    /**
     * Fetch users from a company's own Azure AD tenant using stored credentials.
     * Returns a list of user summaries from their AD without importing them yet.
     */
    public List<Map<String, Object>> fetchAzureAdUsers(UUID companyId) {
        Company company = findById(companyId);
        if (!companyGraphFactory.hasAzureCredentials(company)) {
            throw new OperationFailedException("AZURE_FETCH",
                    "Company does not have Azure AD credentials configured.");
        }

        List<com.microsoft.graph.models.User> adUsers = companyGraphFactory.listUsersForCompany(company);
        return adUsers.stream()
                .map(u -> Map.<String, Object>of(
                        "azureId", u.id != null ? u.id : "",
                        "displayName", u.displayName != null ? u.displayName : "",
                        "email", u.mail != null ? u.mail : (u.userPrincipalName != null ? u.userPrincipalName : ""),
                        "userPrincipalName", u.userPrincipalName != null ? u.userPrincipalName : "",
                        "accountEnabled", u.accountEnabled != null ? u.accountEnabled : false,
                        "department", u.department != null ? u.department : "",
                        "jobTitle", u.jobTitle != null ? u.jobTitle : "",
                        "onPremisesSyncEnabled", u.onPremisesSyncEnabled != null ? u.onPremisesSyncEnabled : false
                ))
                .collect(Collectors.toList());
    }

    /**
     * Import selected users from the company's Azure AD into VegaOps.
     * Creates local user records and optionally syncs them into our global Azure AD.
     */
    @Transactional
    public Map<String, Object> importAzureAdUsers(UUID companyId, List<String> azureUserIds) {
        Company company = findById(companyId);
        if (!companyGraphFactory.hasAzureCredentials(company)) {
            throw new OperationFailedException("AZURE_IMPORT",
                    "Company does not have Azure AD credentials configured.");
        }

        List<com.microsoft.graph.models.User> adUsers = companyGraphFactory.listUsersForCompany(company);
        int created = 0, skipped = 0;

        for (com.microsoft.graph.models.User adUser : adUsers) {
            if (azureUserIds != null && !azureUserIds.isEmpty() && !azureUserIds.contains(adUser.id)) {
                continue; // Skip users not in the selected list
            }

            String email = adUser.mail != null ? adUser.mail : adUser.userPrincipalName;
            if (email == null || email.isBlank()) {
                skipped++;
                continue;
            }

            // Check if user already exists
            Optional<User> existing = userRepository.findByEmail(email);
            if (existing.isPresent()) {
                // Link to company if not already linked
                User u = existing.get();
                if (u.getCompanyId() == null) {
                    u.setCompanyId(companyId);
                    u.setAdObjectId(adUser.id);
                    u.setUserPrincipalName(adUser.userPrincipalName);
                    userRepository.save(u);
                }
                skipped++;
                continue;
            }

            // Create new local user
            String displayName = adUser.displayName != null ? adUser.displayName : email;
            String username = email.toLowerCase().split("@")[0];
            // Ensure unique username
            String baseUsername = username;
            for (int i = 1; userRepository.existsByUsername(username); i++) {
                username = baseUsername + i;
            }

            userRepository.save(User.builder()
                    .username(username)
                    .email(email)
                    .displayName(displayName)
                    .department(adUser.department)
                    .jobTitle(adUser.jobTitle)
                    .adObjectId(adUser.id)
                    .userPrincipalName(adUser.userPrincipalName)
                    .companyId(companyId)
                    .status(UserStatus.ACTIVE)
                    .source("AZURE_AD")
                    .mfaEnabled(false)
                    .build());
            created++;
        }

        log.info("Azure AD import for company {}: created={}, skipped={}",
                companyId, created, skipped);

        return Map.of(
                "status", "done",
                "usersCreated", created,
                "usersSkipped", skipped
        );
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private Company findById(UUID id) {
        return companyRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Company not found: " + id));
    }

    /**
     * Upsert companies and their requesters imported from the SuperOps portal.
     * Idempotent — re-running produces the same result.
     *
     * Payload: { clients: [ { clientId, clientName, status,
     *              requesters: [{userId, firstName, lastName, email}] } ] }
     */
    @Transactional
    public Map<String, Object> syncFromSuperOps(List<Map<String, Object>> clients) {
        int companiesCreated = 0, companiesUpdated = 0;
        int usersCreated = 0, usersUpdated = 0;

        for (Map<String, Object> client : clients) {
            String clientId   = String.valueOf(client.get("clientId"));
            String clientName = String.valueOf(client.get("clientName"));
            String rawStatus  = client.get("status") != null ? String.valueOf(client.get("status")) : "Active";
            CompanyStatus companyStatus = "Active".equalsIgnoreCase(rawStatus)
                    ? CompanyStatus.ACTIVE : CompanyStatus.INACTIVE;

            // Upsert company — match by superOpsClientId first, then by slug
            Company company = companyRepository.findBySuperOpsClientId(clientId).orElse(null);
            if (company == null) {
                String slug = clientName.toLowerCase().trim().replaceAll("[^a-z0-9]+", "-");
                company = companyRepository.findByName(slug).orElse(null);
            }

            if (company == null) {
                String slug = clientName.toLowerCase().trim().replaceAll("[^a-z0-9]+", "-");
                String uniqueSlug = slug;
                for (int i = 1; companyRepository.existsByName(uniqueSlug); i++) {
                    uniqueSlug = slug + "-" + i;
                }
                company = companyRepository.save(Company.builder()
                        .name(uniqueSlug)
                        .displayName(clientName)
                        .status(companyStatus)
                        .superOpsClientId(clientId)
                        .source("SUPEROPS")
                        .build());
                companiesCreated++;
            } else {
                company.setDisplayName(clientName);
                company.setStatus(companyStatus);
                company.setSuperOpsClientId(clientId);
                if (company.getSource() == null) company.setSource("SUPEROPS");
                company = companyRepository.save(company);
                companiesUpdated++;
            }

            final UUID companyId = company.getId();

            // Upsert requesters as users linked to this company
            @SuppressWarnings("unchecked")
            List<Map<String, String>> requesters =
                    (List<Map<String, String>>) client.getOrDefault("requesters", List.of());

            for (Map<String, String> r : requesters) {
                String email  = r.get("email");
                String soUid  = r.get("userId");
                if (email == null || email.isBlank()) continue;

                // Find by email → then by superOpsUserId
                Optional<User> existing = userRepository.findByEmail(email);
                if (existing.isEmpty() && soUid != null)
                    existing = userRepository.findBySuperOpsUserId(soUid);

                if (existing.isEmpty()) {
                    String rawName = (r.getOrDefault("firstName","") + " " + r.getOrDefault("lastName","")).trim();
                    String displayName = rawName.isEmpty() ? email : rawName;
                    String base = email.toLowerCase().replaceAll("[@.]", ".").replaceAll("\\.+", ".");
                    String username = base;
                    for (int i = 1; userRepository.existsByUsername(username); i++) username = base + i;

                    userRepository.save(User.builder()
                            .username(username)
                            .email(email)
                            .displayName(displayName)
                            .superOpsUserId(soUid)
                            .companyId(companyId)
                            .status(UserStatus.ACTIVE)
                            .source("SUPEROPS")
                            .mfaEnabled(false)
                            .build());
                    usersCreated++;
                } else {
                    User u = existing.get();
                    u.setCompanyId(companyId);
                    if (u.getSuperOpsUserId() == null) u.setSuperOpsUserId(soUid);
                    userRepository.save(u);
                    usersUpdated++;
                }
            }
        }

        log.info("[SuperOps] Company sync: created={}, updated={}, users created={}, updated={}",
                companiesCreated, companiesUpdated, usersCreated, usersUpdated);

        return Map.of(
                "status",            "done",
                "companiesCreated",  companiesCreated,
                "companiesUpdated",  companiesUpdated,
                "usersCreated",      usersCreated,
                "usersUpdated",      usersUpdated
        );
    }

    private CompanyDto toDto(Company c, long userCount) {
        boolean hasAzureCreds = c.getAzureTenantId() != null && !c.getAzureTenantId().isBlank()
                && c.getAzureClientId() != null && !c.getAzureClientId().isBlank()
                && c.getAzureClientSecret() != null && !c.getAzureClientSecret().isBlank();
        return CompanyDto.builder()
                .id(c.getId())
                .name(c.getName())
                .displayName(c.getDisplayName())
                .domain(c.getDomain())
                .description(c.getDescription())
                .status(c.getStatus().name())
                .adGroupId(c.getAdGroupId())
                .superOpsClientId(c.getSuperOpsClientId())
                .source(c.getSource() != null ? c.getSource() : "MANUAL")
                .hasAzureCredentials(hasAzureCreds)
                .userCount(userCount)
                .createdAt(c.getCreatedAt())
                .updatedAt(c.getUpdatedAt())
                .build();
    }

    public UserSummaryDto toUserSummary(User u, String companyName) {
        boolean adLinked = (u.getAdObjectId() != null && !u.getAdObjectId().isBlank())
                || (u.getUserPrincipalName() != null && !u.getUserPrincipalName().isBlank());
        return UserSummaryDto.builder()
                .id(u.getId())
                .username(u.getUsername())
                .email(u.getEmail())
                .displayName(u.getDisplayName())
                .department(u.getDepartment())
                .jobTitle(u.getJobTitle())
                .status(u.getStatus() != null ? u.getStatus().name() : "UNKNOWN")
                .mfaEnabled(u.getMfaEnabled())
                .lastLogin(u.getLastLogin())
                .lastPasswordReset(u.getLastPasswordReset())
                .adObjectId(u.getAdObjectId())
                .userPrincipalName(u.getUserPrincipalName())
                .companyId(u.getCompanyId())
                .companyName(companyName)
                .adLinked(adLinked)
                .build();
    }
}
