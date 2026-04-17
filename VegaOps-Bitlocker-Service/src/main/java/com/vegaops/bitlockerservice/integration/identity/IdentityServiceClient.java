package com.vegaops.bitlockerservice.integration.identity;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Internal client for fetching company Azure AD credentials from the Identity service.
 * Used by the BitLocker service to create per-company MS Graph clients for Intune operations.
 */
@Component
@Slf4j
public class IdentityServiceClient {

    private final WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /** Cache company credentials for 10 minutes to avoid repeated service calls */
    private final ConcurrentHashMap<String, CachedCredentials> credentialsCache = new ConcurrentHashMap<>();
    private static final long CACHE_TTL_MS = 10 * 60 * 1000;

    public IdentityServiceClient(
            WebClient.Builder webClientBuilder,
            @Value("${integration.identity.url:http://identity-service:8081}") String identityUrl) {
        this.webClient = webClientBuilder
                .baseUrl(identityUrl)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    /**
     * Fetch a company's Azure AD credentials (tenant ID, client ID, client secret).
     * Results are cached for 10 minutes.
     *
     * @param companyId the VegaOps company UUID
     * @return credentials, or null if company not found or has no Azure AD config
     */
    public CompanyAzureCredentials getCompanyAzureCredentials(String companyId) {
        if (companyId == null || companyId.isBlank()) return null;

        // Check cache
        CachedCredentials cached = credentialsCache.get(companyId);
        if (cached != null && !cached.isExpired()) {
            return cached.credentials;
        }

        try {
            String responseBody = webClient.get()
                    .uri("/identity/companies/{id}", companyId)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();

            if (responseBody == null) return null;

            JsonNode company = objectMapper.readTree(responseBody);

            String tenantId = textOrNull(company, "azureTenantId");
            String clientId = textOrNull(company, "azureClientId");
            String clientSecret = textOrNull(company, "azureClientSecret");

            if (tenantId == null || clientId == null || clientSecret == null) {
                log.debug("Company {} has no Azure AD credentials", companyId);
                return null;
            }

            CompanyAzureCredentials creds = new CompanyAzureCredentials(
                    companyId,
                    company.path("displayName").asText("Unknown"),
                    tenantId,
                    clientId,
                    clientSecret
            );

            credentialsCache.put(companyId, new CachedCredentials(creds));
            log.debug("Fetched Azure AD credentials for company {}", companyId);
            return creds;

        } catch (Exception e) {
            log.error("Failed to fetch company {} credentials: {}", companyId, e.getMessage());
            return null;
        }
    }

    public void evictCache(String companyId) {
        credentialsCache.remove(companyId);
    }

    public void clearCache() {
        credentialsCache.clear();
    }

    private String textOrNull(JsonNode node, String field) {
        JsonNode val = node.path(field);
        if (val.isMissingNode() || val.isNull() || val.asText().isBlank()) return null;
        return val.asText();
    }

    public record CompanyAzureCredentials(
            String companyId,
            String companyName,
            String tenantId,
            String clientId,
            String clientSecret
    ) {}

    private static class CachedCredentials {
        final CompanyAzureCredentials credentials;
        final long cachedAt;

        CachedCredentials(CompanyAzureCredentials credentials) {
            this.credentials = credentials;
            this.cachedAt = System.currentTimeMillis();
        }

        boolean isExpired() {
            return System.currentTimeMillis() - cachedAt > CACHE_TTL_MS;
        }
    }
}
