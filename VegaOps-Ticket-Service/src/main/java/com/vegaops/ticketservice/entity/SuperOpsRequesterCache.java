package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "superops_requesters")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsRequesterCache {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private String userId;

    @Column(name = "client_id", nullable = false)
    private String clientId;

    @Column(name = "first_name")
    private String firstName;

    @Column(name = "last_name")
    private String lastName;

    @Column
    private String email;

    @Column(name = "synced_at")
    private LocalDateTime syncedAt;
}
