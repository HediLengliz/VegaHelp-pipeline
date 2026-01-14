package com.vegaops.asset.dto.request;

import com.vegaops.asset.entity.enums.AssetStatus;
import com.vegaops.asset.entity.enums.AssetType;
import com.vegaops.asset.entity.enums.BitlockerStatus;
import com.vegaops.asset.entity.enums.FormFactor;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class UpdateAssetRequest {
    private String hostname;
    private AssetType assetType;
    private AssetStatus status;
    private FormFactor formFactor;
    private String manufacturer;
    private String model;

    // Hardware updates
    private String cpuName;
    private Integer cpuCores;
    private Long totalMemoryGB;
    private String memoryType;
    private Long totalStorageGB;
    private String gpuName;

    // Battery updates
    private Integer batteryHealthPercentage;
    private Integer batteryCycleCount;
    private String batteryStatus;

    // OS updates
    private String osName;
    private String osVersion;
    private String osBuildNumber;

    // Network updates
    private String ipAddress;
    private String macAddress;

    // BitLocker updates
    private BitlockerStatus bitlockerStatus;

    // Assignment
    private String department;
    private String location;
    private String building;
    private String floor;
    private String room;

    // Tags & Custom
    private List<String> tags;
    private Map<String, Object> customFields;
    private String notes;
}