package com.vegaops.bitlockerservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogResponse {
    private UUID id;
    private String auditAction;
    private String computerName;
    private String performedBy;
    private String performedByName;
    private String ipAddress;
    private boolean success;
    private int keysFound;
    private String errorMessage;
    private String details;
    private LocalDateTime timestamp;
}
