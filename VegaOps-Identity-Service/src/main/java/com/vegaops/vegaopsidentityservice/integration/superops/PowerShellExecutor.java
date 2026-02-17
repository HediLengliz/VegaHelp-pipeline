package com.vegaops.vegaopsidentityservice.integration.superops;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.Map;

/**
 * PowerShell script execution service using HTTP webhook.
 * Since the backend runs on Fedora Linux and needs to execute scripts on Windows Server 2022,
 * this service uses HTTP POST calls to a webhook endpoint on the Windows Server.
 * 
 * The Windows Server should run a script listener (e.g., PowerShell Web Server) that accepts
 * HTTP requests and executes PowerShell scripts.
 * 
 * Configuration from application.yml:
 *   integration.superops.winrm.host: Windows Server hostname/IP
 *   integration.superops.winrm.port: Webhook port (default 8888)
 *   integration.superops.winrm.username: Authentication username
 *   integration.superops.winrm.password: Authentication password
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class PowerShellExecutor {

    @Value("${integration.superops.winrm.host:192.168.1.100}")
    private String winServerHost;

    @Value("${integration.superops.winrm.port:8888}")
    private int winServerPort;

    @Value("${integration.superops.winrm.username:}")
    private String authUsername;

    @Value("${integration.superops.winrm.password:}")
    private String authPassword;

    @Value("${integration.superops.scripts-path:/opt/superops/scripts}")
    private String scriptBasePath;

    private final RestClient restClient;

    /**
     * Execute a PowerShell script on the remote Windows Server via HTTP webhook.
     * 
     * @param scriptName Name of the script file (e.g., "1-Link-ADUser.ps1")
     * @param parameters Script parameters as key-value pairs
     * @return PowerShell execution result
     */
    public PowerShellScriptResult executeScript(String scriptName, Map<String, String> parameters) {
        try {
            log.info("Executing PowerShell script via HTTP webhook: {} on {}:{}", 
                scriptName, winServerHost, winServerPort);
            
            // Build request payload
            Map<String, Object> payload = new HashMap<>();
            payload.put("scriptName", scriptName);
            payload.put("scriptPath", scriptBasePath);
            payload.put("parameters", parameters != null ? parameters : new HashMap<>());
            
            // Call webhook endpoint
            String webhookUrl = String.format("http://%s:%d/api/execute-script", winServerHost, winServerPort);
            
            Map<String, Object> response = restClient.post()
                    .uri(webhookUrl)
                    .body(payload)
                    .retrieve()
                    .body(Map.class);

            if (response != null && (Boolean) response.getOrDefault("success", false)) {
                log.info("PowerShell script executed successfully: {}", scriptName);
                
                return PowerShellScriptResult.builder()
                        .success(true)
                        .scriptName(scriptName)
                        .output((String) response.getOrDefault("output", ""))
                        .exitCode((Integer) response.getOrDefault("exitCode", 0))
                        .message("Script executed successfully")
                        .timestamp(System.currentTimeMillis())
                        .build();
            } else {
                String errorMsg = response != null ? (String) response.getOrDefault("error", "Unknown error") : "No response from server";
                log.error("PowerShell script failed: {}", errorMsg);
                
                return PowerShellScriptResult.builder()
                        .success(false)
                        .scriptName(scriptName)
                        .exitCode((Integer) (response != null ? response.getOrDefault("exitCode", -1) : -1))
                        .errorMessage(errorMsg)
                        .message("Script execution failed: " + errorMsg)
                        .timestamp(System.currentTimeMillis())
                        .build();
            }

        } catch (Exception e) {
            log.error("Failed to execute PowerShell script {} via HTTP: {}", scriptName, e.getMessage(), e);
            
            return PowerShellScriptResult.builder()
                    .success(false)
                    .scriptName(scriptName)
                    .exitCode(-1)
                    .errorMessage(e.getMessage())
                    .message("Script execution failed: " + e.getMessage())
                    .timestamp(System.currentTimeMillis())
                    .build();
        }
    }

    /**
     * Test connectivity to the Windows Server webhook.
     * 
     * @return true if connection successful, false otherwise
     */
    public boolean testConnection() {
        try {
            log.info("Testing HTTP webhook connection to {}:{}", winServerHost, winServerPort);
            
            String webhookUrl = String.format("http://%s:%d/api/health", winServerHost, winServerPort);
            
            Map<String, Object> response = restClient.get()
                    .uri(webhookUrl)
                    .retrieve()
                    .body(Map.class);
            
            boolean isHealthy = response != null && (Boolean) response.getOrDefault("healthy", false);
            
            if (isHealthy) {
                log.info("HTTP webhook health check successful");
            } else {
                log.warn("HTTP webhook health check returned unhealthy status");
            }
            
            return isHealthy;

        } catch (Exception e) {
            log.error("HTTP webhook connection test failed: {}", e.getMessage());
            return false;
        }
    }
}
