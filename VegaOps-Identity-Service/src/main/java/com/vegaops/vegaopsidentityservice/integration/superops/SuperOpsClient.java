package com.vegaops.vegaopsidentityservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionRequest;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionResponse;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.UserStatusResult;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Component
@Slf4j
public class SuperOpsClient {
    @Value("${integration.superops.enabled:false}")
    private boolean enabled;

    @Value("${integration.superops.api-url:https://api.superops.ai/graphql}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.org-id:}")
    private String orgId;

    @Value("${integration.superops.dc-asset-id:}")
    private String domainControllerAssetId;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    @Value("${integration.superops.scripts.unlock-account:}")
    private String unlockAccountScriptId;

    @Value("${integration.superops.scripts.get-user-status:}")
    private String getUserStatusScriptId;

    @Value("${integration.superops.scripts.reset-password:}")
    private String resetPasswordScriptId;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        if (enabled && !apiKey.isEmpty()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .defaultHeader("X-Org-Id", orgId)
                    .build();
            log.info("SuperOps client initialized successfully");
        } else {
            log.warn("SuperOps client is disabled or not configured");
        }
    }
     //Unlock AD account via SuperOps RMM
    public boolean unlockAccount(String username) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating unlock for: {}", username);
            return true;
        }

        try {
            log.info("Unlocking AD account via SuperOps: {}", username);

            Map<String, String> parameters = new HashMap<>();
            parameters.put("Username", username);

            ScriptExecutionResponse response = executeScript(
                    unlockAccountScriptId,
                    domainControllerAssetId,
                    parameters
            );

            boolean success = response != null &&
                    response.getExitCode() == 0 &&
                    response.getOutput().contains("SUCCESS");

            if (success) {
                log.info("Account unlocked successfully: {}", username);
            } else {
                log.error("Failed to unlock account: {}, output: {}",
                        username, response != null ? response.getOutput() : "null");
            }

            return success;

        } catch (Exception e) {
            log.error("Error unlocking account {}: {}", username, e.getMessage());
            return false;
        }
    }

    //Get AD user status via SuperOps
    public UserStatusResult getUserStatus(String username) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, returning mock status for: {}", username);
            return UserStatusResult.builder()
                    .username(username)
                    .found(true)
                    .locked(false)
                    .enabled(true)
                    .build();
        }

        try {
            log.info("Getting AD user status via SuperOps: {}", username);

            Map<String, String> parameters = new HashMap<>();
            parameters.put("Username", username);

            ScriptExecutionResponse response = executeScript(
                    getUserStatusScriptId,
                    domainControllerAssetId,
                    parameters
            );

            if (response != null && response.getExitCode() == 0) {
                // Parse JSON output from PowerShell
                JsonNode json = objectMapper.readTree(response.getOutput());

                return UserStatusResult.builder()
                        .username(json.path("username").asText())
                        .displayName(json.path("displayName").asText())
                        .email(json.path("email").asText())
                        .enabled(json.path("enabled").asBoolean())
                        .locked(json.path("lockedOut").asBoolean())
                        .passwordExpired(json.path("passwordExpired").asBoolean())
                        .department(json.path("department").asText())
                        .title(json.path("title").asText())
                        .objectGuid(json.path("objectGuid").asText())
                        .found(true)
                        .build();
            }

            return UserStatusResult.builder()
                    .username(username)
                    .found(false)
                    .build();

        } catch (Exception e) {
            log.error("Error getting user status {}: {}", username, e.getMessage());
            return UserStatusResult.builder()
                    .username(username)
                    .found(false)
                    .error(e.getMessage())
                    .build();
        }
    }

    //Reset AD password via SuperOps
    public boolean resetPassword(String username, String newPassword, boolean mustChangeOnLogin) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating password reset for: {}", username);
            return true;
        }

        try {
            log.info("Resetting AD password via SuperOps: {}", username);

            Map<String, String> parameters = new HashMap<>();
            parameters.put("Username", username);
            parameters.put("NewPassword", newPassword);
            parameters.put("MustChange", String.valueOf(mustChangeOnLogin));

            ScriptExecutionResponse response = executeScript(
                    resetPasswordScriptId,
                    domainControllerAssetId,
                    parameters
            );

            boolean success = response != null &&
                    response.getExitCode() == 0 &&
                    response.getOutput().contains("SUCCESS");

            if (success) {
                log.info("Password reset successfully: {}", username);
            } else {
                log.error("Failed to reset password: {}, output: {}",
                        username, response != null ? response.getOutput() : "null");
            }

            return success;

        } catch (Exception e) {
            log.error("Error resetting password {}: {}", username, e.getMessage());
            return false;
        }
    }
    //Execute script via SuperOps GraphQL API
    private ScriptExecutionResponse executeScript(String scriptId, String assetId, Map<String, String> parameters) {
        String mutation = buildExecuteScriptMutation(scriptId, assetId, parameters);

        try {
            String response = webClient.post()
                    .bodyValue(Map.of("query", mutation))
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            return parseExecutionResponse(response);

        } catch (Exception e) {
            log.error("Script execution failed: {}", e.getMessage());
            return null;
        }
    }


    //Build GraphQL mutation for script execution
    private String buildExecuteScriptMutation(String scriptId, String assetId, Map<String, String> parameters) {
        StringBuilder paramsJson = new StringBuilder("[");
        int i = 0;
        for (Map.Entry<String, String> entry : parameters.entrySet()) {
            if (i > 0) paramsJson.append(",");
            paramsJson.append(String.format("{\"name\":\"%s\",\"value\":\"%s\"}",
                    entry.getKey(), entry.getValue()));
            i++;
        }
        paramsJson.append("]");

        return String.format("""
            mutation {
                executeScript(input: {
                    scriptId: "%s"
                    assetIds: ["%s"]
                    parameters: %s
                    waitForCompletion: true
                    timeoutSeconds: %d
                }) {
                    executionId
                    status
                    results {
                        assetId
                        exitCode
                        output
                        error
                    }
                }
            }
            """, scriptId, assetId, paramsJson.toString(), timeoutSeconds);
    }


    //Parse GraphQL response
    private ScriptExecutionResponse parseExecutionResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);
            JsonNode result = root.path("data").path("executeScript").path("results").get(0);

            if (result != null) {
                return ScriptExecutionResponse.builder()
                        .executionId(root.path("data").path("executeScript").path("executionId").asText())
                        .status(root.path("data").path("executeScript").path("status").asText())
                        .exitCode(result.path("exitCode").asInt())
                        .output(result.path("output").asText())
                        .error(result.path("error").asText())
                        .build();
            }
        } catch (Exception e) {
            log.error("Failed to parse execution response: {}", e.getMessage());
        }
        return null;
    }

    private boolean isEnabled() {
        return enabled && webClient != null;
    }
}
