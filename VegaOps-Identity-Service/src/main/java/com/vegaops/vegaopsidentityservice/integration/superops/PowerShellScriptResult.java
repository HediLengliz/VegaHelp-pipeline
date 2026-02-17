package com.vegaops.vegaopsidentityservice.integration.superops;

import lombok.*;

/**
 * Result object from PowerShell script execution.
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PowerShellScriptResult {
    private boolean success;
    private String scriptName;
    private String message;
    private String output;
    private String errorMessage;
    private int exitCode;
    private long timestamp;
}
