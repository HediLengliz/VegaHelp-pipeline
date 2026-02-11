package com.vegaops.userservice.dto.mfa;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Response DTO for MFA verification result. Contains the verification status and backup codes if verification was succe...
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaVerificationResponse {
    
    // Whether the verification was successful.
    private boolean success;
    
    // Backup codes for account recovery. Only present when MFA is successfully enabled. These should be shown to the user e...
    private List<String> backupCodes;
}
