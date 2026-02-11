package com.vegaops.bitlockerservice.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.response.BitLockerKeyResponse;
import com.vegaops.bitlockerservice.integration.superops.SuperOpsClient;
import com.vegaops.bitlockerservice.integration.superops.dto.ScriptExecutionResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BitLockerService {

    private final SuperOpsClient superOpsClient;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public BitLockerKeyResponse getBitLockerKeys(String computerName,
            String performedBy,
            String performedByName,
            String ipAddress) {
        log.info("Retrieving BitLocker recovery keys for computer: {}", computerName);

        String errorMessage = null;
        boolean success = false;
        int keysFound = 0;
        BitLockerKeyResponse response;
        String activityId = null;

        try {
            ScriptExecutionResponse scriptResponse = superOpsClient.getBitLockerKeys(computerName);
            success = superOpsClient.isSuccessResponse(scriptResponse);
            activityId = scriptResponse.getActivityId();

            if (success && scriptResponse.getOutput() != null) {
                response = parseBitLockerResponse(scriptResponse.getOutput(), computerName);
                keysFound = response.getKeysFound();
            } else if (success) {
                response = BitLockerKeyResponse.builder()
                        .success(true)
                        .computerName(computerName)
                        .keysFound(0)
                        .message("Script executed but returned no output")
                        .recoveryKeys(List.of())
                        .timestamp(LocalDateTime.now())
                        .build();
            } else {
                errorMessage = scriptResponse.getError() != null
                        ? scriptResponse.getError()
                        : "SuperOps script execution failed";
                response = BitLockerKeyResponse.builder()
                        .success(false)
                        .computerName(computerName)
                        .keysFound(0)
                        .error(errorMessage)
                        .timestamp(LocalDateTime.now())
                        .build();
            }

        } catch (Exception e) {
            errorMessage = e.getMessage();
            log.error("Failed to retrieve BitLocker keys for {}: {}", computerName, errorMessage, e);

            response = BitLockerKeyResponse.builder()
                    .success(false)
                    .computerName(computerName)
                    .keysFound(0)
                    .error(errorMessage)
                    .timestamp(LocalDateTime.now())
                    .build();
        }

        // Audit log
        AuditAction action = success
                ? (keysFound > 0 ? AuditAction.BITLOCKER_KEY_RETRIEVAL : AuditAction.BITLOCKER_KEY_NOT_FOUND)
                : AuditAction.BITLOCKER_LOOKUP_FAILED;

        auditService.logAction(
                action,
                computerName,
                performedBy,
                performedByName,
                ipAddress,
                success,
                keysFound,
                errorMessage,
                "BitLocker key retrieval for computer: " + computerName,
                activityId);

        return response;
    }

    private BitLockerKeyResponse parseBitLockerResponse(String output, String computerName) {
        try {
            // The PowerShell script outputs JSON followed by "SUCCESS"
            String jsonOutput = output.replace("SUCCESS", "").trim();

            // Basic fix: Sometimes output might be wrapped or contain extra characters.
            // If it starts with { and ends with }, safe to try parsing.
            if (jsonOutput.startsWith("{") && jsonOutput.endsWith("}")) {
                JsonNode json = objectMapper.readTree(jsonOutput);

                boolean scriptSuccess = json.path("success").asBoolean(false);
                int keysFound = json.path("keysFound").asInt(0);
                String message = json.path("message").asText(null);

                List<BitLockerKeyResponse.RecoveryKey> keys = new ArrayList<>();

                JsonNode recoveryKeysNode = json.path("recoveryKeys");
                if (recoveryKeysNode.isArray()) {
                    for (JsonNode keyNode : recoveryKeysNode) {
                        keys.add(BitLockerKeyResponse.RecoveryKey.builder()
                                .recoveryPassword(keyNode.path("recoveryPassword").asText())
                                .createdDate(keyNode.path("createdDate").asText())
                                .keyId(keyNode.path("keyId").asText())
                                .build());
                    }
                }

                return BitLockerKeyResponse.builder()
                        .success(scriptSuccess)
                        .computerName(json.path("computerName").asText(computerName))
                        .keysFound(keysFound)
                        .message(message)
                        .recoveryKeys(keys)
                        .timestamp(LocalDateTime.now())
                        .build();
            } else {
                // If not JSON but maybe raw text output
                log.warn("BitLocker script output is not JSON: {}", output);
                return BitLockerKeyResponse.builder()
                        .success(output.contains("RecoveryPassword") || output.contains("Key")) // Crude check
                        .computerName(computerName)
                        .keysFound(0)
                        .message("Received non-JSON output: "
                                + (output.length() > 200 ? output.substring(0, 200) + "..." : output))
                        .recoveryKeys(List.of())
                        .timestamp(LocalDateTime.now())
                        .build();
            }

        } catch (Exception e) {
            log.error("Failed to parse BitLocker response: {}", e.getMessage());
            return BitLockerKeyResponse.builder()
                    .success(false)
                    .computerName(computerName)
                    .keysFound(0)
                    .error("Failed to parse script output: " + e.getMessage() + ". Raw output: " + output)
                    .timestamp(LocalDateTime.now())
                    .build();
        }
    }
}
