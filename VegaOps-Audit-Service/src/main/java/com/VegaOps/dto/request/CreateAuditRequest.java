package com.VegaOps.dto.request;
import com.VegaOps.entity.enums.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.Map;

@Data
public class CreateAuditRequest {

    @NotNull(message = "Action is required")
    private AuditAction action;

    @NotNull(message = "Entity type is required")
    private EntityType entityType;

    private String entityId;
    private String entityName;

    @NotBlank(message = "User ID is required")
    private String userId;

    @NotBlank(message = "User name is required")
    private String userName;

    private String userEmail;
    private String userRole;

    private String serviceName;

    private AuditSeverity severity = AuditSeverity.LOW;

    private String ipAddress;
    private String userAgent;

    private String description;
    private String oldValue;
    private String newValue;

    private Map<String, Object> metadata;

    private boolean success = true;
    private String errorMessage;

    private String correlationId;
    private String requestId;
    private String sessionId;

    private String complianceRule;
    private Boolean complianceViolation;
}
