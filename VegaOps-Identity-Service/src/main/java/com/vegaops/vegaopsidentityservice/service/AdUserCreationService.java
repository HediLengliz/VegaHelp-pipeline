package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.dto.AdUserCreateRequest;
import com.vegaops.vegaopsidentityservice.dto.AdUserCreationResponse;
import com.vegaops.vegaopsidentityservice.integration.superops.SuperOpsClient;
import com.vegaops.vegaopsidentityservice.integration.superops.dto.ScriptExecutionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class AdUserCreationService {

    private final SuperOpsClient superOpsClient;

    // Create an Active Directory user via SuperOps script execution. This triggers a PowerShell script on the domain contro...
    public AdUserCreationResponse createAdUser(AdUserCreateRequest request) {
        log.info("Creating AD user via SuperOps: username={}, email={}",
                request.getUsername(), request.getEmail());

        try {
            // Execute the script via SuperOps client
            ScriptExecutionResponse scriptResponse = superOpsClient.createAdUser(
                    request.getUsername(),
                    request.getEmail(),
                    request.getDisplayName());

            // Check if execution was successful
            boolean success = superOpsClient.isSuccessResponse(scriptResponse);

            if (success) {
                // Parse objectGuid from output if available
                String objectGuid = parseObjectGuidFromOutput(scriptResponse.getOutput());

                if (scriptResponse.getOutput() == null || scriptResponse.getOutput().isEmpty()) {
                    log.warn("AD user creation script returned success but produced no output for: {}. " +
                            "The user may have been created but we cannot confirm without output. " +
                            "Script status: {}, executionId: {}",
                            request.getUsername(), scriptResponse.getStatus(), scriptResponse.getExecutionId());

                    // Still return success=true but without objectGuid
                    // The caller should handle null objectGuid gracefully
                    return AdUserCreationResponse.builder()
                            .success(true)
                            .adUsername(request.getUsername())
                            .objectGuid(null)
                            .scriptOutput(null)
                            .errorMessage("Script succeeded but produced no output - objectGuid unavailable")
                            .build();
                }

                if (objectGuid == null) {
                    log.warn("AD user creation script output did not contain objectGuid for: {}. Output: {}",
                            request.getUsername(), scriptResponse.getOutput());
                } else {
                    log.info("AD user created successfully: {} (objectGuid: {})", request.getUsername(), objectGuid);
                }

                return AdUserCreationResponse.builder()
                        .success(true)
                        .adUsername(request.getUsername())
                        .objectGuid(objectGuid)
                        .scriptOutput(scriptResponse.getOutput())
                        .build();
            } else {
                String errorMessage = scriptResponse.getError() != null
                        ? scriptResponse.getError()
                        : "Script execution failed with exit code: " + scriptResponse.getExitCode();

                log.error("Failed to create AD user {}: {}", request.getUsername(), errorMessage);

                return AdUserCreationResponse.builder()
                        .success(false)
                        .adUsername(request.getUsername())
                        .errorMessage(errorMessage)
                        .scriptOutput(scriptResponse.getOutput())
                        .build();
            }

        } catch (Exception e) {
            log.error("Exception while creating AD user {}: {}",
                    request.getUsername(), e.getMessage(), e);

            return AdUserCreationResponse.builder()
                    .success(false)
                    .adUsername(request.getUsername())
                    .errorMessage("Exception: " + e.getMessage())
                    .build();
        }
    }

    // Parse the AD objectGuid from PowerShell script output. The script output should contain the GUID when user is created.
    private String parseObjectGuidFromOutput(String output) {
        if (output == null || output.isEmpty()) {
            return null;
        }

        // Look for GUID pattern in output
        // PowerShell GUIDs look like: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
        String guidPattern = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
        java.util.regex.Pattern pattern = java.util.regex.Pattern.compile(guidPattern);
        java.util.regex.Matcher matcher = pattern.matcher(output);

        if (matcher.find()) {
            String guid = matcher.group();
            log.debug("Extracted objectGuid from output: {}", guid);
            return guid;
        }

        log.debug("No objectGuid found in script output");
        return null;
    }
}
