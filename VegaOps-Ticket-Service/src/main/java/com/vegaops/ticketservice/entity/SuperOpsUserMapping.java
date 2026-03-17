package com.vegaops.ticketservice.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "superops_user_mappings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsUserMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // VegaOps side
    @Column(name = "vegaops_user_id", nullable = false)
    private String vegaOpsUserId;

    @Column(name = "vegaops_username")
    private String vegaOpsUsername;

    @Column(name = "vegaops_email")
    private String vegaOpsEmail;

    // SuperOps side
    @Column(name = "superops_user_id", nullable = false, unique = true)
    private String superOpsUserId;

    @Column(name = "superops_first_name")
    private String superOpsFirstName;

    @Column(name = "superops_last_name")
    private String superOpsLastName;

    @Column(name = "superops_email")
    private String superOpsEmail;

    // TECHNICIAN or REQUESTER
    @Column(name = "mapping_type", nullable = false, length = 50)
    private String mappingType;

    // For requesters — which SuperOps client they belong to
    @Column(name = "superops_client_id")
    private String superOpsClientId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
