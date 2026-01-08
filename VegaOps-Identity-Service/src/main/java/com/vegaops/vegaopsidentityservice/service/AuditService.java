package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {
    private final AuditLogRepository auditLogRepository;

    public AuditLog logAction(AuditAction action,
                              String targetUserId,
                              String targetUsername,
                              String performedBy,
                              String performedByName,
                              String ipAddress,
                              boolean success,
                              String errorMessage,
                              String details) {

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
                .build();

        AuditLog saved = auditLogRepository.save(auditLog);
        log.info("Audit: {} - {} on {} by {} - Success: {}",
                action, targetUsername, performedBy, success, details);

        return saved;
    }
}
