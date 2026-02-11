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

    private String executionId;
    private String activityId;
    private String status;
    @Builder.Default
    private int exitCode = -1;
    private String output;
    private String error;
}
