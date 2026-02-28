package com.vegaops.vegaopsidentityservice.dto.response;

import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import lombok.Builder;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Data
@Builder
public class OperationResponse {
    private boolean success;
    private String message;
    private String targetUser;
    private String operation;
    private String temporaryPassword;  // Only for password reset
    private LocalDateTime timestamp;
    private String auditId;

    // Post-operation Azure AD verification (lock/unlock only)
    // null = verification not performed, true = Azure AD state matches expected, false = mismatch detected
    private Boolean verifiedInAzureAd;
    // "ENABLED", "DISABLED", or "UNKNOWN" — live accountEnabled state read back from Azure AD after the operation
    private String azureAdStatus;
}
