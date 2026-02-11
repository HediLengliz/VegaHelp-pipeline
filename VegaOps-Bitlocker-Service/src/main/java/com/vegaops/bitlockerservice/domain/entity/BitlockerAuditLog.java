package com.vegaops.bitlockerservice.domain.entity;

import com.vegaops.bitlockerservice.domain.enums.AuditAction;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bitlocker_audit_logs", indexes = {
        @Index(name = "idx_bl_audit_computer", columnList = "computer_name"),
        @Index(name = "idx_bl_audit_performed_by", columnList = "performed_by"),
        @Index(name = "idx_bl_audit_timestamp", columnList = "timestamp")
})
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BitlockerAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(name = "audit_action", nullable = false, length = 50)
    private AuditAction auditAction;

    @Column(name = "computer_name", nullable = false, length = 100)
    private String computerName;

    @Column(name = "performed_by", nullable = false, length = 100)
    private String performedBy;

    @Column(name = "performed_by_name", length = 255)
    private String performedByName;

    @Column(name = "ip_address", length = 50)
    private String ipAddress;

    @Column(nullable = false)
    private boolean success;

    @Column(name = "keys_found")
    private int keysFound;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "superops_activity_id", length = 100)
    private String superopsActivityId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime timestamp;
}
