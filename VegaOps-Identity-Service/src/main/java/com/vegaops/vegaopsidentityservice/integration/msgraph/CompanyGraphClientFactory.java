package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.models.User;
import com.microsoft.graph.requests.GraphServiceClient;
import com.vegaops.vegaopsidentityservice.domain.entity.Company;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Factory for creating temporary GraphServiceClient instances using
 * per-company Azure AD credentials. Used during company wizard to
 * fetch users from the client's own Azure AD tenant.
 */
@Component
@Slf4j
public class CompanyGraphClientFactory {

    /**
     * Test if the provided Azure AD credentials are valid by attempting
     * to list users. Returns true if the connection succeeds.
     */
    public boolean testConnection(String tenantId, String clientId, String clientSecret) {
        if (tenantId == null || clientId == null || clientSecret == null
                || tenantId.isBlank() || clientId.isBlank() || clientSecret.isBlank()) {
            return false;
        }
        try {
            GraphServiceClient<okhttp3.Request> client = buildClient(tenantId, clientId, clientSecret);
            // Try to list 1 user — if credentials are valid, this succeeds
            var page = client.users().buildRequest().top(1).select("id").get();
            return page != null;
        } catch (Exception e) {
            log.warn("Azure AD connection test failed for tenant {}: {}", tenantId, e.getMessage());
            return false;
        }
    }

    /**
     * Create a Graph client for a company using its stored Azure AD credentials.
     * Returns null if the company has no Azure AD credentials.
     */
    public GraphServiceClient<okhttp3.Request> createClientForCompany(Company company) {
        if (!hasAzureCredentials(company)) {
            return null;
        }
        return buildClient(company.getAzureTenantId(), company.getAzureClientId(), company.getAzureClientSecret());
    }

    /**
     * Fetch users from a company's Azure AD tenant.
     * Returns an empty list if credentials are missing or the call fails.
     */
    public List<User> listUsersForCompany(Company company) {
        if (!hasAzureCredentials(company)) {
            log.warn("Company {} has no Azure AD credentials — cannot fetch users", company.getId());
            return Collections.emptyList();
        }

        try {
            GraphServiceClient<okhttp3.Request> client = createClientForCompany(company);
            if (client == null) return Collections.emptyList();

            var page = client.users()
                    .buildRequest()
                    .select("id,displayName,mail,userPrincipalName,accountEnabled,"
                            + "department,jobTitle,onPremisesSamAccountName,onPremisesSyncEnabled")
                    .top(999)
                    .get();

            List<User> users = new ArrayList<>();
            if (page != null && page.getCurrentPage() != null) {
                users.addAll(page.getCurrentPage());
            }
            log.info("Fetched {} users from company {} Azure AD tenant",
                    users.size(), company.getDisplayName());
            return users;
        } catch (Exception e) {
            log.error("Failed to fetch users from company {} Azure AD: {}",
                    company.getId(), e.getMessage());
            return Collections.emptyList();
        }
    }

    public boolean hasAzureCredentials(Company company) {
        return company.getAzureTenantId() != null && !company.getAzureTenantId().isBlank()
                && company.getAzureClientId() != null && !company.getAzureClientId().isBlank()
                && company.getAzureClientSecret() != null && !company.getAzureClientSecret().isBlank();
    }

    private GraphServiceClient<okhttp3.Request> buildClient(String tenantId, String clientId, String clientSecret) {
        ClientSecretCredential credential = new ClientSecretCredentialBuilder()
                .tenantId(tenantId)
                .clientId(clientId)
                .clientSecret(clientSecret)
                .build();

        TokenCredentialAuthProvider authProvider = new TokenCredentialAuthProvider(
                List.of("https://graph.microsoft.com/.default"), credential);

        return GraphServiceClient.builder()
                .authenticationProvider(authProvider)
                .buildClient();
    }
}
