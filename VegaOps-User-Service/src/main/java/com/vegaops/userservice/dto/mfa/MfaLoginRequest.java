package com.vegaops.userservice.dto.mfa;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Request DTO for MFA verification during login. Used to complete the login process when MFA is enabled.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaLoginRequest {
    
    // Temporary token received after successful password verification. This token proves the first factor (password) was ve...
    @NotBlank(message = "Temporary token is required")
    private String tempToken;
    
    // The TOTP code from the authenticator app or a backup code. Should be a 6-digit numeric code for TOTP. Backup codes ar...
    @NotBlank(message = "Verification code is required")
    @Size(min = 6, max = 8, message = "Code must be 6 digits (TOTP) or 8 digits (backup code)")
    @Pattern(regexp = "\\d{6}|\\d{8}", message = "Code must contain only digits")
    private String code;
}
