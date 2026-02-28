package com.vegaops.auditservice.dto.response;

import com.vegaops.auditservice.entity.enums.ComplianceStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class ComplianceReportResponse {

    private String reportId;
    private String standard;
    private LocalDateTime generatedAt;
    private String generatedBy;

    private LocalDateTime periodStart;
    private LocalDateTime periodEnd;

    private ComplianceStatus overallStatus;
    private double complianceScore;

    private long totalRulesEvaluated;
    private long compliantRules;
    private long nonCompliantRules;
    private long partiallyCompliantRules;

    private List<RuleResult> ruleResults;
    private List<ViolationSummary> violations;

    @Data
    @Builder
    public static class RuleResult {
        private String ruleCode;
        private String ruleName;
        private String category;
        private ComplianceStatus status;
        private long eventsEvaluated;
        private long violationCount;
        private String lastViolationTime;
        private String recommendation;
    }

    @Data
    @Builder
    public static class ViolationSummary {
        private String ruleCode;
        private String ruleName;
        private String severity;
        private long occurrences;
        private List<AuditResponse> sampleViolations;
    }
}