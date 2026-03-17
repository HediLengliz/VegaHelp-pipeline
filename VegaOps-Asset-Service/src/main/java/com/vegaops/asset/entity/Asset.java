package com.vegaops.asset.entity;

import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import com.vegaops.asset.entity.enums.FormFactor;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "assets", indexes = {
        @Index(name = "idx_asset_tag", columnList = "assetTag", unique = true),
        @Index(name = "idx_asset_hostname", columnList = "hostname"),
        @Index(name = "idx_asset_serial", columnList = "serialNumber", unique = true),
        @Index(name = "idx_asset_type", columnList = "assetType"),
        @Index(name = "idx_asset_status", columnList = "status"),
        @Index(name = "idx_asset_assigned_user", columnList = "assignedUserId"),
        @Index(name = "idx_asset_department", columnList = "department"),
        @Index(name = "idx_asset_location", columnList = "location")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Asset {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false, length = 50)
    private String assetTag;

    @Column(nullable = false, length = 255)
    private String hostname;

    @Column(unique = true, nullable = false, length = 100)
    private String serialNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AssetType assetType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AssetStatus status;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private FormFactor formFactor;

    // CLASSIFICATION (WMI Data)

    @Column(length = 100)
    private String manufacturer;

    @Column(length = 100)
    private String model;

    @Column(length = 50)
    private String modelVersion;

    // HARDWARE - CPU

    @Column(length = 255)
    private String cpuName;

    @Column(length = 100)
    private String cpuManufacturer;

    private Integer cpuCores;

    private Integer cpuThreads;

    @Column(name = "cpu_speed_ghz")
    private Double cpuSpeedGHz;

    // HARDWARE - MEMORY

    @Column(name = "total_memory_gb")
    private Long totalMemoryGB;

    private Integer memorySlots;

    @Column(length = 20)
    private String memoryType;

    // HARDWARE - STORAGE (Summary)

    @Column(name = "total_storage_gb")
    private Long totalStorageGB;

    @Column(length = 20)
    private String primaryStorageType; // SSD, HDD, NVMe

    // HARDWARE - GPU

    @Column(length = 255)
    private String gpuName;

    @Column(length = 100)
    private String gpuManufacturer;

    @Column(name = "gpu_memory_gb")
    private Long gpuMemoryGB;

    // HARDWARE - BATTERY (for laptops)

    @Column(nullable = false)
    @Builder.Default
    private boolean hasBattery = false;

    @Column(name = "battery_design_capacity_mwh")
    private Integer batteryDesignCapacityMWh;

    @Column(name = "battery_full_charge_capacity_mwh")
    private Integer batteryFullChargeCapacityMWh;

    @Column(name = "battery_health_percentage")
    private Integer batteryHealthPercentage;

    @Column(name = "battery_cycle_count")
    private Integer batteryCycleCount;

    @Column(name = "battery_status", length = 30)
    private String batteryStatus; // OK, Degraded, Replace

    // OPERATING SYSTEM

    @Column(length = 100)
    private String osName;

    @Column(length = 50)
    private String osVersion;

    @Column(length = 50)
    private String osBuildNumber;

    @Column(length = 20)
    private String osArchitecture;

    private LocalDateTime osInstallDate;

    @Column(name = "os_last_boot_time")
    private LocalDateTime lastBootTime;

    // NETWORK

    @Column(length = 45)
    private String ipAddress;

    @Column(length = 17)
    private String macAddress;

    @Column(length = 255)
    private String domainName;

    @Column(nullable = false)
    @Builder.Default
    private boolean isDomainJoined = false;

    // ACTIVE DIRECTORY INTEGRATION

    @Column(length = 100)
    private String adObjectGuid;

    @Column(length = 500)
    private String distinguishedName;

    @Column(length = 500)
    private String canonicalName;

    private LocalDateTime lastAdSync;

    @Column(length = 50)
    private String adSyncStatus; // SYNCED, NOT_SYNCED, ERROR

    private LocalDateTime lastLogonDate;

    private Boolean isAdEnabled;

    @Column(length = 200)
    private String adLocation;

    @Column(length = 100)
    private String platform; // OS Platform (e.g., "Windows Server 2022")

    @Column(length = 50)
    private String platformVersion; // OS Version (e.g., "10.0 (20348)")

    @Column(length = 45)
    private String publicIp; // Public/external IP address

    @Column(length = 45)
    private String gateway;

    @Column(length = 100)
    private String platformFamily; // e.g. "Standalone Workstation"

    @Column(length = 50)
    private String platformCategory; // e.g. "WORKSTATION", "SERVER"

    // SUPEROPS RMM SYNC

    @Column(name = "superops_id", unique = true, length = 50)
    private String superOpsId;

    @Column(name = "superops_client_id", length = 50)
    private String superOpsClientId;

    @Column(name = "superops_client_name", length = 255)
    private String superOpsClientName;

    @Column(name = "superops_site_id", length = 50)
    private String superOpsSiteId;

    @Column(name = "superops_site_name", length = 255)
    private String superOpsSiteName;

    @Column(name = "superops_agent_version", length = 50)
    private String superOpsAgentVersion;

    @Column(name = "superops_patch_status", length = 100)
    private String superOpsPatchStatus;

    @Column(name = "superops_logged_in_user", length = 255)
    private String superOpsLoggedInUser;

    @Column(name = "superops_requester_name", length = 255)
    private String superOpsRequesterName;

    @Column(name = "superops_requester_email", length = 255)
    private String superOpsRequesterEmail;

    @Column(name = "superops_uptime", length = 100)
    private String superOpsUptime;

    @Column(name = "superops_asset_class", length = 100)
    private String superOpsAssetClass;

    @Column(name = "superops_device_category", length = 100)
    private String superOpsDeviceCategory;

    @Column(name = "superops_last_communicated_time")
    private LocalDateTime superOpsLastCommunicatedTime;

    // BITLOCKER

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private BitlockerStatus bitlockerStatus;

    @Column(length = 10)
    private String bitlockerProtectedVolume;

    @Column(length = 50)
    private String bitlockerEncryptionMethod;

    private Integer bitlockerEncryptionPercentage;

    // ASSIGNMENT
    @Column(length = 100)
    private String assignedUserId;

    @Column(length = 255)
    private String assignedUserName;

    @Column(length = 255)
    private String assignedUserEmail;

    @Column(length = 100)
    private String department;

    @Column(length = 100)
    private String location;

    @Column(length = 100)
    private String building;

    @Column(length = 20)
    private String floor;

    @Column(length = 50)
    private String room;

    // MANAGEMENT

    @Column(length = 100)
    private String intuneDeviceId;

    @Column(length = 100)
    private String azureAdDeviceId;

    private LocalDateTime lastSyncDate;

    private LocalDateTime lastSeenDate;

    @Column(length = 45)
    private String lastSeenIp;

    // PURCHASE INFO
    private LocalDateTime purchaseDate;

    private Double purchasePrice;

    @Column(length = 10)
    private String purchaseCurrency;

    @Column(length = 255)
    private String purchaseVendor;

    @Column(length = 100)
    private String invoiceNumber;

    @Column(length = 100)
    private String poNumber;

    private LocalDateTime warrantyEndDate;

    @Column(length = 50)
    private String warrantyType;

    // TAGS & CUSTOM FIELDS

    @ElementCollection
    @CollectionTable(name = "asset_tags", joinColumns = @JoinColumn(name = "asset_id"))
    @Column(name = "tag", length = 50)
    @Builder.Default
    private List<String> tags = new ArrayList<>();

    @Column(columnDefinition = "TEXT")
    private String customFields; // JSON

    @Column(columnDefinition = "TEXT")
    private String notes;

    // STORAGE DEVICES (OneToMany)

    @OneToMany(mappedBy = "asset", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<StorageDevice> storageDevices = new ArrayList<>();

    // AUDIT

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 100)
    private String createdBy;

    @Column(length = 100)
    private String updatedBy;

    @Version
    private Long version;

    // HELPER METHODS
    public void addStorageDevice(StorageDevice device) {
        storageDevices.add(device);
        device.setAsset(this);
    }

    public void removeStorageDevice(StorageDevice device) {
        storageDevices.remove(device);
        device.setAsset(null);
    }

    public boolean isAssigned() {
        return assignedUserId != null && !assignedUserId.isEmpty();
    }

    public boolean isUnderWarranty() {
        return warrantyEndDate != null && warrantyEndDate.isAfter(LocalDateTime.now());
    }
}
