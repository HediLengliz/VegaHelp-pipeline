package com.vegaops.bitlockerservice.repository;

import com.vegaops.bitlockerservice.domain.entity.BitlockerAuditLog;
import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface BitlockerAuditLogRepository extends JpaRepository<BitlockerAuditLog, UUID> {

    List<BitlockerAuditLog> findByComputerNameOrderByTimestampDesc(String computerName);

    List<BitlockerAuditLog> findTop50ByOrderByTimestampDesc();

    @Query("SELECT COUNT(DISTINCT b.computerName) FROM BitlockerAuditLog b")
    long countDistinctComputerNames();

    @Query("SELECT COUNT(DISTINCT b.computerName) FROM BitlockerAuditLog b WHERE b.success = true")
    long countDistinctComputerNamesWithSuccess();

    @Query("SELECT COUNT(b) FROM BitlockerAuditLog b WHERE b.success = true AND b.timestamp >= :since")
    long countSuccessfulSince(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(b) FROM BitlockerAuditLog b WHERE b.success = true AND b.auditAction = :action")
    long countSuccessfulByAction(@Param("action") AuditAction action);

    List<BitlockerAuditLog> findByTimestampAfterOrderByTimestampDesc(LocalDateTime since);
}
