package com.vegaops.bitlockerservice.integration.superops.dto;

import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class ScriptExecutionRequest {
    private String scriptId;
    private String assetId;
    private Map<String, String> parameters;
}
