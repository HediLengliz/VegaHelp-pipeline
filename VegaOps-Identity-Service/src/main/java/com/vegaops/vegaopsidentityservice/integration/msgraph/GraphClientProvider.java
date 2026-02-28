package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.azure.core.credential.TokenRequestContext;
import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.requests.GraphServiceClient;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;

// Provides a singleton GraphServiceClient instance for making Microsoft Graph API calls.
@Component
@Slf4j
public class GraphClientProvider {

    private GraphServiceClient<okhttp3.Request> client;
    private ClientSecretCredential credential;
    private boolean clientReady = false;

    @Value("${integration.msgraph.tenant-id:}")
    private String tenantId;

    @Value("${integration.msgraph.client-id:}")
    private String clientId;

    @Value("${integration.msgraph.client-secret:}")
    private String clientSecret;

    @Value("${integration.msgraph.enabled:false}")
    private boolean enabled;

    @PostConstruct
    public void init() {
        if (!enabled || tenantId.isBlank() || clientId.isBlank() || clientSecret.isBlank()) {
            log.warn("Microsoft Graph client is disabled or not fully configured");
            return;
        }
        try {
            credential = new ClientSecretCredentialBuilder()
                    .tenantId(tenantId)
                    .clientId(clientId)
                    .clientSecret(clientSecret)
                    .build();

            List<String> scopes = List.of("https://graph.microsoft.com/.default");
            TokenCredentialAuthProvider authProvider =
                    new TokenCredentialAuthProvider(scopes, credential);

            client = GraphServiceClient.builder()
                    .authenticationProvider(authProvider)
                    .buildClient();

            clientReady = true;
            log.info("Microsoft Graph client initialised successfully");
        } catch (Exception e) {
            log.error("Failed to initialise Microsoft Graph client: {}", e.getMessage());
        }
    }

    // For direct Graph API calls when needed (e.g. for operations not covered by MicrosoftGraphClient).
    public GraphServiceClient<okhttp3.Request> getClient() {
        return client;
    }

    //Indicates whether the Graph client is ready to use (i.e. enabled and initialized successfully).
    public boolean isReady() {
        return enabled && clientReady && client != null;
    }

    // For operations that need to call Graph directly (e.g. via WebClient) and require an access token.
    public String getAccessToken() {
        if (credential == null) return null;
        try {
            TokenRequestContext ctx = new TokenRequestContext()
                    .addScopes("https://graph.microsoft.com/.default");
            return credential.getToken(ctx).block().getToken();
        } catch (Exception e) {
            log.error("Failed to acquire MS Graph access token: {}", e.getMessage());
            return null;
        }
    }
}
