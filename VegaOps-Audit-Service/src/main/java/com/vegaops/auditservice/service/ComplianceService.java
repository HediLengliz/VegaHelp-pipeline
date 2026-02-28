package com.vegaops.auditservice.service;
import com.vegaops.auditservice.dto.request.ComplianceReportRequest;
import com.vegaops.auditservice.dto.response.AuditResponse;
import com.vegaops.auditservice.dto.response.ComplianceReportResponse;
import com.vegaops.auditservice.entity.AuditEntry;
import com.vegaops.auditservice.entity.ComplianceRule;
import com.vegaops.auditservice.entity.enums.ComplianceStatus;
import com.vegaops.auditservice.repository.AuditEntryRepository;
import com.vegaops.auditservice.repository.ComplianceRuleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ComplianceService {
    private final ComplianceRuleRepository complianceRuleRepository;
    private final AuditEntryRepository auditEntryRepository;
    //Generate compliance report
    @Transactional(readOnly = true)
    public ComplianceReportResponse generateReport(ComplianceReportRequest request, String userId) {
        log.info("Generating compliance report for standard: {}", request.getStandard());

        LocalDateTime start = request.getStartDate() != null ? request.getStartDate() : LocalDateTime.now().minusDays(30);
        LocalDateTime end = request.getEndDate() != null ? request.getEndDate() : LocalDateTime.now();

        // Get applicable rules
        List<ComplianceRule> rules;
        if (request.getStandard() != null && !request.getStandard().isEmpty()) {
            rules = complianceRuleRepository.findByStandard(request.getStandard());
        } else {
            rules = complianceRuleRepository.findByEnabledTrue();
        }

        // Filter by category if specified
        if (request.getCategories() != null && !request.getCategories().isEmpty()) {
            rules = rules.stream()
                    .filter(r -> request.getCategories().contains(r.getCategory()))
                    .toList();
        }

        // Filter by rule codes if specified
        if (request.getRuleCodes() != null && !request.getRuleCodes().isEmpty()) {
            rules = rules.stream()
                    .filter(r -> request.getRuleCodes().contains(r.getRuleCode()))
                    .toList();
        }

        // Evaluate each rule
        List<ComplianceReportResponse.RuleResult> ruleResults = new ArrayList<>();
        List<ComplianceReportResponse.ViolationSummary> violations = new ArrayList<>();

        long compliantCount = 0;
        long nonCompliantCount = 0;
        long partialCount = 0;

        for (ComplianceRule rule : rules) {
            ComplianceReportResponse.RuleResult result = evaluateRule(rule, start, end);
            ruleResults.add(result);

            if (result.getStatus() == ComplianceStatus.COMPLIANT) {
                compliantCount++;
            } else if (result.getStatus() == ComplianceStatus.NON_COMPLIANT) {
                nonCompliantCount++;
                // Add to violations
                if (request.isIncludeDetails()) {
                    violations.add(createViolationSummary(rule, start, end));
                }
            } else if (result.getStatus() == ComplianceStatus.PARTIALLY_COMPLIANT) {
                partialCount++;
            }
        }

        // Calculate overall status
        ComplianceStatus overallStatus;
        double complianceScore;

        if (rules.isEmpty()) {
            overallStatus = ComplianceStatus.NOT_APPLICABLE;
            complianceScore = 0;
        } else {
            complianceScore = (double) compliantCount / rules.size() * 100;

            if (nonCompliantCount == 0) {
                overallStatus = ComplianceStatus.COMPLIANT;
            } else if (compliantCount == 0) {
                overallStatus = ComplianceStatus.NON_COMPLIANT;
            } else {
                overallStatus = ComplianceStatus.PARTIALLY_COMPLIANT;
            }
        }

        return ComplianceReportResponse.builder()
                .reportId(UUID.randomUUID().toString())
                .standard(request.getStandard())
                .generatedAt(LocalDateTime.now())
                .generatedBy(userId)
                .periodStart(start)
                .periodEnd(end)
                .overallStatus(overallStatus)
                .complianceScore(Math.round(complianceScore * 100.0) / 100.0)
                .totalRulesEvaluated(rules.size())
                .compliantRules(compliantCount)
                .nonCompliantRules(nonCompliantCount)
                .partiallyCompliantRules(partialCount)
                .ruleResults(ruleResults)
                .violations(violations)
                .build();
    }

    //Get all compliance rules
    @Transactional(readOnly = true)
    public List<ComplianceRule> getAllRules() {
        return complianceRuleRepository.findAll();
    }

    //Get enabled compliance rules
    @Transactional(readOnly = true)
    public List<ComplianceRule> getEnabledRules() {
        return complianceRuleRepository.findByEnabledTrue();
    }

    //Create compliance rule
    @Transactional
    public ComplianceRule createRule(ComplianceRule rule) {
        return complianceRuleRepository.save(rule);
    }

    //Update compliance rule
    @Transactional
    public ComplianceRule updateRule(UUID id, ComplianceRule updated) {
        ComplianceRule existing = complianceRuleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Rule not found: " + id));

        existing.setRuleName(updated.getRuleName());
        existing.setDescription(updated.getDescription());
        existing.setCategory(updated.getCategory());
        existing.setMonitoredActions(updated.getMonitoredActions());
        existing.setCondition(updated.getCondition());
        existing.setEnabled(updated.isEnabled());
        existing.setAlertThreshold(updated.getAlertThreshold());
        existing.setAlertSeverity(updated.getAlertSeverity());

        return complianceRuleRepository.save(existing);
    }

    //Helpers for report generation

    private ComplianceReportResponse.RuleResult evaluateRule(ComplianceRule rule, LocalDateTime start, LocalDateTime end) {
        // Count violations for this rule
        List<AuditEntry> violations = auditEntryRepository.findComplianceViolations(start, end).stream()
                .filter(e -> rule.getRuleCode().equals(e.getComplianceRule()))
                .toList();

        ComplianceStatus status;
        if (violations.isEmpty()) {
            status = ComplianceStatus.COMPLIANT;
        } else if (violations.size() >= rule.getAlertThreshold()) {
            status = ComplianceStatus.NON_COMPLIANT;
        } else {
            status = ComplianceStatus.PARTIALLY_COMPLIANT;
        }

        String lastViolation = violations.isEmpty() ? null :
                violations.get(violations.size() - 1).getTimestamp().toString();

        return ComplianceReportResponse.RuleResult.builder()
                .ruleCode(rule.getRuleCode())
                .ruleName(rule.getRuleName())
                .category(rule.getCategory())
                .status(status)
                .eventsEvaluated(violations.size())
                .violationCount(violations.size())
                .lastViolationTime(lastViolation)
                .recommendation(generateRecommendation(rule, status))
                .build();
    }

    private ComplianceReportResponse.ViolationSummary createViolationSummary(
            ComplianceRule rule, LocalDateTime start, LocalDateTime end) {

        List<AuditEntry> violations = auditEntryRepository.findComplianceViolations(start, end).stream()
                .filter(e -> rule.getRuleCode().equals(e.getComplianceRule()))
                .toList();

        // Get sample violations (max 5)
        List<AuditResponse> sampleViolations = violations.stream()
                .limit(5)
                .map(this::mapEntryToResponse)
                .toList();

        return ComplianceReportResponse.ViolationSummary.builder()
                .ruleCode(rule.getRuleCode())
                .ruleName(rule.getRuleName())
                .severity(rule.getAlertSeverity())
                .occurrences(violations.size())
                .sampleViolations(sampleViolations)
                .build();
    }

    private String generateRecommendation(ComplianceRule rule, ComplianceStatus status) {
        if (status == ComplianceStatus.COMPLIANT) {
            return "No action required. Continue monitoring.";
        } else if (status == ComplianceStatus.NON_COMPLIANT) {
            return "Immediate attention required. Review violations and implement corrective measures.";
        } else {
            return "Monitor closely. Consider reviewing security policies and user training.";
        }
    }

    private AuditResponse mapEntryToResponse(AuditEntry entry) {
        return AuditResponse.builder()
                .id(entry.getId().toString())
                .action(entry.getAction())
                .entityType(entry.getEntityType())
                .entityId(entry.getEntityId())
                .userId(entry.getUserId())
                .userName(entry.getUserName())
                .description(entry.getDescription())
                .timestamp(entry.getTimestamp())
                .build();
    }
}
