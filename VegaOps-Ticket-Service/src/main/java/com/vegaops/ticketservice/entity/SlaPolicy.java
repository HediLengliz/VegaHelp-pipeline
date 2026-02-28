package com.vegaops.ticketservice.entity;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;
@Entity
@Table(name = "sla_policies", indexes = {
        @Index(name = "idx_sla_priority", columnList = "priority"),
        @Index(name = "idx_sla_enabled", columnList = "enabled")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaPolicy {
        @Id
        @GeneratedValue(strategy = GenerationType.UUID)
        private UUID id;

        @Column(unique = true, nullable = false, length = 100)
        private String name;

        @Column(length = 500)
        private String description;

        @Enumerated(EnumType.STRING)
        @Column(nullable = false, length = 20)
        private TicketPriority priority;

        // Response time in minutes
        @Column(nullable = false)
        private int responseTimeMinutes;

        // Resolution time in minutes
        @Column(nullable = false)
        private int resolutionTimeMinutes;

        // Escalation time in minutes (when to escalate if not responded)
        private int escalationTimeMinutes;

        // Business hours only (9 AM - 5 PM)
        @Column(nullable = false)
        @Builder.Default
        private boolean businessHoursOnly = true;

        @Column(nullable = false)
        @Builder.Default
        private boolean enabled = true;

        @CreationTimestamp
        private LocalDateTime createdAt;

        @UpdateTimestamp
        private LocalDateTime updatedAt;

        @Column(length = 100)
        private String createdBy;
}
