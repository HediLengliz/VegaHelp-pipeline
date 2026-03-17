package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "superops_clients")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsClientCache {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "account_id", nullable = false, unique = true)
    private String accountId;

    @Column(nullable = false)
    private String name;

    @Column
    private String status;

    @Column(name = "synced_at")
    private LocalDateTime syncedAt;
}
