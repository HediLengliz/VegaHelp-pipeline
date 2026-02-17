package com.vegaops.vegaopsidentityservice.integration.ldap;

import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.naming.Context;
import javax.naming.NamingEnumeration;
import javax.naming.NamingException;
import javax.naming.directory.*;
import java.util.*;

/**
 * LDAP Client for querying Active Directory.
 * Connects to Windows Server 2022 Domain Controller via LDAP.
 * 
 * Configuration from application.yml:
 *   integration.ldap.enabled: Enable/disable LDAP integration
 *   integration.ldap.url: LDAP server URL (ldap://DC-IP:389)
 *   integration.ldap.baseDn: Base DN for searches (dc=vegaops,dc=local)
 *   integration.ldap.bindDn: Service account DN
 *   integration.ldap.bindPassword: Service account password
 *   integration.ldap.userSearchBase: OU for users
 *   integration.ldap.groupSearchBase: OU for groups
 */
@Component
@Slf4j
public class LdapClient {

    @Value("${integration.ldap.enabled:false}")
    private boolean enabled;

    @Value("${integration.ldap.url:ldap://192.168.1.100:389}")
    private String ldapUrl;

    @Value("${integration.ldap.baseDn:dc=vegaops,dc=local}")
    private String baseDn;

    @Value("${integration.ldap.bindDn:cn=Administrator,cn=Users,dc=vegaops,dc=local}")
    private String bindDn;

    @Value("${integration.ldap.bindPassword:}")
    private String bindPassword;

    @Value("${integration.ldap.userSearchBase:cn=Users}")
    private String userSearchBase;

    @Value("${integration.ldap.groupSearchBase:cn=Groups}")
    private String groupSearchBase;

    @Value("${integration.ldap.timeout:5000}")
    private int timeout;

    /**
     * Test LDAP connection
     */
    public boolean testConnection() {
        if (!enabled) {
            log.warn("LDAP is disabled in configuration");
            return false;
        }

        try {
            log.info("Testing LDAP connection to {} with DN {}", ldapUrl, bindDn);
            DirContext context = createContext();
            context.close();
            log.info("LDAP connection successful");
            return true;
        } catch (NamingException e) {
            log.error("LDAP connection failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Get user status from Active Directory
     */
    public UserStatusResult getUserStatus(String username) {
        if (!enabled) {
            log.warn("LDAP is disabled, returning dummy status for user: {}", username);
            return createDummyStatus(username);
        }

        DirContext context = null;
        try {
            context = createContext();
            
            // Build LDAP filter
            String filter = "(&(objectClass=person)(sAMAccountName=" + escapeLdapFilter(username) + "))";
            
            SearchControls controls = new SearchControls();
            controls.setSearchScope(SearchControls.SUBTREE_SCOPE);
            controls.setTimeLimit(timeout);
            controls.setReturningAttributes(new String[]{
                "sAMAccountName", "displayName", "mail", "department", 
                "title", "userAccountControl", "lockoutTime", "pwdLastSet"
            });
            
            String searchBase = userSearchBase + "," + baseDn;
            NamingEnumeration<SearchResult> results = context.search(searchBase, filter, controls);
            
            if (results.hasMore()) {
                SearchResult result = results.next();
                return parseUserResult(result);
            } else {
                log.warn("User not found in AD: {}", username);
                return UserStatusResult.notFound(username);
            }
            
        } catch (NamingException e) {
            log.error("LDAP search failed for user {}: {}", username, e.getMessage(), e);
            return UserStatusResult.error(username, e.getMessage());
        } finally {
            closeContext(context);
        }
    }

    /**
     * Check if LDAP is enabled
     */
    public boolean isEnabled() {
        return enabled;
    }

    // ==================== PRIVATE HELPER METHODS ====================

    private DirContext createContext() throws NamingException {
        Hashtable<String, String> env = new Hashtable<>();
        env.put(Context.INITIAL_CONTEXT_FACTORY, "com.sun.jndi.ldap.LdapCtxFactory");
        env.put(Context.PROVIDER_URL, ldapUrl);
        env.put(Context.SECURITY_AUTHENTICATION, "simple");
        env.put(Context.SECURITY_PRINCIPAL, bindDn);
        env.put(Context.SECURITY_CREDENTIALS, bindPassword);
        env.put("com.sun.jndi.ldap.connect.timeout", String.valueOf(timeout));
        
        return new InitialDirContext(env);
    }

    private void closeContext(DirContext context) {
        if (context != null) {
            try {
                context.close();
            } catch (NamingException e) {
                log.warn("Error closing LDAP context: {}", e.getMessage());
            }
        }
    }

    private UserStatusResult parseUserResult(SearchResult result) throws NamingException {
        Attributes attrs = result.getAttributes();
        
        return UserStatusResult.builder()
                .found(true)
                .username(getAttributeValue(attrs, "sAMAccountName"))
                .displayName(getAttributeValue(attrs, "displayName"))
                .email(getAttributeValue(attrs, "mail"))
                .department(getAttributeValue(attrs, "department"))
                .title(getAttributeValue(attrs, "title"))
                .distinguishedName(result.getNameInNamespace())
                .userAccountControl(getAttributeValue(attrs, "userAccountControl"))
                .lockoutTime(getAttributeValue(attrs, "lockoutTime"))
                .passwordLastSet(getAttributeValue(attrs, "pwdLastSet"))
                .build();
    }

    private String getAttributeValue(Attributes attrs, String attrName) throws NamingException {
        Attribute attr = attrs.get(attrName);
        if (attr != null && attr.get() != null) {
            return attr.get().toString();
        }
        return null;
    }

    private String escapeLdapFilter(String input) {
        // Escape special characters in LDAP filter
        return input
                .replace("\\", "\\5c")
                .replace("*", "\\2a")
                .replace("(", "\\28")
                .replace(")", "\\29")
                .replace("\u0000", "\\00");
    }

    private UserStatusResult createDummyStatus(String username) {
        // Return dummy data when LDAP is disabled (for testing)
        return UserStatusResult.builder()
                .found(true)
                .username(username)
                .displayName("Test User: " + username)
                .email(username + "@vegaops.local")
                .department("IT")
                .title("Staff")
                .build();
    }
}
