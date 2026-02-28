package com.vegaops.auditservice.service;

import com.vegaops.auditservice.entity.enums.AuditAction;
import com.vegaops.auditservice.repository.AuditEntryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditStatsService {

        private final AuditEntryRepository auditEntryRepository;

        // High-risk actions that require special attention
        private static final List<AuditAction> HIGH_RISK_ACTIONS = Arrays.asList(
                        AuditAction.USER_DELETED,
                        AuditAction.ROLE_ASSIGNED,
                        AuditAction.ROLE_REVOKED,
                        AuditAction.PERMISSION_CHANGED,
                        AuditAction.CONFIG_CHANGED,
                        AuditAction.DATA_EXPORT,
                        AuditAction.UNAUTHORIZED_ACCESS,
                        AuditAction.AD_ACCOUNT_UNLOCK,
                        AuditAction.BULK_OPERATION);

        public Long getTotalAuditLogsCount() {
                return auditEntryRepository.count();
        }

        public Map<String, Long> getAuditLogsByAction(int days) {
                LocalDateTime startDate = LocalDateTime.now().minusDays(days);
                return auditEntryRepository.findAll()
                                .stream()
                                .filter(log -> log.getTimestamp().isAfter(startDate))
                                .filter(log -> log.getAction() != null)
                                .collect(Collectors.groupingBy(
                                                log -> log.getAction().name(),
                                                Collectors.counting()));
        }

        public Map<String, Long> getAuditLogsByUser(int days) {
                LocalDateTime startDate = LocalDateTime.now().minusDays(days);
                return auditEntryRepository.findAll()
                                .stream()
                                .filter(log -> log.getTimestamp().isAfter(startDate))
                                .filter(log -> log.getUserName() != null)
                                .collect(Collectors.groupingBy(
                                                log -> log.getUserName(),
                                                Collectors.counting()));
        }

        public Long getAuditLogsToday() {
                LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
                return auditEntryRepository.findAll()
                                .stream()
                                .filter(log -> log.getTimestamp().isAfter(startOfDay))
                                .count();
        }

        public Long getAuditLogsThisWeek() {
                LocalDateTime startOfWeek = LocalDate.now()
                                .minusDays(LocalDate.now().getDayOfWeek().getValue() - 1)
                                .atStartOfDay();
                return auditEntryRepository.findAll()
                                .stream()
                                .filter(log -> log.getTimestamp().isAfter(startOfWeek))
                                .count();
        }

        public Long getHighRiskActionsThisMonth() {
                LocalDateTime startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay();
                return auditEntryRepository.findAll()
                                .stream()
                                .filter(log -> log.getTimestamp().isAfter(startOfMonth))
                                .filter(log -> log.getAction() != null && HIGH_RISK_ACTIONS.contains(log.getAction()))
                                .count();
        }
}
