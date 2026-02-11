package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.domain.entity.BitlockerAuditLog;
import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.response.AuditLogResponse;
import com.vegaops.bitlockerservice.repository.BitlockerAuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {

    private final BitlockerAuditLogRepository auditLogRepository;

    public BitlockerAuditLog logAction(AuditAction action,
                                        String computerName,
                                        String performedBy,
                                        String performedByName,
                                        String ipAddress,
                                        boolean success,
                                        int keysFound,
                                        String errorMessage,
                                        String details,
                                        String superopsActivityId) {

        BitlockerAuditLog auditLog = BitlockerAuditLog.builder()
                .auditAction(action)
                .computerName(computerName)
                .performedBy(performedBy)
                .performedByName(performedByName)
                .ipAddress(ipAddress)
                .success(success)
                .keysFound(keysFound)
                .errorMessage(errorMessage)
                .details(details)
                .superopsActivityId(superopsActivityId)
                .build();

        BitlockerAuditLog saved = auditLogRepository.save(auditLog);
        log.info("Audit: {} - Computer: {} by {} - Success: {} - Keys: {}",
                action, computerName, performedBy, success, keysFound);

        return saved;
    }

    public List<AuditLogResponse> getAuditLogsByComputer(String computerName) {
        return auditLogRepository.findByComputerNameOrderByTimestampDesc(computerName)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<AuditLogResponse> getRecentAuditLogs() {
        return auditLogRepository.findTop50ByOrderByTimestampDesc()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private AuditLogResponse toResponse(BitlockerAuditLog log) {
        return AuditLogResponse.builder()
                .id(log.getId())
                .auditAction(log.getAuditAction().name())
                .computerName(log.getComputerName())
                .performedBy(log.getPerformedBy())
                .performedByName(log.getPerformedByName())
                .ipAddress(log.getIpAddress())
                .success(log.isSuccess())
                .keysFound(log.getKeysFound())
                .errorMessage(log.getErrorMessage())
                .details(log.getDetails())
                .timestamp(log.getTimestamp())
                .build();
    }
}
