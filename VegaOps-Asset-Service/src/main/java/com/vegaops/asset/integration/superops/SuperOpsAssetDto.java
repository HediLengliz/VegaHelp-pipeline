package com.vegaops.asset.integration.superops;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class SuperOpsAssetDto {

    // SuperOps identity
    private String superOpsId;  // assetId

    // Device
    private String name;           // hostName
    private String serialNumber;
    private String status;         // ONLINE / OFFLINE
    private String manufacturer;
    private String model;
    private String publicIp;
    private String gateway;
    private String platformFamily; // "Standalone Workstation"
    private String agentVersion;
    private String domain;
    private String platformCategory; // "WORKSTATION" / "SERVER"
    private String lastReportedTime; // ISO-8601 string
    private String osName;          // platform field → "Microsoft Windows 11 Enterprise"
    private String loggedInUser;    // loggedInUser field
    private String patchStatus;     // "Fully Patched" / "Install Pending" / ...

    // Client (company)
    private String clientId;        // client.accountId
    private String clientName;      // client.name

    // Site
    private String siteId;          // site.id
    private String siteName;        // site.name

    // Requester
    private String requesterName;   // requester.name
    private String requesterEmail;  // requester.email

    // New fields from introspection
    private String primaryMac;      // primaryMac → macAddress
    private String platformVersion; // "10.0.22631 Build 22631 (23H2)" → osVersion
    private String sysUptime;       // "96 days 2 hours 44 minutes"
    private String lastCommunicatedTime; // ISO-8601 → lastSeenDate (more accurate)
    private String purchasedDate;   // ISO-8601 → purchaseDate
    private String warrantyExpiryDate;  // ISO-8601 → warrantyEndDate
    private String assetClass;      // assetClass.name → superOpsAssetClass
    private String deviceCategory;  // deviceCategory.name → superOpsDeviceCategory

    // Hardware specs (from totalRam, processor, disks fields — if supported by SuperOps API)
    private Integer totalRamMb;             // totalRam (integer in MB) → totalMemoryGB
    private String processorName;           // processor.name → cpuName
    private String processorManufacturer;   // processor.manufacturer → cpuManufacturer
    private Integer processorCores;         // processor.numberOfCores → cpuCores
    private Integer processorSpeedMhz;      // processor.maxClockSpeed (MHz) → cpuSpeedGHz
    private String disksJson;               // disks (JSON array) → totalStorageGB + StorageDevices
}
