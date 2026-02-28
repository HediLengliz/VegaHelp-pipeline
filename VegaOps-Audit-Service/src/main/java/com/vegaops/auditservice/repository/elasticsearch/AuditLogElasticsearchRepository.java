package com.vegaops.auditservice.repository.elasticsearch;
import com.vegaops.auditservice.document.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.elasticsearch.annotations.Query;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
@Repository
public interface AuditLogElasticsearchRepository extends ElasticsearchRepository<AuditLog, String> {
    Page<AuditLog> findByUserId(String userId, Pageable pageable);

    Page<AuditLog> findByAction(String action, Pageable pageable);

    Page<AuditLog> findByEntityType(String entityType, Pageable pageable);

    Page<AuditLog> findByServiceName(String serviceName, Pageable pageable);

    Page<AuditLog> findByCorrelationId(String correlationId, Pageable pageable);

    @Query("{\"bool\": {\"must\": [{\"match\": {\"description\": \"?0\"}}]}}")
    Page<AuditLog> searchByDescription(String query, Pageable pageable);

    @Query("{\"bool\": {\"must\": [{\"range\": {\"timestamp\": {\"gte\": \"?0\", \"lte\": \"?1\"}}}]}}")
    Page<AuditLog> findByTimestampBetween(LocalDateTime start, LocalDateTime end, Pageable pageable);

    List<AuditLog> findByComplianceViolationTrue();
}
