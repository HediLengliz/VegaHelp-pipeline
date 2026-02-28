package com.vegaops.auditservice.dto.response;
import com.vegaops.auditservice.entity.enums.*;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.Map;

@Data
@Builder
public class AuditResponse {

    private String id;
    private AuditAction action;
    private EntityType entityType;
    private String entityId;
    private String entityName;

    private String userId;
    private String userName;
    private String userEmail;
    private String userRole;

    private String serviceName;
    private AuditSeverity severity;

    private String ipAddress;
    private String userAgent;

    private String description;
    private String oldValue;
    private String newValue;
    private Map<String, Object> metadata;

    private boolean success;
    private String errorMessage;

    private String correlationId;
    private String requestId;
    private String sessionId;

    private LocalDateTime timestamp;

    private String complianceRule;
    private Boolean complianceViolation;
}