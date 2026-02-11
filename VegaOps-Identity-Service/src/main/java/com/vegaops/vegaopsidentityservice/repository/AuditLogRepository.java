package com.vegaops.vegaopsidentityservice.repository;

import com.vegaops.vegaopsidentityservice.domain.entity.AuditLog;
import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    List<AuditLog> findByTargetUserId(String targetUserId);

    List<AuditLog> findByTargetUsername(String targetUsername);

    List<AuditLog> findByPerformedBy(String performedBy);

    List<AuditLog> findByAuditAction(AuditAction auditAction);

    Page<AuditLog> findByTimestampBetween(LocalDateTime start, LocalDateTime end, Pageable pageable);

    List<AuditLog> findTop10ByOrderByTimestampDesc();
}
