package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "superops_company_mappings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsCompanyMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "vegaops_company_id")
    private String vegaOpsCompanyId;

    @Column(name = "vegaops_company_name", nullable = false)
    private String vegaOpsCompanyName;

    @Column(name = "superops_client_id")
    private String superOpsClientId;

    @Column(name = "superops_client_name")
    private String superOpsClientName;

    @Column(name = "synced_at")
    private LocalDateTime syncedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
