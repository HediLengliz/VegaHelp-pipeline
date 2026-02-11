package com.vegaops.userservice.dto.mfa;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Request DTO for MFA verification. Used to verify a TOTP code during setup or login.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaVerifyRequest {
    
    // The TOTP code from the authenticator app. Should be a 6-digit numeric code.
    @NotBlank(message = "Verification code is required")
    @Size(min = 6, max = 6, message = "Code must be exactly 6 digits")
    @Pattern(regexp = "\\d{6}", message = "Code must contain only digits")
    private String code;
}
