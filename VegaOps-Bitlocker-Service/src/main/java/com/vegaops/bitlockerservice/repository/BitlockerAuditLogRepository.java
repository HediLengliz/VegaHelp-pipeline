package com.vegaops.bitlockerservice.repository;

import com.vegaops.bitlockerservice.domain.entity.BitlockerAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface BitlockerAuditLogRepository extends JpaRepository<BitlockerAuditLog, UUID> {

    List<BitlockerAuditLog> findByComputerNameOrderByTimestampDesc(String computerName);

    List<BitlockerAuditLog> findByPerformedByOrderByTimestampDesc(String performedBy);

    List<BitlockerAuditLog> findByTimestampBetweenOrderByTimestampDesc(LocalDateTime start, LocalDateTime end);

    List<BitlockerAuditLog> findTop50ByOrderByTimestampDesc();
}
