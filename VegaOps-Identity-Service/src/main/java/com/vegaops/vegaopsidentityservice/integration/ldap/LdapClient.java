package com.vegaops.vegaopsidentityservice.integration.ldap;

import com.vegaops.vegaopsidentityservice.integration.superops.dto.UserStatusResult;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.naming.Context;
import javax.naming.NamingEnumeration;
import javax.naming.NamingException;
import javax.naming.directory.*;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Hashtable;

@Component
@Slf4j
public class LdapClient {

    @Value("${integration.ldap.enabled:false}")
    private boolean enabled;

    @Value("${integration.ldap.url:ldap://dc01.vegaops.local:389}")
    private String ldapUrl;

    @Value("${integration.ldap.base-dn:DC=vegaops,DC=local}")
    private String baseDn;

    @Value("${integration.ldap.user-search-base:}")
    private String userSearchBase;

    @Value("${integration.ldap.service-account.username:}")
    private String serviceUser;

    @Value("${integration.ldap.service-account.password:}")
    private String servicePassword;

    @PostConstruct
    public void init() {
        log.info("LDAP client initialized - Enabled: {}, URL: {}, BaseDN: {}, User: {}",
                enabled, ldapUrl, baseDn, serviceUser);
    }

    public boolean isEnabled() {
        return enabled && serviceUser != null && !serviceUser.isEmpty()
                && servicePassword != null && !servicePassword.isEmpty();
    }

    // Query AD directly via LDAP to get live user status.
    public UserStatusResult getUserStatus(String username) {
        if (!isEnabled()) {
            log.warn("LDAP not enabled or credentials missing, cannot query AD directly");
            return null;
        }

        DirContext ctx = null;
        try {
            ctx = createContext();

            // Search for user by sAMAccountName or userPrincipalName
            String searchFilter = String.format(
                    "(|(sAMAccountName=%s)(userPrincipalName=%s)(cn=%s))",
                    escapeLdap(username), escapeLdap(username), escapeLdap(username));

            String searchBase = (userSearchBase != null && !userSearchBase.isEmpty())
                    ? userSearchBase + "," + baseDn
                    : baseDn;

            SearchControls controls = new SearchControls();
            controls.setSearchScope(SearchControls.SUBTREE_SCOPE);
            controls.setReturningAttributes(new String[]{
                    "sAMAccountName", "userPrincipalName", "displayName", "mail",
                    "department", "title", "objectGUID", "userAccountControl",
                    "lockoutTime", "lastLogonTimestamp", "pwdLastSet",
                    "accountExpires", "memberOf", "whenCreated", "cn"
            });

            log.debug("LDAP search: base={}, filter={}", searchBase, searchFilter);

            NamingEnumeration<SearchResult> results = ctx.search(searchBase, searchFilter, controls);

            if (!results.hasMore()) {
                log.info("LDAP: User not found: {}", username);
                return UserStatusResult.builder()
                        .username(username)
                        .found(false)
                        .error("User not found in Active Directory")
                        .build();
            }

            SearchResult result = results.next();
            Attributes attrs = result.getAttributes();

            String samAccountName = getAttr(attrs, "sAMAccountName");
            String displayName = getAttr(attrs, "displayName");
            String email = getAttr(attrs, "mail");
            String department = getAttr(attrs, "department");
            String title = getAttr(attrs, "title");
            String objectGuid = getAttr(attrs, "objectGUID");

            // userAccountControl is a bitmask
            int uac = getIntAttr(attrs, "userAccountControl", 0);
            boolean accountDisabled = (uac & 0x0002) != 0;
            boolean accountLockedOut = false;
            boolean passwordExpired = (uac & 0x800000) != 0;
            boolean passwordNeverExpires = (uac & 0x10000) != 0;
            boolean normalAccount = (uac & 0x0200) != 0;

            // lockoutTime: 0 means not locked, >0 means locked at that time
            long lockoutTime = getLongAttr(attrs, "lockoutTime", 0);
            LocalDateTime lockoutDateTime = null;
            if (lockoutTime > 0) {
                accountLockedOut = true;
                lockoutDateTime = windowsTimeToLocalDateTime(lockoutTime);
            }

            // lastLogonTimestamp
            long lastLogonTs = getLongAttr(attrs, "lastLogonTimestamp", 0);
            LocalDateTime lastLogon = lastLogonTs > 0 ? windowsTimeToLocalDateTime(lastLogonTs) : null;

            // pwdLastSet
            long pwdLastSetTs = getLongAttr(attrs, "pwdLastSet", 0);
            LocalDateTime passwordLastSet = pwdLastSetTs > 0 ? windowsTimeToLocalDateTime(pwdLastSetTs) : null;

            // If pwdLastSet is 0, the user must change password at next logon
            if (pwdLastSetTs == 0) {
                passwordExpired = true;
            }

            log.info("LDAP: Found user {} - enabled={}, locked={}, pwdExpired={}, uac={}",
                    samAccountName, !accountDisabled, accountLockedOut, passwordExpired, uac);

            return UserStatusResult.builder()
                    .username(samAccountName)
                    .displayName(displayName)
                    .email(email)
                    .found(true)
                    .enabled(!accountDisabled)
                    .locked(accountLockedOut)
                    .passwordExpired(passwordExpired)
                    .department(department)
                    .title(title)
                    .objectGuid(objectGuid)
                    .lockoutTime(lockoutDateTime != null ? lockoutDateTime.toString() : null)
                    .lastLogon(lastLogon != null ? lastLogon.toString() : null)
                    .passwordLastSet(passwordLastSet != null ? passwordLastSet.toString() : null)
                    .build();

        } catch (NamingException e) {
            log.error("LDAP query failed for user {}: {}", username, e.getMessage(), e);
            return UserStatusResult.builder()
                    .username(username)
                    .found(false)
                    .error("LDAP query failed: " + e.getMessage())
                    .build();
        } finally {
            if (ctx != null) {
                try {
                    ctx.close();
                } catch (NamingException e) {
                    log.debug("Error closing LDAP context", e);
                }
            }
        }
    }

