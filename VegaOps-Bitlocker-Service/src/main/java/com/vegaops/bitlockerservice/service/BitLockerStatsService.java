package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import com.vegaops.bitlockerservice.dto.response.AuditLogResponse;
import com.vegaops.bitlockerservice.dto.response.BitLockerStatsResponse;
import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import com.vegaops.bitlockerservice.repository.BitLockerMachineRepository;
import com.vegaops.bitlockerservice.repository.BitlockerAuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BitLockerStatsService {

    private final BitlockerAuditLogRepository auditLogRepository;
    private final BitLockerMachineRepository machineRepository;

    public long getTotalMachinesWithBitLocker() {
        return auditLogRepository.countDistinctComputerNames();
    }

    public long getBitLockerEnabled() {
        return machineRepository.countByStatus(BitlockerStatus.ENABLED);
    }

    public long getBitLockerDisabled() {
        return machineRepository.countByStatus(BitlockerStatus.DISABLED);
    }

    public long getKeysRetrievedToday() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        return auditLogRepository.countSuccessfulSince(startOfDay);
    }

    public long getKeysRetrievedThisWeek() {
        LocalDateTime startOfWeek = LocalDate.now()
                .minusDays(LocalDate.now().getDayOfWeek().getValue() - 1)
                .atStartOfDay();
        return auditLogRepository.countSuccessfulSince(startOfWeek);
    }

    /** Aggregated stats for the frontend dashboard. */
    public BitLockerStatsResponse getAggregatedStats() {
        long enabled = getBitLockerEnabled();
        long disabled = getBitLockerDisabled();
        long total = machineRepository.count();
        long unknown = total - enabled - disabled;

        return BitLockerStatsResponse.builder()
                .totalKeys(auditLogRepository.countSuccessfulByAction(AuditAction.BITLOCKER_KEY_RETRIEVAL))
                .recentAccesses24h(auditLogRepository.countSuccessfulSince(
                        LocalDateTime.now().minusHours(24)))
                .keysRetrievedToday(getKeysRetrievedToday())
                .keysRetrievedThisWeek(getKeysRetrievedThisWeek())
                .totalMachines(total)
                .enabledCount(enabled)
                .disabledCount(disabled)
                .unknownCount(Math.max(0, unknown))
                .encryptionStatus(getEncryptionStatusDistribution())
                .build();
    }

    /** Status distribution for pie charts. */
    public Map<String, Long> getEncryptionStatusDistribution() {
        Map<String, Long> distribution = new LinkedHashMap<>();
        for (BitlockerStatus status : BitlockerStatus.values()) {
            long count = machineRepository.countByStatus(status);
            if (count > 0) {
                distribution.put(status.name(), count);
            }
        }
        return distribution;
    }

    /** Recent audit activity for the given number of days. */
    public List<AuditLogResponse> getRecentActivity(int days) {
        LocalDateTime since = LocalDate.now().minusDays(days).atStartOfDay();
        return auditLogRepository.findByTimestampAfterOrderByTimestampDesc(since)
                .stream()
                .map(log -> AuditLogResponse.builder()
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
                        .build())
                .toList();
    }
}
