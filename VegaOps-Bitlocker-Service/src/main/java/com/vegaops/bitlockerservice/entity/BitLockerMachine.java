package com.vegaops.bitlockerservice.entity;

import com.vegaops.bitlockerservice.entity.enums.BitlockerStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bitlocker_machines", indexes = {
        @Index(name = "idx_computer_name", columnList = "computerName", unique = true),
        @Index(name = "idx_user_id", columnList = "userId"),
        @Index(name = "idx_status", columnList = "status")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BitLockerMachine {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false, length = 255)
    private String computerName;

    @Column(length = 100)
    private String userId;

    @Column(length = 255)
    private String userName;

    @Column(length = 255)
    private String userEmail;

    @Column(length = 100)
    private String adUsername;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private BitlockerStatus status;

    private LocalDateTime lastChecked;

    private LocalDateTime enabledAt;

    private LocalDateTime disabledAt;

    @Column(length = 50)
    private String encryptionMethod;

    private Integer encryptionPercentage;

    @Column(length = 100)
    private String protectedVolume;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 100)
    private String createdBy;

    @Column(length = 100)
    private String updatedBy;

    /** VegaOps company ID — links machine to a company's Azure AD tenant for Intune operations */
    @Column(name = "company_id", length = 100)
    private String companyId;

    /** SuperOps asset ID — used for RMM portal API calls */
    @Column(name = "superops_asset_id", length = 100)
    private String superOpsAssetId;

    // Helper methods
    public boolean isEnabled() {
        return BitlockerStatus.ENABLED.equals(status);
    }

    public boolean isDisabled() {
        return BitlockerStatus.DISABLED.equals(status);
    }

    public void markAsEnabled(String encryptionMethod) {
        this.status = BitlockerStatus.ENABLED;
        this.enabledAt = LocalDateTime.now();
        this.encryptionMethod = encryptionMethod;
        this.lastChecked = LocalDateTime.now();
    }

    public void markAsDisabled() {
        this.status = BitlockerStatus.DISABLED;
        this.disabledAt = LocalDateTime.now();
        this.lastChecked = LocalDateTime.now();
    }
}
