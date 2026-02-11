package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {
        private final AuditLogRepository auditLogRepository;
        private final UserRepository userRepository;

        public List<AuditLog> getAuditLogsByUser(String userIdentifier) {
                log.info("Fetching audit logs for user: {}", userIdentifier);

                return userRepository.findByUsername(userIdentifier)
                                .or(() -> userRepository.findByEmail(userIdentifier))
                                .or(() -> userRepository.findByUserPrincipalName(userIdentifier))
                                .map(user -> {
                                        List<AuditLog> byId = auditLogRepository
                                                        .findByTargetUserId(user.getAdObjectId());
                                        List<AuditLog> byUsername = auditLogRepository
                                                        .findByTargetUsername(user.getUsername());

                                        return Stream.concat(byId.stream(), byUsername.stream())
                                                        .distinct()
                                                        .sorted((a, b) -> b.getTimestamp().compareTo(a.getTimestamp()))
                                                        .collect(Collectors.toList());
                                })
                                .orElse(List.of());
        }

        public AuditLog logAction(AuditAction action,
                        String targetUserId,
                        String targetUsername,
                        String performedBy,
                        String performedByName,
                        String ipAddress,
                        boolean success,
                        String errorMessage,
                        String details) {
                return logAction(action, targetUserId, targetUsername, performedBy, performedByName, ipAddress, success,
                                errorMessage, details, null);
        }

        public AuditLog logAction(AuditAction action,
                        String targetUserId,
                        String targetUsername,
                        String performedBy,
                        String performedByName,
                        String ipAddress,
                        boolean success,
                        String errorMessage,
                        String details,
                        String superopsActivityId) {

                AuditLog auditLog = AuditLog.builder()
                                .auditAction(action)
                                .targetUserId(targetUserId)
                                .targetUsername(targetUsername)
                                .performedBy(performedBy)
                                .performedByName(performedByName)
                                .ipAddress(ipAddress)
                                .success(success)
                                .errorMessage(errorMessage)
                                .details(details)
                                .superopsActivityId(superopsActivityId)
                                .build();

                AuditLog saved = auditLogRepository.save(auditLog);
                log.info("Audit: {} - {} on {} by {} - Success: {} - SuperOps: {}",
                                action, targetUsername, performedBy, success, details, superopsActivityId);

                return saved;
        }
}
