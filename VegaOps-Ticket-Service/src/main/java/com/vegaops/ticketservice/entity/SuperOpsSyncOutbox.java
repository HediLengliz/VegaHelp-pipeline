package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Transactional outbox entry for reliable VegaOps → SuperOps push sync.
 *
 * Written in the SAME transaction as the ticket save so the push operation
 * is never lost — even if the service crashes immediately after.
 * OutboxProcessor picks up PENDING entries every 5 seconds and retries
 * with exponential backoff up to maxAttempts.
 */
@Entity
@Table(name = "superops_sync_outbox")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsSyncOutbox {

    public enum Operation { CREATE, UPDATE_STATUS, UPDATE_FIELDS, DELETE, COMMENT }
    public enum Status    { PENDING, PROCESSING, DONE, FAILED }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID ticketId;

    @Column(length = 20)
    private String ticketNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Operation operation;

    @Column(columnDefinition = "TEXT")
    private String payload; // JSON — operation-specific data

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private Status status = Status.PENDING;

    @Builder.Default
    private int attempts = 0;

    @Builder.Default
    private int maxAttempts = 5;

    @Builder.Default
    private LocalDateTime nextRetryAt = LocalDateTime.now();

    @Column(columnDefinition = "TEXT")
    private String lastError;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime processedAt;
}
