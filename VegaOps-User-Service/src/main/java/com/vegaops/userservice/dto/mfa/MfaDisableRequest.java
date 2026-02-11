package com.vegaops.userservice.dto.mfa;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Request DTO for disabling MFA. Requires password confirmation for security.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaDisableRequest {
    
    // The user's current password for verification. This ensures only the account owner can disable MFA.
    @NotBlank(message = "Password is required to disable MFA")
    private String password;
}
