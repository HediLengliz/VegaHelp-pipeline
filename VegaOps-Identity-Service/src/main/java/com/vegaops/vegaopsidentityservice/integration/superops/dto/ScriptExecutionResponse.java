package com.vegaops.vegaopsidentityservice.integration.superops.dto;

import lombok.Builder;
import lombok.Data;
<<<<<<< Updated upstream
=======
import lombok.NoArgsConstructor;
>>>>>>> Stashed changes

@Data
@Builder
public class ScriptExecutionResponse {
    private String executionId;
    private String activityId;
    private String status;
    private int exitCode;
    private String output;
    private String error;
}
