package com.vegaops.bitlockerservice.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.models.BitlockerRecoveryKey;
import com.microsoft.graph.models.Device;
import com.microsoft.graph.requests.GraphServiceClient;
import com.vegaops.bitlockerservice.integration.identity.IdentityServiceClient;
import com.vegaops.bitlockerservice.integration.identity.IdentityServiceClient.CompanyAzureCredentials;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Retrieves BitLocker recovery keys stored in Azure AD via Microsoft Graph.
 *
 * Required Azure AD application permissions:
 *   - BitLockerKey.Read.All  — list and read recovery keys
 *   - Device.Read.All        — resolve computer name to Azure AD device ID
 */
@Component
@Slf4j
public class MsGraphBitlockerClient {

    private final IdentityServiceClient identityServiceClient;
    private GraphServiceClient<okhttp3.Request> graphClient;

    /** Cache per-company Graph clients to avoid rebuilding on every call */
    private final ConcurrentHashMap<String, GraphServiceClient<okhttp3.Request>> companyClients = new ConcurrentHashMap<>();

    public MsGraphBitlockerClient(IdentityServiceClient identityServiceClient) {
        this.identityServiceClient = identityServiceClient;
    }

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

            log.info("MS Graph BitLocker client initialised for Bitlocker-Service");
        } catch (Exception e) {
            log.error("Failed to initialise MS Graph BitLocker client: {}", e.getMessage());
        }
    }

    /**
     * Retrieves BitLocker recovery keys for a computer by name.
     * Resolves the device name to an Azure AD device ID first, then queries
     * {@code informationProtection/bitlocker/recoveryKeys}.
     */
    public List<RecoveryKeyResult> getRecoveryKeys(String computerName) {
        if (!isEnabled()) {
            log.warn("MS Graph not enabled — returning empty result for computer={}", computerName);
            return Collections.emptyList();
        }

        try {
            String deviceId = resolveDeviceId(computerName);
            if (deviceId == null) {
                log.warn("Device not found in Azure AD: {}", computerName);
                return Collections.emptyList();
            }

            var page = graphClient.informationProtection().bitlocker().recoveryKeys()
                    .buildRequest()
                    .filter("deviceId eq '" + deviceId + "'")
                    .select("id,deviceId,createdDateTime")
                    .get();

            if (page == null || page.getCurrentPage() == null) {
                return Collections.emptyList();
            }

            List<RecoveryKeyResult> results = new ArrayList<>();
            for (BitlockerRecoveryKey meta : page.getCurrentPage()) {
                String keyValue = fetchKeyValue(meta.id);
                results.add(new RecoveryKeyResult(meta.id, keyValue,
                        meta.createdDateTime != null ? meta.createdDateTime.toString() : null));
            }
            return results;

        } catch (Exception e) {
            log.error("Failed to retrieve BitLocker keys for computer={}: {}", computerName, e.getMessage());
            return Collections.emptyList();
        }
    }

    public boolean isEnabled() {
        return enabled && graphClient != null;
    }

    /**
     * Query device encryption status via MS Graph / Intune.
     * Requires DeviceManagementManagedDevices.Read.All permission.
     * Returns a map with encryptionState, isEncrypted, etc.
     */
    public java.util.Map<String, Object> getEncryptionStatus(String computerName) {
        if (!isEnabled()) return java.util.Map.of("success", false, "error", "MS Graph not enabled");
        try {
            String deviceId = resolveDeviceId(computerName);
            if (deviceId == null) {
                return java.util.Map.of("success", false, "error", "Device not found in Azure AD");
            }

            // Query managed device encryption state via Intune
            // This requires the device to be enrolled in Intune
            var managedDevices = graphClient.deviceManagement().managedDevices()
                    .buildRequest()
                    .filter("deviceName eq '" + computerName + "'")
                    .select("id,deviceName,isEncrypted,complianceState")
                    .top(1)
                    .get();

            if (managedDevices != null && managedDevices.getCurrentPage() != null
                    && !managedDevices.getCurrentPage().isEmpty()) {
                var device = managedDevices.getCurrentPage().get(0);
                return java.util.Map.of(
                        "success", true,
                        "source", "MS-Graph-Intune",
                        "computerName", computerName,
                        "isEncrypted", device.isEncrypted != null ? device.isEncrypted : false,
                        "complianceState", device.complianceState != null ? device.complianceState.name() : "unknown"
                );
            }
            return java.util.Map.of("success", false, "error", "Device not enrolled in Intune");
        } catch (Exception e) {
            log.warn("Intune encryption status check failed for {}: {}", computerName, e.getMessage());
            return java.util.Map.of("success", false, "error", e.getMessage());
        }
    }

    /**
     * Trigger BitLocker encryption via Intune device action.
     * Requires DeviceManagementManagedDevices.ReadWrite.All permission.
     * Note: This uses the rotateBitLockerKeys action; actual enable/disable
     * is typically managed through Intune compliance/configuration policies.
     */
    public boolean triggerBitLockerAction(String computerName, String action) {
        if (!isEnabled()) {
            log.warn("MS Graph not enabled — cannot {} BitLocker for {}", action, computerName);
            return false;
        }
        try {
            // Resolve managed device ID via Intune
            var managedDevices = graphClient.deviceManagement().managedDevices()
                    .buildRequest()
                    .filter("deviceName eq '" + computerName + "'")
                    .select("id,deviceName")
                    .top(1)
                    .get();

            if (managedDevices == null || managedDevices.getCurrentPage() == null
                    || managedDevices.getCurrentPage().isEmpty()) {
                log.warn("Device {} not found in Intune — cannot {} BitLocker", computerName, action);
                return false;
            }

            String managedDeviceId = managedDevices.getCurrentPage().get(0).id;

            if ("enable".equals(action)) {
                // rotateBitLockerKeys() is not available in the currently pinned Graph SDK.
                // Keep this path non-fatal and rely on SuperOps/policy-driven enablement.
                log.warn("Intune BitLocker key rotation action is unsupported by current Graph SDK for {}", computerName);
                return false;
            }

            log.warn("Intune does not support direct BitLocker {} — use SuperOps fallback", action);
            return false;
        } catch (Exception e) {
            log.error("Intune BitLocker {} failed for {}: {}", action, computerName, e.getMessage());
            return false;
        }
    }

    // ─── Per-company operations ─────────────────────────────────────────────────

    /**
     * Get recovery keys for a machine using a specific company's Azure AD tenant.
     */
    public List<RecoveryKeyResult> getRecoveryKeysForCompany(String computerName, String companyId) {
        GraphServiceClient<okhttp3.Request> client = getOrCreateCompanyClient(companyId);
        if (client == null) return Collections.emptyList();

        try {
            String deviceId = resolveDeviceId(client, computerName);
            if (deviceId == null) {
                log.debug("Device {} not found in company {} Azure AD", computerName, companyId);
                return Collections.emptyList();
            }

            var page = client.informationProtection().bitlocker().recoveryKeys()
                    .buildRequest()
                    .filter("deviceId eq '" + deviceId + "'")
                    .select("id,deviceId,createdDateTime")
                    .get();

            if (page == null || page.getCurrentPage() == null) return Collections.emptyList();

            List<RecoveryKeyResult> results = new ArrayList<>();
            for (BitlockerRecoveryKey meta : page.getCurrentPage()) {
                String keyValue = fetchKeyValue(client, meta.id);
                results.add(new RecoveryKeyResult(meta.id, keyValue,
                        meta.createdDateTime != null ? meta.createdDateTime.toString() : null));
            }
            log.info("Found {} recovery keys for {} in company {} Azure AD", results.size(), computerName, companyId);
            return results;

        } catch (Exception e) {
            log.error("Per-company key retrieval failed for {} (company {}): {}", computerName, companyId, e.getMessage());
            return Collections.emptyList();
        }
    }

    /**
     * Get Intune encryption status for a device in a specific company's tenant.
     */
    public java.util.Map<String, Object> getEncryptionStatusForCompany(String computerName, String companyId) {
        GraphServiceClient<okhttp3.Request> client = getOrCreateCompanyClient(companyId);
        if (client == null) return java.util.Map.of("success", false, "error", "No Azure AD credentials for company " + companyId);

        try {
            var managedDevices = client.deviceManagement().managedDevices()
                    .buildRequest()
                    .filter("deviceName eq '" + computerName + "'")
                    .select("id,deviceName,isEncrypted,complianceState")
                    .top(1)
                    .get();

            if (managedDevices != null && managedDevices.getCurrentPage() != null
                    && !managedDevices.getCurrentPage().isEmpty()) {
                var device = managedDevices.getCurrentPage().get(0);
                return java.util.Map.of(
                        "success", true,
                        "source", "MS-Graph-Intune",
                        "companyId", companyId,
                        "computerName", computerName,
                        "isEncrypted", device.isEncrypted != null ? device.isEncrypted : false,
                        "complianceState", device.complianceState != null ? device.complianceState.name() : "unknown"
                );
            }
            return java.util.Map.of("success", false, "error", "Device not enrolled in Intune for company " + companyId);
        } catch (Exception e) {
            log.warn("Per-company Intune status failed for {} (company {}): {}", computerName, companyId, e.getMessage());
            return java.util.Map.of("success", false, "error", e.getMessage());
        }
    }

    /**
     * Trigger a sync on the managed device in Intune for a specific company.
     * Forces the device to check in and apply pending policies (including BitLocker).
     */
    public boolean syncDeviceForCompany(String computerName, String companyId) {
        GraphServiceClient<okhttp3.Request> client = getOrCreateCompanyClient(companyId);
        if (client == null) return false;

        try {
            var managedDevices = client.deviceManagement().managedDevices()
                    .buildRequest()
                    .filter("deviceName eq '" + computerName + "'")
                    .select("id,deviceName")
                    .top(1)
                    .get();

            if (managedDevices == null || managedDevices.getCurrentPage() == null
                    || managedDevices.getCurrentPage().isEmpty()) {
                log.warn("Device {} not found in Intune for company {}", computerName, companyId);
                return false;
            }

            String managedDeviceId = managedDevices.getCurrentPage().get(0).id;
            client.deviceManagement().managedDevices(managedDeviceId)
                    .syncDevice()
                    .buildRequest()
                    .post();

            log.info("Triggered Intune sync for device {} (company {})", computerName, companyId);
            return true;
        } catch (Exception e) {
            log.error("Failed to sync device {} for company {}: {}", computerName, companyId, e.getMessage());
            return false;
        }
    }

    private GraphServiceClient<okhttp3.Request> getOrCreateCompanyClient(String companyId) {
        GraphServiceClient<okhttp3.Request> cached = companyClients.get(companyId);
        if (cached != null) return cached;

        CompanyAzureCredentials creds = identityServiceClient.getCompanyAzureCredentials(companyId);
        if (creds == null) {
            log.warn("No Azure AD credentials available for company {}", companyId);
            return null;
        }

        try {
            ClientSecretCredential credential = new ClientSecretCredentialBuilder()
                    .tenantId(creds.tenantId())
                    .clientId(creds.clientId())
                    .clientSecret(creds.clientSecret())
                    .build();

            TokenCredentialAuthProvider authProvider = new TokenCredentialAuthProvider(
                    List.of("https://graph.microsoft.com/.default"), credential);

            GraphServiceClient<okhttp3.Request> client = GraphServiceClient.builder()
                    .authenticationProvider(authProvider)
                    .buildClient();

            companyClients.put(companyId, client);
            log.info("Created MS Graph client for company {} (tenant {})", companyId, creds.tenantId());
            return client;
        } catch (Exception e) {
            log.error("Failed to create Graph client for company {}: {}", companyId, e.getMessage());
            return null;
        }
    }

    // ─── Private helpers ──────────────────────────────────────────────────────────

    private String resolveDeviceId(String computerName) {
        return resolveDeviceId(graphClient, computerName);
    }

    private String resolveDeviceId(GraphServiceClient<okhttp3.Request> client, String computerName) {
        try {
            var page = client.devices()
                    .buildRequest()
                    .filter("displayName eq '" + computerName + "'")
                    .select("id")
                    .top(1)
                    .get();

            if (page == null || page.getCurrentPage() == null || page.getCurrentPage().isEmpty()) {
                return null;
            }
            Device device = (Device) page.getCurrentPage().get(0);
            return device.id;
        } catch (Exception e) {
            log.error("Failed to resolve device ID for {}: {}", computerName, e.getMessage());
            return null;
        }
    }

    private String fetchKeyValue(String keyId) {
        return fetchKeyValue(graphClient, keyId);
    }

    private String fetchKeyValue(GraphServiceClient<okhttp3.Request> client, String keyId) {
        try {
            BitlockerRecoveryKey key = client.informationProtection().bitlocker().recoveryKeys(keyId)
                    .buildRequest()
                    .select("key")
                    .get();
            return key != null ? key.key : null;
        } catch (Exception e) {
            log.error("Failed to fetch key value for id={}: {}", keyId, e.getMessage());
            return null;
        }
    }

    // ─── Result record ────────────────────────────────────────────────────────────

    public record RecoveryKeyResult(String keyId, String recoveryPassword, String createdDate) {}
}
