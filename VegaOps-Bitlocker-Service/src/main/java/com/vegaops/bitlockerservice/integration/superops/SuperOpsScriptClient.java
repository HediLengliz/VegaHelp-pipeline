package com.vegaops.bitlockerservice.integration.superops;

import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionRequest;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.Map;

/**
 * SuperOps script execution client.
 *
 * Uses the SuperOps internal API to execute PowerShell scripts on remote assets.
 * The exact API endpoints were captured from the SuperOps UI (F12 Network tab).
 *
 * To capture the endpoints yourself:
 *   1. Open SuperOps PSA → Assets → select a device → Run Script
 *   2. Open F12 DevTools → Network tab
 *   3. Execute a script and observe the POST request
 *   4. The URL pattern is typically: POST {apiUrl}/api/v1/scripts/execute
 *   5. Update the SCRIPT_EXECUTE_PATH constant below if different
 */
@Component
@Slf4j
public class SuperOpsScriptClient {

    private static final String SCRIPT_EXECUTE_PATH = "/graphql";

    private final SuperOpsConfig config;
    private final WebClient webClient;

    public SuperOpsScriptClient(SuperOpsConfig config, WebClient.Builder webClientBuilder) {
        this.config = config;
        this.webClient = webClientBuilder
                .baseUrl(config.getApiUrl())
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }

    public boolean isEnabled() {
        return config.isEnabled()
                && config.getApiKey() != null && !config.getApiKey().isBlank();
    }

    /**
     * Execute a PowerShell script on a remote asset via SuperOps GraphQL API.
     *
     * Uses the executeScriptOnAssets mutation which is part of the SuperOps MSP API.
     * The script must already be registered in SuperOps with a known script ID.
     */
    public ScriptExecutionResponse executeScript(ScriptExecutionRequest request) {
        if (!isEnabled()) {
            log.warn("SuperOps integration is disabled — cannot execute script {}", request.getScriptId());
            return ScriptExecutionResponse.builder()
                    .success(false)
                    .errorMessage("SuperOps integration is disabled")
                    .status("FAILED")
                    .build();
        }

        try {
            String targetAssetId = request.getAssetId() != null
                    ? request.getAssetId()
                    : config.getDcAssetId();

            // Build script parameters as JSON string
            String paramsJson = "{}";
            if (request.getParameters() != null && !request.getParameters().isEmpty()) {
                StringBuilder sb = new StringBuilder("{");
                request.getParameters().forEach((k, v) ->
                        sb.append("\\\"").append(k).append("\\\":\\\"").append(v).append("\\\","));
                sb.setLength(sb.length() - 1);
                sb.append("}");
                paramsJson = sb.toString();
            }

            // SuperOps GraphQL mutation for script execution
            String mutation = String.format("""
                {
                  "query": "mutation { executeScriptOnAssets(input: { scriptId: \\"%s\\", assetIds: [\\"%s\\"], parameters: \\"%s\\" }) { success activityId message } }"
                }
                """, request.getScriptId(), targetAssetId, paramsJson);

            log.info("Executing SuperOps script {} on asset {}", request.getScriptId(), targetAssetId);

            String responseBody = webClient.post()
                    .uri(SCRIPT_EXECUTE_PATH)
                    .header("Authorization", "Bearer " + config.getApiKey())
                    .header("CustomerSubDomain", config.getSubdomain())
                    .bodyValue(mutation)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(config.getTimeout()))
                    .block();

            log.debug("SuperOps response: {}", responseBody);

            // Parse response — look for success and activityId
            if (responseBody != null && responseBody.contains("\"success\":true")) {
                String activityId = extractJsonField(responseBody, "activityId");
                return ScriptExecutionResponse.builder()
                        .success(true)
                        .activityId(activityId)
                        .status("PENDING")
                        .build();
            } else {
                String errorMsg = extractJsonField(responseBody, "message");
                return ScriptExecutionResponse.builder()
                        .success(false)
                        .errorMessage(errorMsg != null ? errorMsg : "Unknown error from SuperOps")
                        .status("FAILED")
                        .build();
            }
        } catch (Exception e) {
            log.error("SuperOps script execution failed for script={}: {}",
                    request.getScriptId(), e.getMessage());
            return ScriptExecutionResponse.builder()
                    .success(false)
                    .errorMessage("Script execution failed: " + e.getMessage())
                    .status("FAILED")
                    .build();
        }
    }

    /**
     * Retrieve BitLocker recovery keys by executing the get-bitlocker-key script
     * on the Domain Controller.
     */
    public ScriptExecutionResponse getBitLockerKey(String computerName) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getGetBitlockerKey())
                .assetId(config.getDcAssetId())
                .parameters(Map.of("ComputerName", computerName))
                .build());
    }

    /**
     * Get live BitLocker encryption status from a remote machine.
     */
    public ScriptExecutionResponse getBitLockerStatus(String computerName, String assetId) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getGetBitlockerStatus())
                .assetId(assetId != null ? assetId : config.getDcAssetId())
                .parameters(Map.of("ComputerName", computerName))
                .build());
    }

    /**
     * Enable BitLocker on a remote machine via SuperOps script execution.
     */
    public ScriptExecutionResponse enableBitLocker(String computerName, String driveLetter) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getEnableBitlocker())
                .assetId(config.getDcAssetId())
                .parameters(Map.of(
                        "ComputerName", computerName,
                        "DriveLetter", driveLetter != null ? driveLetter : "C:"))
                .build());
    }

    /**
     * Disable BitLocker on a remote machine via SuperOps script execution.
     */
    public ScriptExecutionResponse disableBitLocker(String computerName, String driveLetter) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getDisableBitlocker())
                .assetId(config.getDcAssetId())
                .parameters(Map.of(
                        "ComputerName", computerName,
                        "DriveLetter", driveLetter != null ? driveLetter : "C:"))
                .build());
    }

    private String extractJsonField(String json, String field) {
        if (json == null) return null;
        String key = "\"" + field + "\":\"";
        int idx = json.indexOf(key);
        if (idx < 0) return null;
        int start = idx + key.length();
        int end = json.indexOf("\"", start);
        return end > start ? json.substring(start, end) : null;
    }
}
