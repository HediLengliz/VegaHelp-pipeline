package com.vegaops.vegaopsidentityservice.integration.superops.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ScriptExecutionResponse {
    private String executionId;
    private String status;
    private int exitCode;
    private String output;
    private String error;
}
