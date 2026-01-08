package com.vegaops.vegaopsidentityservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ResetMfaRequest {
    @NotBlank(message = "User identifier is required")
    private String userIdentifier;

    private String reason;

    private String ticketNumber;
}
