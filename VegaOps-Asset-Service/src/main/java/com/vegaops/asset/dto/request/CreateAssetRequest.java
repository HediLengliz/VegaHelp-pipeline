package com.vegaops.asset.dto.request;

import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.FormFactor;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
public class CreateAssetRequest {

    private String assetTag; // Auto-generated if not provided

    @NotBlank(message = "Hostname is required")
    private String hostname;

    @NotBlank(message = "Serial number is required")
    private String serialNumber;

    @NotNull(message = "Asset type is required")
    private AssetType assetType;

    private AssetStatus status = AssetStatus.IN_STOCK;
    private FormFactor formFactor;

    // Classification
    private String manufacturer;
    private String model;
    private String modelVersion;

    // Hardware - CPU
    private String cpuName;
    private String cpuManufacturer;
    private Integer cpuCores;
    private Integer cpuThreads;
    private Double cpuSpeedGHz;

    // Hardware - Memory
    private Long totalMemoryGB;
    private String memoryType;

    // Hardware - Storage
    private Long totalStorageGB;
    private String primaryStorageType;
    private List<StorageDeviceRequest> storageDevices;

    // Hardware - GPU
    private String gpuName;
    private Long gpuMemoryGB;

    // Hardware - Battery
    private boolean hasBattery;
    private Integer batteryHealthPercentage;
    private Integer batteryCycleCount;

    // OS
    private String osName;
    private String osVersion;
    private String osBuildNumber;
    private String osArchitecture;

    // Network
    private String ipAddress;
    private String macAddress;
    private String domainName;
    private boolean isDomainJoined;

    // Assignment
    private String assignedUserId;
    private String assignedUserName;
    private String assignedUserEmail;
    private String department;
    private String location;

    // Management IDs
    private String superOpsAssetId;
    private String intuneDeviceId;
    private String azureAdDeviceId;

    // Purchase
    private LocalDateTime purchaseDate;
    private Double purchasePrice;
    private String purchaseCurrency;
    private String purchaseVendor;
    private LocalDateTime warrantyEndDate;

    // Tags & Custom
    private List<String> tags;
    private Map<String, Object> customFields;
    private String notes;

    @Data
    public static class StorageDeviceRequest {
        private String deviceName;
        private String deviceType;
        private Long capacityGB;
        private String serialNumber;
        private Integer healthPercentage;
    }
}