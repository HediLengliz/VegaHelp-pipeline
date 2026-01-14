package com.vegaops.asset.dto.response;

import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import com.vegaops.asset.entity.enums.FormFactor;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class AssetResponse {

    private UUID id;
    private String assetTag;
    private String hostname;
    private String serialNumber;

    private AssetType assetType;
    private String assetTypeDisplayName;

    private AssetStatus status;
    private String statusDisplayName;

    private FormFactor formFactor;
    private String formFactorDisplayName;

    // Classification
    private String manufacturer;
    private String model;
    private String modelVersion;

    // Hardware summary
    private String cpuSummary;
    private String memorySummary;
    private String storageSummary;
    private String gpuSummary;
    private BatteryResponse battery;

    // Full hardware details
    private String cpuName;
    private String cpuManufacturer;
    private Integer cpuCores;
    private Integer cpuThreads;
    private Double cpuSpeedGHz;
    private Long totalMemoryGB;
    private String memoryType;
    private Long totalStorageGB;
    private String primaryStorageType;
    private String gpuName;
    private Long gpuMemoryGB;

    // Storage devices
    private List<StorageDeviceResponse> storageDevices;

    // OS
    private String osName;
    private String osVersion;
    private String osBuildNumber;
    private String osArchitecture;
    private LocalDateTime lastBootTime;

    // Network
    private String ipAddress;
    private String macAddress;
    private String domainName;
    private boolean isDomainJoined;

    // BitLocker
    private BitlockerStatus bitlockerStatus;
    private boolean hasBitlockerKey;

    // Assignment
    private String assignedUserId;
    private String assignedUserName;
    private String assignedUserEmail;
    private String department;
    private String location;
    private String building;
    private String floor;
    private String room;
    private boolean isAssigned;

    // Management
    private String superOpsAssetId;
    private String intuneDeviceId;
    private LocalDateTime lastSyncDate;
    private LocalDateTime lastSeenDate;

    // Purchase
    private LocalDateTime purchaseDate;
    private Double purchasePrice;
    private String purchaseCurrency;
    private String purchaseVendor;
    private LocalDateTime warrantyEndDate;
    private boolean isUnderWarranty;
    private long warrantyDaysRemaining;

    // Tags & Custom
    private List<String> tags;
    private Map<String, Object> customFields;
    private String notes;

    // Audit
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    @Builder
    public static class BatteryResponse {
        private boolean hasBattery;
        private int healthPercentage;
        private String healthStatus;
        private int cycleCount;
    }

    @Data
    @Builder
    public static class StorageDeviceResponse {
        private UUID id;
        private String deviceName;
        private String deviceType;
        private Long capacityGB;
        private String serialNumber;
        private Integer healthPercentage;
    }
}