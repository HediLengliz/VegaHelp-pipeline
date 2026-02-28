package com.vegaops.auditservice.dto.request;
import com.vegaops.auditservice.entity.enums.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class AuditSearchRequest {

    private String query;

    private List<AuditAction> actions;
    private List<EntityType> entityTypes;
    private List<AuditSeverity> severities;
    private List<String> serviceNames;

    private String userId;
    private String entityId;
    private String correlationId;

    private Boolean success;
    private Boolean complianceViolation;

    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private String ipAddress;

    private int page = 0;
    private int size = 20;

    private String sortBy = "timestamp";
    private String sortDirection = "DESC";
}