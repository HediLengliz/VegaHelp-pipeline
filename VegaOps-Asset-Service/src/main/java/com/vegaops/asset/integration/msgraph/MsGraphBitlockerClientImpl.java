package com.vegaops.asset.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.models.BitlockerRecoveryKey;
import com.microsoft.graph.requests.GraphServiceClient;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Retrieves BitLocker recovery keys from Azure AD via Microsoft Graph.
 *
 * Required Azure AD application permissions (application type, not delegated):
 *   - BitLockerKey.Read.All  — to list and read recovery keys
 *   - Directory.Read.All     — to resolve device display names to Azure AD device IDs
 */
@Component
@Slf4j
public class MsGraphBitlockerClientImpl implements MsGraphBitlockerClient {

    private GraphServiceClient<okhttp3.Request> graphClient;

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
            log.warn("MS Graph BitLocker client is disabled or not configured");
            return;
        }
        try {
            ClientSecretCredential credential = new ClientSecretCredentialBuilder()
                    .tenantId(tenantId)
                    .clientId(clientId)
                    .clientSecret(clientSecret)
                    .build();

            TokenCredentialAuthProvider authProvider = new TokenCredentialAuthProvider(
                    List.of("https://graph.microsoft.com/.default"), credential);

            graphClient = GraphServiceClient.builder()
                    .authenticationProvider(authProvider)
                    .buildClient();

            log.info("MS Graph BitLocker client initialised for Asset Service");
        } catch (Exception e) {
            log.error("Failed to initialise MS Graph BitLocker client: {}", e.getMessage());
        }
    }

    @Override
    public List<MsGraphBitlockerKey> findRecoveryKeysByDeviceId(String azureAdDeviceId) {
        if (!isEnabled()) {
            log.debug("MS Graph BitLocker client not enabled; skipping lookup for deviceId={}", azureAdDeviceId);
            return Collections.emptyList();
        }
        try {
            var page = graphClient.informationProtection().bitlocker().recoveryKeys()
                    .buildRequest()
                    .filter("deviceId eq '" + azureAdDeviceId + "'")
                    .select("id,deviceId,createdDateTime")
                    .get();

            if (page == null || page.getCurrentPage() == null) {
                return Collections.emptyList();
            }

            return page.getCurrentPage().stream()
                    .map(this::toDto)
                    .collect(Collectors.toList());

        } catch (Exception e) {
            log.error("Failed to find BitLocker recovery keys for deviceId={}: {}", azureAdDeviceId, e.getMessage());
            return Collections.emptyList();
        }
    }

    @Override
    public String getRecoveryKey(String keyId) {
        if (!isEnabled()) {
            return null;
        }
        try {
            BitlockerRecoveryKey key = graphClient.informationProtection().bitlocker().recoveryKeys(keyId)
                    .buildRequest()
                    .select("key")
                    .get();
            return key != null ? key.key : null;
        } catch (Exception e) {
            log.error("Failed to retrieve BitLocker recovery key id={}: {}", keyId, e.getMessage());
            return null;
        }
    }

    @Override
    public boolean isEnabled() {
        return enabled && graphClient != null;
    }

    private MsGraphBitlockerKey toDto(BitlockerRecoveryKey key) {
        return MsGraphBitlockerKey.builder()
                .id(key.id)
                .deviceId(key.deviceId)
                .createdDateTime(key.createdDateTime != null ? key.createdDateTime.toString() : null)
                .build();
    }
}
