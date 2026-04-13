package com.vegaops.bitlockerservice.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScriptExecutionResponse {
    private boolean success;
    private String activityId;
    private String output;
    private String errorMessage;
    private String status;  // PENDING, RUNNING, COMPLETED, FAILED
}
