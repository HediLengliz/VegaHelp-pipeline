package com.vegaops.vegaopsidentityservice.domain.entity;

import com.vegaops.vegaopsidentityservice.domain.enums.AuditAction;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AuditAction auditAction;

    @Column(name = "target_user_id")
    private String targetUserId;

    @Column(name = "target_username")
    private String targetUsername;

    @Column(name = "performed_by", nullable = false)
    private String performedBy;

    @Column(name = "performed_by_name")
    private String performedByName;

    @Column(name = "ip_address")
    private String ipAddress;

    @Column(nullable = false)
    private Boolean success;

    @Column(name = "error_message")
    private String errorMessage;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(name = "superops_activity_id")
    private String superopsActivityId;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime timestamp;
}
