package com.VegaOps.service;
import com.VegaOps.document.AuditLog;
import com.VegaOps.dto.request.CreateAuditRequest;
import com.VegaOps.dto.response.AuditResponse;
import com.VegaOps.dto.response.AuditStatsResponse;
import com.VegaOps.repository.AuditEntryRepository;
import com.VegaOps.entity.AuditEntry;
import com.VegaOps.entity.ComplianceRule;
import com.VegaOps.entity.enums.AuditSeverity;
import com.VegaOps.exception.AuditNotFoundException;
import com.VegaOps.repository.*;
import com.VegaOps.repository.elasticsearch.AuditLogElasticsearchRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {
    private final AuditEntryRepository auditEntryRepository;
    private final AuditLogElasticsearchRepository elasticsearchRepository;
    private final ComplianceRuleRepository complianceRuleRepository;
    private final ObjectMapper objectMapper;

    //Create a new audit entry
    @Transactional
    public AuditResponse createAudit(CreateAuditRequest request) {
        log.info("Creating audit entry: {} - {} - {}", request.getAction(), request.getEntityType(), request.getUserId());

        // Check compliance rules
        Boolean complianceViolation = checkComplianceRules(request);
        if (complianceViolation) {
            request.setComplianceViolation(true);
            if (request.getSeverity().getLevel() < AuditSeverity.HIGH.getLevel()) {
                request.setSeverity(AuditSeverity.HIGH);
            }
        }

        // Create PostgreSQL entry
        AuditEntry entry = createAuditEntry(request);
        entry = auditEntryRepository.save(entry);

        // Index to Elasticsearch (async)
        indexToElasticsearch(entry);

        log.info("Audit entry created: {}", entry.getId());
        return mapToResponse(entry);
    }

    //Get audit by ID
    @Transactional(readOnly = true)
    public AuditResponse getAudit(UUID id) {
        AuditEntry entry = auditEntryRepository.findById(id)
                .orElseThrow(() -> new AuditNotFoundException("Audit entry not found: " + id));
        return mapToResponse(entry);
    }

    // Get audits by user
    @Transactional(readOnly = true)
    public Page<AuditResponse> getAuditsByUser(String userId, Pageable pageable) {
        return auditEntryRepository.findByUserId(userId, pageable).map(this::mapToResponse);
    }

    //Get audits by entity
    @Transactional(readOnly = true)
    public Page<AuditResponse> getAuditsByEntity(String entityType, String entityId, Pageable pageable) {
        return auditEntryRepository.findByEntityTypeAndEntityId(
                com.VegaOps.entity.enums.EntityType.valueOf(entityType),
                entityId,
                pageable
        ).map(this::mapToResponse);
    }

    //Get audits by correlation ID
    @Transactional(readOnly = true)
    public Page<AuditResponse> getAuditsByCorrelation(String correlationId, Pageable pageable) {
        return auditEntryRepository.findByCorrelationId(correlationId, pageable).map(this::mapToResponse);
    }

    //Get audits by service
    @Transactional(readOnly = true)
    public Page<AuditResponse> getAuditsByService(String serviceName, Pageable pageable) {
        return auditEntryRepository.findByServiceName(serviceName, pageable).map(this::mapToResponse);
    }

    //Get audits by time range
    @Transactional(readOnly = true)
    public Page<AuditResponse> getAuditsByTimeRange(LocalDateTime start, LocalDateTime end, Pageable pageable) {
        return auditEntryRepository.findByTimestampBetween(start, end, pageable).map(this::mapToResponse);
    }
     //Get audit statistics
    @Transactional(readOnly = true)
    public AuditStatsResponse getStats(LocalDateTime start, LocalDateTime end) {
        if (start == null) start = LocalDateTime.now().minusDays(7);
        if (end == null) end = LocalDateTime.now();

        long total = auditEntryRepository.countByTimestampBetween(start, end);
        long successful = auditEntryRepository.countSuccessful(start, end);
        long failed = auditEntryRepository.countFailed(start, end);
        long violations = auditEntryRepository.countComplianceViolations(start, end);

        // Get counts by action
        Map<String, Long> byAction = auditEntryRepository.countByAction(start, end).stream()
                .collect(Collectors.toMap(
                        arr -> arr[0].toString(),
                        arr -> (Long) arr[1]
                ));

        // Get counts by entity type
        Map<String, Long> byEntityType = auditEntryRepository.countByEntityType(start, end).stream()
                .collect(Collectors.toMap(
                        arr -> arr[0].toString(),
                        arr -> (Long) arr[1]
                ));

        // Get counts by severity
        Map<String, Long> bySeverity = auditEntryRepository.countBySeverity(start, end).stream()
                .collect(Collectors.toMap(
                        arr -> arr[0].toString(),
                        arr -> (Long) arr[1]
                ));

        // Get counts by service
        Map<String, Long> byService = auditEntryRepository.countByService(start, end).stream()
                .collect(Collectors.toMap(
                        arr -> arr[0] != null ? arr[0].toString() : "unknown",
                        arr -> (Long) arr[1]
                ));

        // Get top users
        List<AuditStatsResponse.TopUser> topUsers = auditEntryRepository
                .findTopUsers(start, end, PageRequest.of(0, 10)).stream()
                .map(arr -> AuditStatsResponse.TopUser.builder()
                        .userId((String) arr[0])
                        .userName((String) arr[1])
                        .actionCount((Long) arr[2])
                        .build())
                .toList();

        return AuditStatsResponse.builder()
                .totalAudits(total)
                .successfulOperations(successful)
                .failedOperations(failed)
                .complianceViolations(violations)
                .successRate(total > 0 ? (double) successful / total * 100 : 0)
                .auditsByAction(byAction)
                .auditsByEntityType(byEntityType)
                .auditsBySeverity(bySeverity)
                .auditsByService(byService)
                .topUsers(topUsers)
                .periodStart(start.toString())
                .periodEnd(end.toString())
                .build();
    }

    //Get compliance violations
    @Transactional(readOnly = true)
    public List<AuditResponse> getComplianceViolations(LocalDateTime start, LocalDateTime end) {
        if (start == null) start = LocalDateTime.now().minusDays(7);
        if (end == null) end = LocalDateTime.now();

        return auditEntryRepository.findComplianceViolations(start, end).stream()
                .map(this::mapToResponse)
                .toList();
    }

    //Helper Methods
    private AuditEntry createAuditEntry(CreateAuditRequest request) {
        String metadataJson = null;
        if (request.getMetadata() != null) {
            try {
                metadataJson = objectMapper.writeValueAsString(request.getMetadata());
            } catch (JsonProcessingException e) {
                log.warn("Failed to serialize metadata: {}", e.getMessage());
            }
        }

        return AuditEntry.builder()
                .action(request.getAction())
                .entityType(request.getEntityType())
                .entityId(request.getEntityId())
                .entityName(request.getEntityName())
                .userId(request.getUserId())
                .userName(request.getUserName())
                .userEmail(request.getUserEmail())
                .userRole(request.getUserRole())
                .serviceName(request.getServiceName())
                .severity(request.getSeverity())
                .ipAddress(request.getIpAddress())
                .userAgent(request.getUserAgent())
                .description(request.getDescription())
                .oldValue(request.getOldValue())
                .newValue(request.getNewValue())
                .metadata(metadataJson)
                .success(request.isSuccess())
                .errorMessage(request.getErrorMessage())
                .correlationId(request.getCorrelationId())
                .requestId(request.getRequestId())
                .sessionId(request.getSessionId())
                .complianceRule(request.getComplianceRule())
                .complianceViolation(request.getComplianceViolation())
                .build();
    }

    @Async
    protected void indexToElasticsearch(AuditEntry entry) {
        try {
            AuditLog log = AuditLog.builder()
                    .id(entry.getId().toString())
                    .action(entry.getAction().name())
                    .entityType(entry.getEntityType().name())
                    .entityId(entry.getEntityId())
                    .entityName(entry.getEntityName())
                    .userId(entry.getUserId())
                    .userName(entry.getUserName())
                    .userEmail(entry.getUserEmail())
                    .userRole(entry.getUserRole())
                    .serviceName(entry.getServiceName())
                    .severity(entry.getSeverity().name())
                    .ipAddress(entry.getIpAddress())
                    .userAgent(entry.getUserAgent())
                    .description(entry.getDescription())
                    .oldValue(entry.getOldValue())
                    .newValue(entry.getNewValue())
                    .success(entry.isSuccess())
                    .errorMessage(entry.getErrorMessage())
                    .correlationId(entry.getCorrelationId())
                    .requestId(entry.getRequestId())
                    .sessionId(entry.getSessionId())
                    .timestamp(entry.getTimestamp())
                    .complianceRule(entry.getComplianceRule())
                    .complianceViolation(entry.getComplianceViolation())
                    .build();

            elasticsearchRepository.save(log);
        } catch (Exception e) {
            log.error("Failed to index audit to Elasticsearch: {}", e.getMessage());
        }
    }

    private Boolean checkComplianceRules(CreateAuditRequest request) {
        List<ComplianceRule> rules = complianceRuleRepository.findRulesForAction(request.getAction());

        for (ComplianceRule rule : rules) {
            // Simple rule checking - can be extended with more complex logic
            if (evaluateRule(rule, request)) {
                request.setComplianceRule(rule.getRuleCode());
                return true;
            }
        }

        return false;
    }

    private boolean evaluateRule(ComplianceRule rule, CreateAuditRequest request) {
        // Basic rule evaluation - extend as needed
        // For now, just check if action is in monitored actions and success is false
        if (rule.getMonitoredActions().contains(request.getAction())) {
            // Check for failed security operations
            return !request.isSuccess() &&
                    (request.getAction().name().contains("LOGIN") ||
                            request.getAction().name().contains("UNAUTHORIZED"));
        }
        return false;
    }

    private AuditResponse mapToResponse(AuditEntry entry) {
        Map<String, Object> metadata = null;
        if (entry.getMetadata() != null) {
            try {
                metadata = objectMapper.readValue(entry.getMetadata(), Map.class);
            } catch (JsonProcessingException e) {
                log.warn("Failed to deserialize metadata: {}", e.getMessage());
            }
        }

        return AuditResponse.builder()
                .id(entry.getId().toString())
                .action(entry.getAction())
                .entityType(entry.getEntityType())
                .entityId(entry.getEntityId())
                .entityName(entry.getEntityName())
                .userId(entry.getUserId())
                .userName(entry.getUserName())
                .userEmail(entry.getUserEmail())
                .userRole(entry.getUserRole())
                .serviceName(entry.getServiceName())
                .severity(entry.getSeverity())
                .ipAddress(entry.getIpAddress())
                .userAgent(entry.getUserAgent())
                .description(entry.getDescription())
                .oldValue(entry.getOldValue())
                .newValue(entry.getNewValue())
                .metadata(metadata)
                .success(entry.isSuccess())
                .errorMessage(entry.getErrorMessage())
                .correlationId(entry.getCorrelationId())
                .requestId(entry.getRequestId())
                .sessionId(entry.getSessionId())
                .timestamp(entry.getTimestamp())
                .complianceRule(entry.getComplianceRule())
                .complianceViolation(entry.getComplianceViolation())
                .build();
    }
}
