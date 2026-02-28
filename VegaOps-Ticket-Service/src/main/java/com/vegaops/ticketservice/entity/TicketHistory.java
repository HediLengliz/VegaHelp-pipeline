package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ticket_history", indexes = {
        @Index(name = "idx_history_ticket", columnList = "ticketId"),
        @Index(name = "idx_history_created", columnList = "createdAt"),
        @Index(name = "idx_history_action", columnList = "action")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TicketHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID ticketId;

    @Column(nullable = false, length = 20)
    private String ticketNumber;

    @Column(nullable = false, length = 50)
    private String action; // CREATED, UPDATED, ASSIGNED, STATUS_CHANGED, ESCALATED, etc.

    @Column(nullable = false, length = 100)
    private String field;

    @Column(columnDefinition = "TEXT")
    private String oldValue;

    @Column(columnDefinition = "TEXT")
    private String newValue;

    @Column(nullable = false, length = 100)
    private String performedById;

    @Column(nullable = false, length = 255)
    private String performedByName;

    @Column(length = 50)
    private String performedByRole;

    @Column(length = 45)
    private String ipAddress;

    @Column(columnDefinition = "TEXT")
    private String description;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
