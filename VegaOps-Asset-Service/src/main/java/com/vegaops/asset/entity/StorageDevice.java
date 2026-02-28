package com.vegaops.asset.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "asset_storage_devices")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StorageDevice {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Asset asset;

    @Column(length = 255)
    private String deviceName;

    @Column(length = 20)
    private String deviceType; // SSD, HDD, NVMe

    @Column(name = "capacity_gb")
    private Long capacityGB;

    @Column(length = 100)
    private String serialNumber;

    private Integer healthPercentage;

    @Column(length = 100)
    private String interfaceType; // SATA, NVMe, USB
}