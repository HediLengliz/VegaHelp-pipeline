package com.vegaops.auditservice.entity;
import com.vegaops.auditservice.entity.enums.*;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "compliance_rules")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ComplianceRule {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false, length = 50)
    private String ruleCode;

    @Column(nullable = false, length = 255)
    private String ruleName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 100)
    private String category;

    @Column(length = 100)
    private String standard; // e.g., COBIT, ISO27001, SOC2

    @Enumerated(EnumType.STRING)
    @ElementCollection
    @CollectionTable(name = "compliance_rule_actions", joinColumns = @JoinColumn(name = "rule_id"))
    @Column(name = "action")
    private java.util.List<AuditAction> monitoredActions;

    @Column(columnDefinition = "TEXT")
    private String condition; // JSON condition for rule evaluation

    @Column(nullable = false)
    private boolean enabled;

    @Column(nullable = false)
    private int alertThreshold;

    @Column(length = 50)
    private String alertSeverity;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    private String createdBy;
}