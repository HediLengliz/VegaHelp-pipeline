package com.vegaops.auditservice.repository;
import com.vegaops.auditservice.entity.AuditEntry;
import com.vegaops.auditservice.entity.enums.AuditAction;
import com.vegaops.auditservice.entity.enums.AuditSeverity;
import com.vegaops.auditservice.entity.enums.EntityType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface AuditEntryRepository extends JpaRepository<AuditEntry, UUID>, JpaSpecificationExecutor<AuditEntry>{

    Page<AuditEntry> findByUserId(String userId, Pageable pageable);

    Page<AuditEntry> findByEntityTypeAndEntityId(EntityType entityType, String entityId, Pageable pageable);

    Page<AuditEntry> findByAction(AuditAction action, Pageable pageable);

    Page<AuditEntry> findBySeverity(AuditSeverity severity, Pageable pageable);

    Page<AuditEntry> findByServiceName(String serviceName, Pageable pageable);

    Page<AuditEntry> findByCorrelationId(String correlationId, Pageable pageable);

    Page<AuditEntry> findByTimestampBetween(LocalDateTime start, LocalDateTime end, Pageable pageable);

    @Query("SELECT a FROM AuditEntry a WHERE a.complianceViolation = true AND a.timestamp BETWEEN :start AND :end")
    List<AuditEntry> findComplianceViolations(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a.action, COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY a.action")
    List<Object[]> countByAction(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a.entityType, COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY a.entityType")
    List<Object[]> countByEntityType(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a.severity, COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY a.severity")
    List<Object[]> countBySeverity(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a.serviceName, COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY a.serviceName")
    List<Object[]> countByService(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT a.userId, a.userName, COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY a.userId, a.userName ORDER BY COUNT(a) DESC")
    List<Object[]> findTopUsers(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end, Pageable pageable);

    @Query("SELECT COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end")
    long countByTimestampBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(a) FROM AuditEntry a WHERE a.success = true AND a.timestamp BETWEEN :start AND :end")
    long countSuccessful(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(a) FROM AuditEntry a WHERE a.success = false AND a.timestamp BETWEEN :start AND :end")
    long countFailed(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT COUNT(a) FROM AuditEntry a WHERE a.complianceViolation = true AND a.timestamp BETWEEN :start AND :end")
    long countComplianceViolations(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("SELECT FUNCTION('DATE_TRUNC', 'hour', a.timestamp), COUNT(a) FROM AuditEntry a WHERE a.timestamp BETWEEN :start AND :end GROUP BY FUNCTION('DATE_TRUNC', 'hour', a.timestamp) ORDER BY FUNCTION('DATE_TRUNC', 'hour', a.timestamp)")
    List<Object[]> countByHour(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
