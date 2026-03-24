package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.PasswordProfile;
import com.microsoft.graph.models.User;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

/**
 * Single-responsibility service: all Azure AD <em>user</em> CRUD and status operations.
 * Password/MFA/session management lives in {@link GraphAuthOperations}.
 * Group management lives in {@link GraphGroupOperations}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GraphUserOperations {

    private final GraphClientProvider provider;

    // ── User retrieval ──────────────────────────────────────────────────────────

    public User getUser(String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — cannot fetch user {}", userId);
            return null;
        }
        try {
            return provider.getClient().users(userId).buildRequest().get();
        } catch (Exception e) {
            log.error("Failed to get user {}: {}", userId, e.getMessage());
            return null;
        }
    }

    public List<User> listUsers() {
        if (!provider.isReady()) {
            return Collections.emptyList();
        }
        try {
            var page = provider.getClient().users()
                    .buildRequest()
                    .select("id,displayName,mail,userPrincipalName,accountEnabled,"
                            + "department,jobTitle,onPremisesSamAccountName,onPremisesSyncEnabled")
                    .top(100)
                    .get();

            List<User> users = new ArrayList<>();
            if (page != null && page.getCurrentPage() != null) {
                users.addAll(page.getCurrentPage());
            }
            log.info("MS Graph: listed {} users", users.size());
            return users;
        } catch (Exception e) {
            log.error("Failed to list users from MS Graph: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    public UserStatusResult getUserStatus(String userIdentifier) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — cannot get status for {}", userIdentifier);
            return null;
        }
        try {
            User user = fetchUserByIdentifier(userIdentifier);
            if (user == null) {
                return UserStatusResult.builder()
                        .username(userIdentifier).found(false)
                        .error("User not found in Azure AD").build();
            }
            return mapToStatusResult(user);
        } catch (Exception e) {
            log.error("MS Graph getUserStatus failed for {}: {}", userIdentifier, e.getMessage(), e);
            return UserStatusResult.builder()
                    .username(userIdentifier).found(false)
                    .error("Microsoft Graph query failed: " + e.getMessage()).build();
        }
    }

    // ── Account enable / disable ────────────────────────────────────────────────

    public boolean unlockAccount(String userId) {
        return setAccountEnabled(userId, true, "unlock");
    }

    public boolean lockAccount(String userId) {
        return setAccountEnabled(userId, false, "lock");
    }

    public boolean isAccountLocked(String userId) {
        if (!provider.isReady()) return false;
        try {
            User user = provider.getClient().users(userId)
                    .buildRequest().select("accountEnabled").get();
            return user != null && Boolean.FALSE.equals(user.accountEnabled);
        } catch (Exception e) {
            log.error("Failed to check lock status for user {}: {}", userId, e.getMessage());
            return false;
        }
    }

    // ── User creation ───────────────────────────────────────────────────────────

    public User createUser(String displayName, String upn, String mailNickname,
                           String password, boolean forceChangePassword,
                           String department, String jobTitle) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating user creation for {}", upn);
            return buildStubUser(displayName, upn, mailNickname, department, jobTitle);
        }
        try {
            log.info("Creating user via MS Graph: displayName={}, upn={}", displayName, upn);
            User newUser = buildNewUser(displayName, upn, mailNickname,
                    password, forceChangePassword, department, jobTitle);
            User created = provider.getClient().users().buildRequest().post(newUser);
            log.info("User created in Azure AD: id={}, upn={}", created.id, created.userPrincipalName);
            return created;
        } catch (Exception e) {
            log.error("Failed to create user {} in Azure AD: {}", upn, e.getMessage(), e);
            return null;
        }
    }

    // ── User update / delete ────────────────────────────────────────────────────

    public boolean updateUser(String userId, String displayName, String department, String jobTitle) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating update for {}", userId);
            return true;
        }
        try {
            User patch = new User();
            if (displayName != null && !displayName.isBlank()) patch.displayName = displayName;
            if (department  != null && !department.isBlank())  patch.department  = department;
            if (jobTitle    != null && !jobTitle.isBlank())    patch.jobTitle    = jobTitle;
            provider.getClient().users(userId).buildRequest().patch(patch);
            log.info("Updated Azure AD user: id={}", userId);
            return true;
        } catch (Exception e) {
            log.error("Failed to update user {} in Azure AD: {}", userId, e.getMessage(), e);
            return false;
        }
    }

    public boolean deleteUser(String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating delete for {}", userId);
            return true;
        }
        try {
            provider.getClient().users(userId).buildRequest().delete();
            log.info("Deleted Azure AD user: id={}", userId);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete user {} from Azure AD: {}", userId, e.getMessage(), e);
            return false;
        }
    }

    // ── Private helpers ─────────────────────────────────────────────────────────

    private boolean setAccountEnabled(String userId, boolean enabled, String operation) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating {} for {}", operation, userId);
            return true;
        }
        try {
            log.info("Performing {} via MS Graph for user: {}", operation, userId);
            User patch = new User();
            patch.accountEnabled = enabled;
            provider.getClient().users(userId).buildRequest().patch(patch);
            log.info("{} successful for user: {}", operation, userId);
            return true;
        } catch (Exception e) {
            log.error("Failed to {} account for user {}: {}", operation, userId, e.getMessage());
            return false;
        }
    }

    private User fetchUserByIdentifier(String identifier) {
        try {
            return provider.getClient().users(identifier)
                    .buildRequest()
                    .select("id,displayName,mail,userPrincipalName,accountEnabled,department,"
                            + "jobTitle,lastPasswordChangeDateTime,createdDateTime,userType,"
                            + "onPremisesSamAccountName,onPremisesDistinguishedName,onPremisesSyncEnabled")
                    .get();
        } catch (Exception ignored) {
            log.debug("Direct lookup failed for {}, trying filter", identifier);
        }

        String filter = String.format(
                "userPrincipalName eq '%s' or mail eq '%s' or displayName eq '%s'",
                identifier, identifier, identifier);
        var page = provider.getClient().users()
                .buildRequest()
                .filter(filter)
                .select("id,displayName,mail,userPrincipalName,accountEnabled,department,"
                        + "jobTitle,lastPasswordChangeDateTime,createdDateTime,userType,"
                        + "onPremisesSamAccountName,onPremisesDistinguishedName,onPremisesSyncEnabled")
                .top(1)
                .get();

        if (page != null && page.getCurrentPage() != null && !page.getCurrentPage().isEmpty()) {
            return page.getCurrentPage().get(0);
        }
        return null;
    }

    private UserStatusResult mapToStatusResult(User user) {
        boolean isEnabled = user.accountEnabled != null ? user.accountEnabled : true;
        String sam = user.onPremisesSamAccountName;
        String upn = user.userPrincipalName;
        // Extract tenant domain from UPN (e.g. usr2@veganext.onmicrosoft.com → veganext.onmicrosoft.com)
        String tenantDomain = null;
        if (upn != null && upn.contains("@")) {
            tenantDomain = upn.substring(upn.indexOf('@') + 1);
        }
        log.info("MS Graph: found user {} (UPN={}, enabled={}, type={}, onPremSync={})",
                user.displayName, upn, isEnabled, user.userType, user.onPremisesSyncEnabled);
        return UserStatusResult.builder()
                .username(sam != null ? sam : upn)
                .displayName(user.displayName)
                .email(user.mail != null ? user.mail : upn)
                .found(true)
                .enabled(isEnabled)
                .locked(!isEnabled)
                .passwordExpired(false)
                .department(user.department)
                .title(user.jobTitle)
                .objectGuid(user.id)
                .userPrincipalName(upn)
                .userType(user.userType != null ? user.userType : "Member")
                .tenantDomain(tenantDomain)
                .createdDateTime(user.createdDateTime != null
                        ? user.createdDateTime.toLocalDateTime().toString() : null)
                .passwordLastSet(user.lastPasswordChangeDateTime != null
                        ? user.lastPasswordChangeDateTime.toLocalDateTime().toString() : null)
                .lastLogon(null) // requires AuditLog.Read.All permission in Azure AD
                .build();
    }

    private User buildNewUser(String displayName, String upn, String mailNickname,
                              String password, boolean forceChange,
                              String department, String jobTitle) {
        PasswordProfile passwordProfile = new PasswordProfile();
        passwordProfile.password = password;
        passwordProfile.forceChangePasswordNextSignIn = forceChange;

        User user = new User();
        user.displayName = displayName;
        user.userPrincipalName = upn;
        user.mailNickname = mailNickname != null ? mailNickname : upn.split("@")[0];
        user.passwordProfile = passwordProfile;
        user.accountEnabled = true;
        user.department = department;
        user.jobTitle = jobTitle;
        return user;
    }

    private User buildStubUser(String displayName, String upn, String mailNickname,
                               String department, String jobTitle) {
        User stub = new User();
        stub.id = UUID.randomUUID().toString();
        stub.displayName = displayName;
        stub.userPrincipalName = upn;
        stub.mailNickname = mailNickname;
        stub.accountEnabled = true;
        stub.department = department;
        stub.jobTitle = jobTitle;
        return stub;
    }

    static LocalDateTime toLocalDateTime(OffsetDateTime dt) {
        return dt == null ? null : dt.toLocalDateTime();
    }
}
