package com.vegaops.asset.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "bitlocker_keys", indexes = {
        @Index(name = "idx_bitlocker_asset", columnList = "assetId"),
        @Index(name = "idx_bitlocker_asset_tag", columnList = "assetTag"),
        @Index(name = "idx_bitlocker_recovery_key_id", columnList = "recoveryKeyId", unique = true),
        @Index(name = "idx_bitlocker_hostname", columnList = "hostname")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BitlockerKey {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID assetId;

    @Column(length = 50)
    private String assetTag;

    @Column(length = 255)
    private String hostname;

    @Column(unique = true, nullable = false, length = 100)
    private String recoveryKeyId;

    // Encrypted recovery key - should be encrypted at rest
    @Column(nullable = false, length = 100)
    private String recoveryKey;

    @Column(length = 100)
    private String volumeId;

    @Column(length = 10)
    private String volumeLetter;

    @Column(length = 50)
    private String encryptionMethod;

    private LocalDateTime keyCreatedDate;

    private LocalDateTime keyBackupDate;

    @Column(length = 255)
    private String backedUpBy;

    @Column(length = 50)
    private String backupSource; // AD, Azure AD, Manual

    // Access tracking
    @Column(nullable = false)
    @Builder.Default
    private int accessCount = 0;

    private LocalDateTime lastAccessedAt;

    @Column(length = 255)
    private String lastAccessedBy;

    @Column(length = 500)
    private String lastAccessReason;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Version
    private Long version;
}