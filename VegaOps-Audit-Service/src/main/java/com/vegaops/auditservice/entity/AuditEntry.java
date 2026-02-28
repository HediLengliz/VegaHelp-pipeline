package com.vegaops.auditservice.entity;

import com.vegaops.auditservice.entity.enums.*;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;
@Entity
@Table(name = "audit_entries", indexes = {
        @Index(name = "idx_audit_action", columnList = "action"),
        @Index(name = "idx_audit_entity_type", columnList = "entityType"),
        @Index(name = "idx_audit_entity_id", columnList = "entityId"),
        @Index(name = "idx_audit_user_id", columnList = "userId"),
        @Index(name = "idx_audit_timestamp", columnList = "timestamp"),
        @Index(name = "idx_audit_service", columnList = "serviceName"),
        @Index(name = "idx_audit_severity", columnList = "severity"),
        @Index(name = "idx_audit_correlation", columnList = "correlationId")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private AuditAction action;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EntityType entityType;

    @Column(length = 100)
    private String entityId;

    @Column(length = 255)
    private String entityName;

    @Column(nullable = false, length = 100)
    private String userId;

    @Column(nullable = false, length = 255)
    private String userName;

    @Column(length = 255)
    private String userEmail;

    @Column(length = 50)
    private String userRole;

    @Column(length = 50)
    private String serviceName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AuditSeverity severity;

    @Column(length = 45)
    private String ipAddress;

    @Column(length = 500)
    private String userAgent;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String oldValue;

    @Column(columnDefinition = "TEXT")
    private String newValue;

    @Column(columnDefinition = "TEXT")
    private String metadata;

    @Column(nullable = false)
    private boolean success;

    @Column(columnDefinition = "TEXT")
    private String errorMessage;

    @Column(length = 100)
    private String correlationId;

    @Column(length = 100)
    private String requestId;

    @Column(length = 100)
    private String sessionId;

    @CreationTimestamp
    @Column(nullable = false)
    private LocalDateTime timestamp;

    // Compliance fields
    @Column(length = 100)
    private String complianceRule;

    private Boolean complianceViolation;
}