    private DirContext createContext() throws NamingException {
        Hashtable<String, String> env = new Hashtable<>();
        env.put(Context.INITIAL_CONTEXT_FACTORY, "com.sun.jndi.ldap.LdapCtxFactory");
        env.put(Context.PROVIDER_URL, ldapUrl);
        env.put(Context.SECURITY_AUTHENTICATION, "simple");
        env.put(Context.SECURITY_PRINCIPAL, serviceUser);
        env.put(Context.SECURITY_CREDENTIALS, servicePassword);
        env.put("com.sun.jndi.ldap.connect.timeout", "5000");
        env.put("com.sun.jndi.ldap.read.timeout", "10000");
        return new InitialDirContext(env);
    }

    private String getAttr(Attributes attrs, String name) {
        try {
            Attribute attr = attrs.get(name);
            if (attr != null) {
                Object val = attr.get();
                if (val instanceof byte[]) {
                    // objectGUID is binary
                    return bytesToGuidString((byte[]) val);
                }
                return val.toString();
            }
        } catch (NamingException e) {
            log.debug("Error reading attribute {}: {}", name, e.getMessage());
        }
        return null;
    }

    private int getIntAttr(Attributes attrs, String name, int defaultValue) {
        String val = getAttr(attrs, name);
        if (val != null) {
            try {
                return Integer.parseInt(val);
            } catch (NumberFormatException e) {
                return defaultValue;
            }
        }
        return defaultValue;
    }

    private long getLongAttr(Attributes attrs, String name, long defaultValue) {
        String val = getAttr(attrs, name);
        if (val != null) {
            try {
                return Long.parseLong(val);
            } catch (NumberFormatException e) {
                return defaultValue;
            }
        }
        return defaultValue;
    }

    // Convert Windows FILETIME (100-nanosecond intervals since 1601-01-01) to LocalDateTime
    private LocalDateTime windowsTimeToLocalDateTime(long windowsTime) {
        // Windows FILETIME epoch is 1601-01-01, Java epoch is 1970-01-01
        // Difference is 11644473600 seconds
        long unixMillis = (windowsTime / 10000) - 11644473600000L;
        return LocalDateTime.ofInstant(Instant.ofEpochMilli(unixMillis), ZoneId.systemDefault());
    }

    // Convert binary objectGUID to standard GUID string format
    private String bytesToGuidString(byte[] bytes) {
        if (bytes == null || bytes.length != 16) {
            return null;
        }
        return String.format("%02x%02x%02x%02x-%02x%02x-%02x%02x-%02x%02x-%02x%02x%02x%02x%02x%02x",
                bytes[3] & 0xFF, bytes[2] & 0xFF, bytes[1] & 0xFF, bytes[0] & 0xFF,
                bytes[5] & 0xFF, bytes[4] & 0xFF,
                bytes[7] & 0xFF, bytes[6] & 0xFF,
                bytes[8] & 0xFF, bytes[9] & 0xFF,
                bytes[10] & 0xFF, bytes[11] & 0xFF, bytes[12] & 0xFF,
                bytes[13] & 0xFF, bytes[14] & 0xFF, bytes[15] & 0xFF);
    }

    // Escape special characters in LDAP search filter values
    private String escapeLdap(String value) {
        if (value == null) return "";
        return value
                .replace("\\", "\\5c")
                .replace("*", "\\2a")
                .replace("(", "\\28")
                .replace(")", "\\29")
                .replace("\0", "\\00");
    }
}
