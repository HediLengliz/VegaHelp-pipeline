package com.vegaops.vegaopsidentityservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsScriptResponse {
    private String executionId;
    private String status; // "completed", "failed", "timeout", "running"
    private String output;
    private String error;
    private Map<String, Object> parsedOutput;
    private boolean success;
}
