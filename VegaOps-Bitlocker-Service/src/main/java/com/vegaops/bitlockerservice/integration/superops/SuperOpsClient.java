package com.vegaops.bitlockerservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

@Component
@Slf4j
public class SuperOpsClient {

    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/msp}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:vegaops}")
    private String subdomain;

    @Value("${integration.superops.dc-asset-id:6046864717111779328}")
    private String domainControllerAssetId;

    @Value("${integration.superops.timeout:120}")
    private int timeoutSeconds;

    @Value("${integration.superops.scripts.get-bitlocker-key:}")
    private String getBitLockerKeyScriptId;

    @Value("${integration.superops.scripts.get-bitlocker-status:}")
    private String getBitLockerStatusScriptId;

    @Value("${integration.superops.scripts.enable-bitlocker:}")
    private String enableBitLockerScriptId;

    @Value("${integration.superops.scripts.disable-bitlocker:}")
    private String disableBitLockerScriptId;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        if (enabled && apiKey != null && !apiKey.isEmpty()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("CustomerSubDomain", subdomain)
                    .build();
            log.info("SuperOps client initialized for BitLocker Service - Subdomain: {}, DC Asset: {}",
                    subdomain, domainControllerAssetId);
        } else {
            log.warn("SuperOps client is disabled or not configured (enabled={}, apiKey={})",
                    enabled, apiKey != null && !apiKey.isEmpty() ? "set" : "not set");
        }
    }

    public ScriptExecutionResponse getBitLockerKeys(String computerName) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, returning mock BitLocker response for: {}", computerName);
            return ScriptExecutionResponse.builder()
                    .status("SUCCESS")
                    .exitCode(0)
                    .output("{\"success\":true,\"computerName\":\"" + computerName
                            + "\",\"keysFound\":0,\"message\":\"SuperOps disabled - mock response\"}")
                    .build();
        }

        if (getBitLockerKeyScriptId == null || getBitLockerKeyScriptId.isEmpty()) {
            log.error("BitLocker script ID not configured");
            return ScriptExecutionResponse.builder()
                    .status("FAILED")
                    .exitCode(-1)
                    .error("BitLocker script ID not configured in SuperOps settings")
                    .build();
        }

        try {
            log.info("Retrieving BitLocker keys via SuperOps for computer: {}", computerName);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "ComputerName", "value", computerName));

            ScriptExecutionResponse response = executeScript(
                    getBitLockerKeyScriptId,
                    domainControllerAssetId,
                    parameters,
                    computerName);

            boolean success = isSuccessResponse(response);

            if (success) {
                log.info("BitLocker keys retrieved successfully for: {}", computerName);
            } else {
                log.error("Failed to retrieve BitLocker keys for: {}, response: {}", computerName, response);
            }

            return response;

        } catch (Exception e) {
            log.error("Error retrieving BitLocker keys for {}: {}", computerName, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    public ScriptExecutionResponse getBitLockerStatus(String computerName) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, returning mock status for: {}", computerName);
            return ScriptExecutionResponse.builder()
                    .status("SUCCESS").exitCode(0)
                    .output("{\"success\":true,\"computerName\":\"" + computerName
                            + "\",\"volumes\":[],\"message\":\"SuperOps disabled - mock response\"}")
                    .build();
        }

        if (getBitLockerStatusScriptId == null || getBitLockerStatusScriptId.isEmpty()) {
            log.error("BitLocker status script ID not configured");
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1)
                    .error("BitLocker status script ID not configured").build();
        }

        try {
            log.info("Getting BitLocker status via SuperOps for: {}", computerName);
            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "ComputerName", "value", computerName));

            return executeScript(getBitLockerStatusScriptId, domainControllerAssetId, parameters, computerName);
        } catch (Exception e) {
            log.error("Error getting BitLocker status for {}: {}", computerName, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    public ScriptExecutionResponse enableBitLocker(String computerName, String driveLetter) {
        if (!isEnabled()) {
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1).error("SuperOps not enabled").build();
        }

        if (enableBitLockerScriptId == null || enableBitLockerScriptId.isEmpty()) {
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1)
                    .error("Enable BitLocker script ID not configured").build();
        }

        try {
            log.info("Enabling BitLocker via SuperOps on {} drive {}", computerName, driveLetter);
            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "ComputerName", "value", computerName));
            parameters.add(Map.of("name", "DriveLetter", "value", driveLetter));

            return executeScript(enableBitLockerScriptId, domainControllerAssetId, parameters, computerName);
        } catch (Exception e) {
            log.error("Error enabling BitLocker on {}: {}", computerName, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    public ScriptExecutionResponse disableBitLocker(String computerName, String driveLetter) {
        if (!isEnabled()) {
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1).error("SuperOps not enabled").build();
        }

        if (disableBitLockerScriptId == null || disableBitLockerScriptId.isEmpty()) {
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1)
                    .error("Disable BitLocker script ID not configured").build();
        }

        try {
            log.info("Disabling BitLocker via SuperOps on {} drive {}", computerName, driveLetter);
            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "ComputerName", "value", computerName));
            parameters.add(Map.of("name", "DriveLetter", "value", driveLetter));

            return executeScript(disableBitLockerScriptId, domainControllerAssetId, parameters, computerName);
        } catch (Exception e) {
            log.error("Error disabling BitLocker on {}: {}", computerName, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    public boolean isSuccessResponse(ScriptExecutionResponse response) {
        if (response == null) {
            return false;
        }
        boolean exitCodeSuccess = response.getExitCode() == 0;
        String output = response.getOutput();
        boolean outputSuccess = output == null || output.isEmpty() || output.contains("SUCCESS");
        String error = response.getError();
        boolean noError = error == null || error.isEmpty();
        return exitCodeSuccess && outputSuccess && noError;
    }

    private ScriptExecutionResponse executeScript(String scriptId, String assetId,
            List<Map<String, String>> parameters, String context) {
        String finalScriptId = (scriptId == null || scriptId.isEmpty()) ? getBitLockerKeyScriptId : scriptId;

        String mutation = """
                mutation RunScript($args: JSON!) {
                    runScriptOnAsset(input: {
                        scriptId: "%s",
                        assetId: "%s",
                        scriptArguments: $args
                    }) {
                        actionConfigId
                    }
                }
                """.formatted(finalScriptId, assetId);

        Map<String, Object> body = Map.of(
                "query", mutation,
                "variables", Map.of("args", parameters));

        log.debug("Executing SuperOps GraphQL mutation: {}", body);

        try {
            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            log.debug("SuperOps response: {}", responseBody);

            ScriptExecutionResponse triggerResponse = parseExecutionResponse(responseBody);

            if (triggerResponse.getExecutionId() != null && triggerResponse.getStatus().equals("SUCCESS")) {
                return pollForResult(triggerResponse.getExecutionId(), assetId, finalScriptId, context);
            }

            return triggerResponse;
        } catch (Exception e) {
            log.error("Script execution failed: {}", e.getMessage(), e);
            return ScriptExecutionResponse.builder()
                    .status("FAILED")
                    .exitCode(-1)
                    .error(e.getMessage())
                    .build();
        }
    }

    private ScriptExecutionResponse pollForResult(String actionConfigId, String assetId,
            String scriptId, String context) {
        log.info("Polling for SuperOps script result (Asset: {}, Script: {}, Context: {})",
                assetId, scriptId, context);

        int attempts = 0;
        int maxAttempts = 15;

        while (attempts < maxAttempts) {
            try {
                Thread.sleep(2000);
                attempts++;

                String query = String.format("""
                        query {
                            getAssetActivity(input: {
                                assetId: "%s",
                                listInfo: { page: 1, pageSize: 20 }
                            }) {
                                activities {
                                    activityId
                                    activityType
                                    activityData
                                    createdTime
                                }
                            }
                        }
                        """, assetId);

                String responseBody = webClient.post()
                        .bodyValue(Map.of("query", query))
                        .retrieve()
                        .bodyToMono(String.class)
                        .block();

                JsonNode root = objectMapper.readTree(responseBody);
                JsonNode activities = root.path("data").path("getAssetActivity").path("activities");

                if (activities.isArray()) {
                    for (JsonNode activity : activities) {
                        JsonNode data = activity.path("activityData");
                        String type = activity.path("activityType").asText();
                        String activityId = activity.path("activityId").asText();

                        if ("RUN_SCRIPT_STATUS".equals(type) && data.path("scriptId").asText().equals(scriptId)) {
                            String status = data.path("status").asText();

                            String output = null;
                            Iterator<String> fieldNames = data.fieldNames();
                            while (fieldNames.hasNext()) {
                                String fieldName = fieldNames.next();
                                if (fieldName.equals("scriptId") || fieldName.equals("name")
                                        || fieldName.equals("status"))
                                    continue;
                                String val = data.path(fieldName).asText();
                                if (val != null && val.contains("{")) {
                                    output = val;
                                    log.info("Found output in field '{}': {}", fieldName, output);
                                    break;
                                }
                            }

                            if (status.equalsIgnoreCase("Success") || status.equalsIgnoreCase("Failure")) {
                                log.info("Script execution finished with status: {}", status);

                                // Return the output we found, or the raw activity data if no specific output
                                // field was identified
                                String finalOutput = output;
                                if (finalOutput == null) {
                                    // Try to find any field that looks like output/stdout/message
                                    if (data.has("output"))
                                        finalOutput = data.path("output").asText();
                                    else if (data.has("stdout"))
                                        finalOutput = data.path("stdout").asText();
                                    else if (data.has("message"))
                                        finalOutput = data.path("message").asText();
                                    // Fallback: just dump the whole data object as string if we can't find specific
                                    // output
                                    else
                                        finalOutput = data.toString();
                                }

                                return ScriptExecutionResponse.builder()
                                        .executionId(actionConfigId)
                                        .activityId(activityId)
                                        .status(status.toUpperCase())
                                        .output(finalOutput)
                                        .exitCode(status.equalsIgnoreCase("Success") ? 0 : 1)
                                        .build();
                            }
                        }
                    }
                }

                log.debug("Polling attempt {}/{}... No terminal result yet.", attempts, maxAttempts);

            } catch (Exception e) {
                log.warn("Error during SuperOps polling: {}", e.getMessage());
            }
        }

        log.warn("Polling timed out for script {}", scriptId);
        return ScriptExecutionResponse.builder()
                .executionId(actionConfigId)
                .status("PENDING")
                .exitCode(0)
                .error("Polling timed out - result may still appear in SuperOps dashboard")
                .build();
    }

    private ScriptExecutionResponse parseExecutionResponse(String response) {
        if (response == null || response.isEmpty()) {
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1).error("Empty response from SuperOps").build();
        }

        try {
            JsonNode root = objectMapper.readTree(response);

            JsonNode errors = root.path("errors");
            if (errors.isArray() && !errors.isEmpty()) {
                String errorMessage = errors.get(0).path("message").asText("Unknown error");
                return ScriptExecutionResponse.builder()
                        .status("FAILED").exitCode(-1).error(errorMessage).build();
            }

            JsonNode data = root.path("data");
            if (data.has("runScriptOnAsset")) {
                data = data.path("runScriptOnAsset");
            } else if (data.has("executeScript")) {
                data = data.path("executeScript");
            } else if (data.has("runScript")) {
                data = data.path("runScript");
            }

            String actionConfigId = data.path("actionConfigId").asText(null);
            if (actionConfigId != null && !actionConfigId.isEmpty()) {
                return ScriptExecutionResponse.builder()
                        .executionId(actionConfigId).status("SUCCESS").exitCode(0).build();
            }

            int exitCode = data.path("exitCode").asInt(-1);
            return ScriptExecutionResponse.builder()
                    .executionId(data.path("executionId").asText(null))
                    .status(data.path("status").asText("UNKNOWN"))
                    .output(data.path("output").asText(null))
                    .exitCode(exitCode)
                    .error(data.path("error").asText(null))
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse execution response: {}", e.getMessage());
            return ScriptExecutionResponse.builder()
                    .status("FAILED").exitCode(-1).error("Failed to parse response: " + e.getMessage()).build();
        }
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }
}
