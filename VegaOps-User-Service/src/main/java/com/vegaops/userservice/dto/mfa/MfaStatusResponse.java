package com.vegaops.userservice.dto.mfa;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

// Response DTO for MFA status. Provides information about the user's MFA configuration.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaStatusResponse {
    
    // Whether MFA is currently enabled for the user.
    private boolean enabled;
    
    // When MFA was initially verified and enabled. Null if MFA is not enabled.
    private LocalDateTime verifiedAt;
    
    // Number of remaining unused backup codes.
    private int remainingBackupCodes;
}
