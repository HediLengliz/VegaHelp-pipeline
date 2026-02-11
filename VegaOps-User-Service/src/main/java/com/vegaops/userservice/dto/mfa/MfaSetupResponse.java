package com.vegaops.userservice.dto.mfa;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Response DTO for MFA setup initiation. Contains the secret key and QR code information for authenticator app setup.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaSetupResponse {
    
    // The TOTP secret key (Base32 encoded). This should be displayed to the user for manual entry into their authenticator ...
    private String secret;
    
    // The otpauth:// URI for QR code generation. This URI can be used with any QR code library to generate a scannable code.
    private String qrCodeUri;
    
    // Base64-encoded PNG image of the QR code. Can be directly embedded in an HTML img tag as src.
    private String qrCodeImage;
    
    // The secret formatted for manual entry (e.g., grouped in 4-character segments).
    private String manualEntryKey;
}
