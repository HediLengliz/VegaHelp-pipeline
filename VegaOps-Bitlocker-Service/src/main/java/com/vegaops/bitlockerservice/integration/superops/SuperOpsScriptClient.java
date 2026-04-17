package com.vegaops.bitlockerservice.integration.superops;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionRequest;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * SuperOps script execution client for enable/disable BitLocker operations.
 * Uses the SuperOps MSP GraphQL API mutation {@code runScriptOnAsset}.
 * Endpoint: {@code POST https://api.superops.ai/msp}
 */
@Component
@Slf4j
public class SuperOpsScriptClient {

    private final SuperOpsConfig config;
    private final WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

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

    /** Execute a PowerShell script on a remote asset via SuperOps MSP GraphQL API. */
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

            // Build scriptArguments as list of {name, value} objects
            List<Map<String, String>> scriptArgs = new ArrayList<>();
            if (request.getParameters() != null) {
                request.getParameters().forEach((k, v) ->
                        scriptArgs.add(Map.of("name", k, "value", v)));
            }

            Map<String, Object> variables = Map.of(
                    "input", Map.of(
                            "assetId", targetAssetId,
                            "scriptId", request.getScriptId(),
                            "scriptArguments", scriptArgs
                    )
            );

            Map<String, Object> payload = Map.of(
                    "query", "mutation($input: RunScriptInput!) { runScriptOnAsset(input: $input) { actionConfigId script scriptArguments addedBy } }",
                    "variables", variables
            );

            String body = objectMapper.writeValueAsString(payload);

            log.info("Executing SuperOps script {} on asset {}", request.getScriptId(), targetAssetId);

            String responseBody = webClient.post()
                    .header("Authorization", "Bearer " + config.getApiKey())
                    .header("CustomerSubDomain", config.getSubdomain())
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(config.getTimeout()))
                    .block();

            log.debug("SuperOps response: {}", responseBody);

            if (responseBody != null && responseBody.contains("\"actionConfigId\"")) {
                String actionConfigId = extractJsonField(responseBody, "actionConfigId");
                return ScriptExecutionResponse.builder()
                        .success(true)
                        .activityId(actionConfigId)
                        .status("PENDING")
                        .build();
            } else {
                log.warn("SuperOps script execution returned no actionConfigId: {}", responseBody);
                return ScriptExecutionResponse.builder()
                        .success(false)
                        .errorMessage("Script execution failed — check SuperOps script ID and asset ID")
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

    /** Retrieve BitLocker recovery keys by executing a script on the Domain Controller. */
    public ScriptExecutionResponse getBitLockerKey(String computerName) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getGetBitlockerKey())
                .assetId(config.getDcAssetId())
                .parameters(Map.of("ComputerName", computerName))
                .build());
    }

    /** Get live BitLocker encryption status from a remote machine. */
    public ScriptExecutionResponse getBitLockerStatus(String computerName, String assetId) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getGetBitlockerStatus())
                .assetId(assetId != null ? assetId : config.getDcAssetId())
                .parameters(Map.of("ComputerName", computerName))
                .build());
    }

    /** Enable BitLocker on a remote machine via SuperOps script execution. */
    public ScriptExecutionResponse enableBitLocker(String computerName, String driveLetter) {
        return executeScript(ScriptExecutionRequest.builder()
                .scriptId(config.getScripts().getEnableBitlocker())
                .assetId(config.getDcAssetId())
                .parameters(Map.of(
                        "ComputerName", computerName,
                        "DriveLetter", driveLetter != null ? driveLetter : "C:"))
                .build());
    }

    /** Disable BitLocker on a remote machine via SuperOps script execution. */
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
