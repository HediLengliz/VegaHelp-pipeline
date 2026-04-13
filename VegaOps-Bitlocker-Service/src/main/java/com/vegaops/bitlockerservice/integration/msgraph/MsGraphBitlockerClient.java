package com.vegaops.bitlockerservice.integration.msgraph;

import com.azure.identity.ClientSecretCredential;
import com.azure.identity.ClientSecretCredentialBuilder;
import com.microsoft.graph.authentication.TokenCredentialAuthProvider;
import com.microsoft.graph.models.BitlockerRecoveryKey;
import com.microsoft.graph.models.Device;
import com.microsoft.graph.requests.GraphServiceClient;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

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

    // ─── Private helpers ──────────────────────────────────────────────────────────

    private String resolveDeviceId(String computerName) {
        try {
            var page = graphClient.devices()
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
        try {
            BitlockerRecoveryKey key = graphClient.informationProtection().bitlocker().recoveryKeys(keyId)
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
