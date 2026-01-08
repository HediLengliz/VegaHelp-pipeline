package com.vegaops.vegaopsidentityservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class UnlockAccountRequest {

    @NotBlank(message = "User identifier is required")
    private String userIdentifier;  // username, email, or UPN

    private String reason;

    private String ticketNumber;
}
