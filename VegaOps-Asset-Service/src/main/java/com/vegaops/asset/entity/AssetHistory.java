package com.vegaops.asset.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "asset_history", indexes = {
        @Index(name = "idx_asset_history_asset", columnList = "assetId"),
        @Index(name = "idx_asset_history_timestamp", columnList = "timestamp"),
        @Index(name = "idx_asset_history_action", columnList = "action")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssetHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID assetId;

    @Column(length = 50)
    private String assetTag;

    @Column(length = 255)
    private String hostname;

    @Column(nullable = false, length = 50)
    private String action;

    @Column(length = 100)
    private String field;

    @Column(columnDefinition = "TEXT")
    private String oldValue;

    @Column(columnDefinition = "TEXT")
    private String newValue;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String changes; // JSON for multiple field changes

    @Column(nullable = false, length = 100)
    private String performedById;

    @Column(nullable = false, length = 255)
    private String performedByName;

    @Column(length = 45)
    private String ipAddress;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime timestamp;
}