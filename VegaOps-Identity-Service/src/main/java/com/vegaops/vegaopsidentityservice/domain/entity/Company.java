package com.vegaops.vegaopsidentityservice.domain.entity;

import com.vegaops.vegaopsidentityservice.domain.enums.CompanyStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "companies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Company {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column
    private String domain;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "ad_group_id")
    private String adGroupId;

    @Column(name = "azure_tenant_id")
    private String azureTenantId;

    @Column(name = "azure_client_id")
    private String azureClientId;

    @Column(name = "azure_client_secret")
    private String azureClientSecret;

    @Column(name = "superops_client_id")
    private String superOpsClientId;

    /** MANUAL = created in VegaOps UI, SUPEROPS = imported from SuperOps portal */
    @Column(name = "source", nullable = false)
    @Builder.Default
    private String source = "MANUAL";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CompanyStatus status;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
