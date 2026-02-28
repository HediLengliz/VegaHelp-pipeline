package com.vegaops.auditservice.dto.response;


import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
@Builder
public class AuditStatsResponse {

    private long totalAudits;
    private long successfulOperations;
    private long failedOperations;
    private long complianceViolations;

    private double successRate;

    private Map<String, Long> auditsByAction;
    private Map<String, Long> auditsByEntityType;
    private Map<String, Long> auditsBySeverity;
    private Map<String, Long> auditsByService;
    private Map<String, Long> auditsByHour;
    private Map<String, Long> auditsByDay;

    private List<TopUser> topUsers;
    private List<TopEntity> topEntities;

    private String periodStart;
    private String periodEnd;

    @Data
    @Builder
    public static class TopUser {
        private String userId;
        private String userName;
        private long actionCount;
    }

    @Data
    @Builder
    public static class TopEntity {
        private String entityType;
        private String entityId;
        private String entityName;
        private long actionCount;
    }
}