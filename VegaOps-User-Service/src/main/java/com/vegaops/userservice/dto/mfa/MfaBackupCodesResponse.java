package com.vegaops.userservice.dto.mfa;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Response DTO for backup codes generation. Contains the newly generated backup codes.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MfaBackupCodesResponse {
    
    // List of backup codes for account recovery. These should be displayed to the user exactly once and stored securely.
    private List<String> backupCodes;
}
