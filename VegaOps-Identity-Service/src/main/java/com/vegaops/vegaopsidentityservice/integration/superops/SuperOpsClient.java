package com.vegaops.vegaopsidentityservice.integration.superops;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.vegaopsidentityservice.integration.ldap.UserStatusResult;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionRequest;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionResponse;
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

    @Value("${integration.superops.api-url:https://api.superops.ai/graphql}")
    private String apiUrl;

    @Value("${integration.superops.api-key:}")
    private String apiKey;

    @Value("${integration.superops.subdomain:vegaops}")
    private String subdomain;

    @Value("${integration.superops.dc-asset-id:6046864717111779328}")
    private String domainControllerAssetId;

    @Value("${integration.superops.timeout:60}")
    private int timeoutSeconds;

    @Value("${integration.superops.scripts.unlock-account:8609945810200002560}")
    private String unlockAccountScriptId;

    @Value("${integration.superops.scripts.get-user-status:8609941342137974784}")
    private String getUserStatusScriptId;

    @Value("${integration.superops.scripts.reset-password:8609945372419522560}")
    private String resetPasswordScriptId;

    @Value("${integration.superops.scripts.lock-account:8610191163310571520}")
    private String lockAccountScriptId;

    @Value("${integration.superops.scripts.create-user-ad:2151314743307689984}")
    private String createUserAdScriptId;

    @Value("${integration.superops.scripts.sync-user-ad:${SUPEROPS_SYNC_USER_SCRIPT_ID:}}")
    private String syncUserAdScriptId;

    private WebClient webClient;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostConstruct
    public void init() {
        if (enabled && !apiKey.isEmpty()) {
            this.webClient = WebClient.builder()
                    .baseUrl(apiUrl)
                    .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .defaultHeader("Authorization", "Bearer " + apiKey)
                    .build();
            log.info("SuperOps client initialized successfully");
        } else {
            log.warn("SuperOps client is disabled or not configured");
        }
    }

    // Unlock AD account via SuperOps
    public ScriptExecutionResponse unlockAccount(String username) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating unlock for: {}", username);
            return ScriptExecutionResponse.builder().status("SUCCESS").exitCode(0).build();
        }

        try {
            log.info("Unlocking AD account via SuperOps: {}", username);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "Username", "value", username));

            ScriptExecutionResponse response = executeScript(
                    unlockAccountScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            boolean success = response != null &&
                    response.getExitCode() == 0 &&
                    response.getOutput().contains("SUCCESS");

            if (success) {
                log.info("Account unlocked successfully: {}", username);
            } else {
                log.error("Failed to unlock account: {}, output: {}",
                        username, response != null ? response.getOutput() : "null");
            }

            return response;

        } catch (Exception e) {
            log.error("Error unlocking account {}: {}", username, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    // Lock AD account via SuperOps
    public ScriptExecutionResponse lockAccount(String username) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating lock for: {}", username);
            return ScriptExecutionResponse.builder().status("SUCCESS").exitCode(0).build();
        }

        try {
            log.info("Locking AD account via SuperOps: {}", username);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "Username", "value", username));

            ScriptExecutionResponse response = executeScript(
                    lockAccountScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            boolean success = isSuccessResponse(response);

            if (success) {
                log.info("Account locked successfully: {}", username);
            } else {
                log.error("Failed to lock account: {}, response: {}", username, response);
            }

            return response;
        } catch (Exception e) {
            log.error("Error locking account: {}", username, e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    // Get AD user status via SuperOps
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

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "Username", "value", username));
            parameters.add(Map.of("name", "username", "value", username));
            parameters.add(Map.of("name", "identity", "value", username));
            parameters.add(Map.of("name", "samAccountName", "value", username));
            parameters.add(Map.of("name", "UserPrincipalName", "value", username));

            ScriptExecutionResponse response = executeScript(
                    getUserStatusScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            if (response != null && response.getExitCode() == 0) {
                // Parse JSON output from PowerShell
                String output = response.getOutput();
                if (output != null && !output.isEmpty() && output.trim().startsWith("{")) {
                    JsonNode json = objectMapper.readTree(output);

                    return UserStatusResult.builder()
                            .username(json.has("samAccountName") ? json.path("samAccountName").asText()
                                    : json.path("username").asText(username))
                            .displayName(json.path("displayName").asText())
                            .email(json.has("mail") ? json.path("mail").asText() : json.path("email").asText())
                            .enabled(json.path("enabled").asBoolean(true))
                            .locked(json.path("lockedOut").asBoolean(false))
                            .passwordExpired(json.path("passwordExpired").asBoolean(false))
                            .department(json.path("department").asText())
                            .title(json.path("title").asText())
                            .objectGuid(json.path("objectGuid").asText())
                            .found(json.has("found") ? json.path("found").asBoolean() : true)
                            .activityId(response.getActivityId())
                            .build();
                }

                // Script ran successfully but no output captured (SuperOps limitation).
                log.info("Script succeeded for {} but no stdout captured (SuperOps API limitation). " +
                         "Assuming user exists and is active.", username);
                return UserStatusResult.builder()
                        .username(username)
                        .found(true)
                        .enabled(true)
                        .locked(false)
                        .passwordExpired(false)
                        .activityId(response.getActivityId())
                        .build();
            }

            // Script failed or returned non-zero exit code
            String error = response != null ? response.getError() : "No response";
            String status = response != null ? response.getStatus() : "UNKNOWN";

            // If status is TIMEOUT, the script may still be running
            if ("TIMEOUT".equals(status)) {
                log.warn("Script timed out for {}, treating as user active (script ran on DC)", username);
                return UserStatusResult.builder()
                        .username(username)
                        .found(true)
                        .enabled(true)
                        .locked(false)
                        .passwordExpired(false)
                        .error("Status check timed out - script ran on DC but output not captured")
                        .build();
            }

            return UserStatusResult.builder()
                    .username(username)
                    .found(false)
                    .error(error)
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

    // Reset AD password via SuperOps
    public ScriptExecutionResponse resetPassword(String username, String newPassword, boolean mustChangeOnLogin) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating password reset for: {}", username);
            return ScriptExecutionResponse.builder().status("SUCCESS").exitCode(0).build();
        }

        try {
            log.info("Resetting AD password via SuperOps: {}", username);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "Username", "value", username));
            parameters.add(Map.of("name", "NewPassword", "value", newPassword));
            parameters.add(Map.of("name", "MustChangeOnLogin", "value", mustChangeOnLogin ? "true" : "false"));

            ScriptExecutionResponse response = executeScript(
                    resetPasswordScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            boolean success = response != null &&
                    response.getExitCode() == 0 &&
                    response.getOutput().contains("SUCCESS");

            if (success) {
                log.info("Password reset successfully: {}", username);
            } else {
                log.error("Failed to reset password: {}, output: {}",
                        username, response != null ? response.getOutput() : "null");
            }

            return response;

        } catch (Exception e) {
            log.error("Error resetting password for {}: {}", username, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    public ScriptExecutionResponse createAdUser(String username, String email, String displayName) {
        if (!isEnabled()) {
            log.warn("SuperOps not enabled, simulating AD user creation for: {}", username);
            return ScriptExecutionResponse.builder().status("SUCCESS").exitCode(0).build();
        }

        try {
            log.info("Creating AD user via SuperOps: {} ({})", username, email);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "NewUsername", "value", username));
            parameters.add(Map.of("name", "Email", "value", email));
            parameters.add(Map.of("name", "DisplayName", "value", displayName));

            ScriptExecutionResponse response = executeScript(
                    createUserAdScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            boolean success = isSuccessResponse(response);

            if (success) {
                log.info("AD user created successfully: {}", username);
            } else {
                log.error("Failed to create AD user: {}, response: {}", username, response);
            }

            return response;

        } catch (Exception e) {
            log.error("Error creating AD user {}: {}", username, e.getMessage(), e);
            return ScriptExecutionResponse.builder().status("FAILED").error(e.getMessage()).build();
        }
    }

    // Sync AD user info via SuperOps script
    public UserStatusResult syncAdUser(String username) {
        if (!isEnabled() || syncUserAdScriptId == null || syncUserAdScriptId.isEmpty()) {
            log.warn("SuperOps sync not available for: {}", username);
            return null;
        }

        try {
            log.info("Syncing AD user info via SuperOps: {}", username);

            List<Map<String, String>> parameters = new ArrayList<>();
            parameters.add(Map.of("name", "Username", "value", username));

            ScriptExecutionResponse response = executeScript(
                    syncUserAdScriptId,
                    domainControllerAssetId,
                    parameters,
                    username);

            if (response != null && response.getExitCode() == 0) {
                String output = response.getOutput();
                if (output != null && !output.isEmpty() && output.trim().startsWith("{")) {
                    JsonNode json = objectMapper.readTree(output);
                    return UserStatusResult.builder()
                            .username(json.path("username").asText(username))
                            .displayName(json.path("displayName").asText())
                            .email(json.path("email").asText())
                            .department(json.path("department").asText())
                            .title(json.path("title").asText())
                            .enabled(json.path("enabled").asBoolean(true))
                            .objectGuid(json.path("objectGuid").asText())
                            .found(true)
                            .activityId(response.getActivityId())
                            .build();
                }
            }

            return null;
        } catch (Exception e) {
            log.error("Error syncing AD user {}: {}", username, e.getMessage(), e);
            return null;
        }
    }

    // Determine if script execution response indicates success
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

    // Execute script via SuperOps GraphQL API
    private ScriptExecutionResponse executeScript(String scriptId, String assetId,
            List<Map<String, String>> parameters, String username) {
        String finalScriptId = (scriptId == null || scriptId.isEmpty()) ? getUserStatusScriptId : scriptId;
        if (finalScriptId == null || finalScriptId.isEmpty()) {
            finalScriptId = "8609941342137974784";
        }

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

        log.debug("Executing SuperOps GraphQL mutation with variables: {}", body);

        try {
            String responseBody = webClient.post()
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(timeoutSeconds))
                    .block();

            log.debug("SuperOps response: {}", responseBody);

            ScriptExecutionResponse triggerResponse = parseExecutionResponse(responseBody);

            // If it's an async trigger (actionConfigId), poll for result
            if (triggerResponse.getExecutionId() != null && triggerResponse.getStatus().equals("SUCCESS")) {
                return pollForResult(triggerResponse.getExecutionId(), assetId, finalScriptId, username);
            }

            return triggerResponse;
        } catch (Exception e) {
            log.error("Script execution failed: {}", e.getMessage());
            return null;
        }
    }

    // Poll for script result in asset activities
    private ScriptExecutionResponse pollForResult(String actionConfigId, String assetId, String scriptId,
            String username) {
        log.info("Polling for SuperOps script result (Asset: {}, Script: {}, ActionConfig: {}, User: {})",
                assetId, scriptId, actionConfigId, username);

        int attempts = 0;
        int maxAttempts = 30; // 60 seconds total wait (30 * 2s)
        java.util.Set<String> staleActivityIds = new java.util.HashSet<>();
        boolean firstPoll = true;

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

                if (firstPoll || attempts % 10 == 0) {
                    log.info("Poll {}: activities isArray={}, size={}, raw response length={}",
                            attempts, activities.isArray(), activities.size(), responseBody.length());
                    if (!activities.isArray() || activities.isEmpty()) {
                        log.info("Full activity response: {}", responseBody.length() > 500 ?
                                responseBody.substring(0, 500) : responseBody);
                    }
                }

                if (activities.isArray()) {
                    if (firstPoll) {
                        for (JsonNode activity : activities) {
                            log.info("Existing activity: type={}, id={}, desc={}, data={}",
                                    activity.path("activityType").asText(),
                                    activity.path("activityId").asText(),
                                    activity.path("description").asText(""),
                                    activity.path("activityData"));
                        }
                    }

                    for (JsonNode activity : activities) {
                        JsonNode data = activity.path("activityData");
                        String type = activity.path("activityType").asText();
                        String activityId = activity.path("activityId").asText();
                        String description = activity.path("description").asText("");

                        if (firstPoll && "RUN_SCRIPT_STATUS".equals(type)) {
                            staleActivityIds.add(activityId);
                        }

                        log.debug("Checking activity {}: type={}, data={}", activityId, type, data);

                        if (!firstPoll && !staleActivityIds.contains(activityId)) {
                            if (description.contains("Script") || description.contains("script") ||
                                type.contains("SCRIPT") || type.contains("script")) {
                                log.info("NEW script-related activity found: type={}, id={}, desc={}, data={}",
                                        type, activityId, description, data);
                            }
                        }

                        if ((type.contains("SCRIPT") || type.contains("script")) &&
                            (data.path("scriptId").asText().equals(scriptId) ||
                             data.path("actionConfigId").asText().equals(actionConfigId))) {
                            if (staleActivityIds.contains(activityId)) {
                                log.debug("Skipping stale activity {}", activityId);
                                continue;
                            }

                            String status = data.path("status").asText();
                            String output = extractOutput(data);

                            log.info("Script activity data for {} (activity {}): {}", scriptId, activityId, data);

                            if (status.equalsIgnoreCase("Success") || status.equalsIgnoreCase("Failure")) {
                                log.info("Script execution finished with status: {}, output present: {}",
                                        status, output != null);
                                return ScriptExecutionResponse.builder()
                                        .executionId(actionConfigId)
                                        .activityId(activityId)
                                        .status(status.toUpperCase())
                                        .output(output)
                                        .exitCode(status.equalsIgnoreCase("Success") ? 0 : 1)
                                        .build();
                            }

                            log.debug("Status is {}, not yet terminal. Continuing poll...", status);
                        }
                    }
                }

                firstPoll = false;
                log.debug("Polling attempt {}/{}... No new terminal result yet.", attempts, maxAttempts);

            } catch (Exception e) {
                log.warn("Error during SuperOps polling: {}", e.getMessage());
            }
        }

        log.warn("Polling timed out after {} attempts for script {}. Trying direct script result query...",
                maxAttempts, scriptId);

        // Fallback: try getting script result directly via actionConfigId
        try {
            String resultQuery = String.format("""
                    query {
                        getActionResult(input: {
                            actionConfigId: "%s"
                        }) {
                            status
                            output
                            exitCode
                            error
                        }
                    }
                    """, actionConfigId);

            String resultBody = webClient.post()
                    .bodyValue(Map.of("query", resultQuery))
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();

            log.info("Direct script result query response: {}", resultBody);

            JsonNode resultRoot = objectMapper.readTree(resultBody);
            JsonNode resultData = resultRoot.path("data").path("getActionResult");
            if (!resultData.isMissingNode() && !resultData.isNull()) {
                String output = resultData.path("output").asText(null);
                String status = resultData.path("status").asText("UNKNOWN");
                int exitCode = resultData.path("exitCode").asInt(-1);
                log.info("Direct query returned status={}, output={}", status, output);
                return ScriptExecutionResponse.builder()
                        .executionId(actionConfigId)
                        .status(status)
                        .output(output)
                        .exitCode(exitCode)
                        .build();
            }
        } catch (Exception e) {
            log.debug("Direct script result query not available: {}", e.getMessage());
        }

        // Fallback 2: introspect schema to find script-related queries
        try {
            String introspection = """
                    {
                        __schema {
                            queryType {
                                fields {
                                    name
                                    description
                                }
                            }
                        }
                    }
                    """;

            String introBody = webClient.post()
                    .bodyValue(Map.of("query", introspection))
                    .retrieve()
                    .bodyToMono(String.class)
                    .timeout(Duration.ofSeconds(10))
                    .block();

            JsonNode introRoot = objectMapper.readTree(introBody);
            JsonNode fields = introRoot.path("data").path("__schema").path("queryType").path("fields");
            StringBuilder scriptQueries = new StringBuilder();
            if (fields.isArray()) {
                for (JsonNode field : fields) {
                    String name = field.path("name").asText();
                    if (name.toLowerCase().contains("script") || name.toLowerCase().contains("action") ||
                        name.toLowerCase().contains("result") || name.toLowerCase().contains("execution")) {
                        scriptQueries.append(name).append(", ");
                    }
                }
            }
            log.info("SuperOps script-related queries: {}", scriptQueries.length() > 0 ? scriptQueries : "NONE FOUND");
        } catch (Exception e) {
            log.debug("Schema introspection failed: {}", e.getMessage());
        }

        return ScriptExecutionResponse.builder()
                .executionId(actionConfigId)
                .status("TIMEOUT")
                .exitCode(-1)
                .error("Polling timed out after " + (maxAttempts * 2) + " seconds - script may still be running on the DC")
                .build();
    }

    // Extract script output from activity data
    private String extractOutput(JsonNode data) {
        Iterator<String> fieldNames = data.fieldNames();
        while (fieldNames.hasNext()) {
            String fieldName = fieldNames.next();
            if (fieldName.equals("scriptId") || fieldName.equals("name") || fieldName.equals("status"))
                continue;

            String val = data.path(fieldName).asText();
            if (val != null && !val.isEmpty()) {
                if (val.contains("{") || val.contains("ObjectGuid") || val.contains("Success")
                        || val.contains("Created") || val.contains("samAccountName")
                        || val.contains("enabled") || val.contains("lockedOut")) {
                    log.info("Found output in field '{}': {}", fieldName, val);
                    return val;
                }
            }
        }

        for (String fieldName : new String[]{"output", "result", "stdout", "scriptOutput", "response", "data"}) {
            if (data.has(fieldName) && !data.path(fieldName).isNull()) {
                String val = data.path(fieldName).asText();
                if (val != null && !val.isEmpty()) {
                    log.info("Found output in expected field '{}': {}", fieldName, val);
                    return val;
                }
            }
        }

        return null;
    }

    // Parse GraphQL response
    private ScriptExecutionResponse parseExecutionResponse(String response) {
        try {
            JsonNode root = objectMapper.readTree(response);

            // Check for GraphQL errors
            if (root.has("errors") && root.path("errors").isArray() && !root.path("errors").isEmpty()) {
                String errorMsg = root.path("errors").get(0).path("message").asText("Unknown GraphQL error");
                log.error("GraphQL error: {}", errorMsg);
                return ScriptExecutionResponse.builder()
                        .status("FAILED")
                        .exitCode(-1)
                        .error(errorMsg)
                        .build();
            }

            // Parse data - try all known mutation names
            JsonNode data = root.path("data");
            if (data.has("executeScript")) {
                data = data.path("executeScript");
            } else if (data.has("runScriptOnAsset")) {
                data = data.path("runScriptOnAsset");
            } else if (data.has("runScript")) {
                data = data.path("runScript");
            } else if (data.has("runAssetScript")) {
                data = data.path("runAssetScript");
            } else if (data.has("triggerScript")) {
                data = data.path("triggerScript");
            }

            if (data.isMissingNode() || data.isNull()) {
                data = root.path("data");
            }

            // If we have an actionConfigId, it's a success in the async world
            String actionConfigId = data.path("actionConfigId").asText(null);
            if (actionConfigId != null && !actionConfigId.isEmpty()) {
                return ScriptExecutionResponse.builder()
                        .executionId(actionConfigId)
                        .status("SUCCESS")
                        .exitCode(0)
                        .build();
            }

            int exitCode = data.path("exitCode").asInt(-1);

            if (exitCode == -1 && (data.isMissingNode() || data.path("status").isMissingNode())) {
                return ScriptExecutionResponse.builder()
                        .status("FAILED")
                        .exitCode(-1)
                        .error("Could not find script execution data in response: " + response)
                        .build();
            }

            return ScriptExecutionResponse.builder()
                    .executionId(data.path("executionId").asText(null))
                    .status(data.path("status").asText("UNKNOWN"))
                    .output(data.path("output").asText(null))
                    .exitCode(exitCode)
                    .error(data.path("error").asText(null))
                    .build();

        } catch (Exception e) {
            log.error("Failed to parse execution response: {}", e.getMessage());
        }
        return null;
    }

    public boolean isEnabled() {
        return enabled && webClient != null;
    }
}
