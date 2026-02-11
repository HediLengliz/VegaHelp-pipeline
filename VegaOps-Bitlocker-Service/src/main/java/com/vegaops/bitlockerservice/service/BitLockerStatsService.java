package com.vegaops.bitlockerservice.service;

import com.vegaops.bitlockerservice.repository.BitlockerAuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class BitLockerStatsService {

    private final BitlockerAuditLogRepository auditLogRepository;

    public Long getTotalMachinesWithBitLocker() {
        // Count distinct computer names from audit logs
        return auditLogRepository.findAll()
                .stream()
                .map(log -> log.getComputerName())
                .distinct()
                .count();
    }

    public Long getBitLockerEnabled() {
        // This would require storing BitLocker status in database
        // For now, return count of successful key retrievals as proxy
        return auditLogRepository.findAll()
                .stream()
                .filter(log -> log.isSuccess())
                .map(log -> log.getComputerName())
                .distinct()
                .count();
    }

    public Long getBitLockerDisabled() {
        // This would require storing BitLocker status in database
        // For now, return 0 as we don't track disabled status yet
        return 0L;
    }

    public Long getKeysRetrievedToday() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        return auditLogRepository.findAll()
                .stream()
                .filter(log -> log.getTimestamp().isAfter(startOfDay))
                .filter(log -> log.isSuccess())
                .count();
    }

    public Long getKeysRetrievedThisWeek() {
        LocalDateTime startOfWeek = LocalDate.now()
                .minusDays(LocalDate.now().getDayOfWeek().getValue() - 1)
                .atStartOfDay();
        return auditLogRepository.findAll()
                .stream()
                .filter(log -> log.getTimestamp().isAfter(startOfWeek))
                .filter(log -> log.isSuccess())
                .count();
    }
}
