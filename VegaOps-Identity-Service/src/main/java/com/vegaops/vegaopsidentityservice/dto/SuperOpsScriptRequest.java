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
public class SuperOpsScriptRequest {
    private String scriptId;
    private String assetId;
    private Map<String, String> variables;
    private boolean waitForCompletion;
    private int timeoutSeconds;
}
