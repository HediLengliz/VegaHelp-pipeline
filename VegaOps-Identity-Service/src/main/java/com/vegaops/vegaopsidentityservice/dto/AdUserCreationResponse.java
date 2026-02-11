package com.vegaops.vegaopsidentityservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdUserCreationResponse {
    private boolean success;
    private String objectGuid;
    private String adUsername;
    private String errorMessage;
    private String scriptOutput;
}
