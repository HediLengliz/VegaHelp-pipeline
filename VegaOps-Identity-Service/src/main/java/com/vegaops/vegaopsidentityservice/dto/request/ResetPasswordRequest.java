package com.vegaops.vegaopsidentityservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ResetPasswordRequest {
    @NotBlank(message = "User identifier is required")
    private String userIdentifier;

    private boolean generateTemporaryPassword;

    private boolean forceChangeOnNextLogin;

    private String reason;

    private String ticketNumber;
}
