package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Combined full asset detail response — mirrors the SuperOps asset detail page. Aggregates: basic info (getAsset) + har...
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAssetFullDetail {

    // === Basic Asset Info (from getAsset) ===
    private String assetId;
    private String name;
    private String assetClassName;
    private String clientName;
    private String clientId;
    private String siteName;
    private String siteId;
    private String primaryMac;
    private String loggedInUser;
    private String serialNumber;
    private String manufacturer;
    private String model;
    private String hostName;
    private String publicIp;
    private String gateway;
    private String platform;
    private String domain;
    private String status;
    private String sysUptime;
    private String lastCommunicatedTime;
    private String agentVersion;
    private String platformFamily;
    private String platformCategory;
    private String platformVersion;
    private String patchStatus;
    private String warrantyExpiryDate;
    private String purchasedDate;
    private String lastReportedTime;
    private String deviceCategoryName;
    private String deviceCategoryId;
    private Object customFields;

    // === Hardware Summary (from getAssetSummary) ===
    private SuperOpsAssetSummary.CpuInfo cpu;
    private SuperOpsAssetSummary.MemoryInfo memory;
    private List<SuperOpsAssetSummary.DiskInfo> diskVolumes;
    private List<SuperOpsAssetSummary.NetworkInterface> networkInterfaces;
    private SuperOpsAssetSummary.UserLogInfo lastUserLog;

    // === Disk Performance Details (from getAssetDiskDetails) ===
    private List<SuperOpsAssetDiskDetail> diskDetails;

    // === Installed Software (from getAssetSoftwareList) ===
    private List<SuperOpsAssetSoftware> installedSoftware;
    private Integer totalSoftwareCount;

    // Build full detail from individual responses.
    public static SuperOpsAssetFullDetail from(
            SuperOpsAsset asset,
            SuperOpsAssetSummary summary,
            List<SuperOpsAssetDiskDetail> diskDetails,
            List<SuperOpsAssetSoftware> software,
            int totalSoftwareCount) {

        SuperOpsAssetFullDetailBuilder builder = SuperOpsAssetFullDetail.builder()
                // Basic info
                .assetId(asset.getAssetId())
                .name(asset.getName())
                .assetClassName(asset.getAssetClassName())
                .clientName(asset.getClientName())
                .clientId(asset.getClientId())
                .siteName(asset.getSiteName())
                .siteId(asset.getSiteId())
                .primaryMac(asset.getPrimaryMac())
                .loggedInUser(asset.getLoggedInUser())
                .serialNumber(asset.getSerialNumber())
                .manufacturer(asset.getManufacturer())
                .model(asset.getModel())
                .hostName(asset.getHostName())
                .publicIp(asset.getPublicIp())
                .gateway(asset.getGateway())
                .platform(asset.getPlatform())
                .domain(asset.getDomain())
                .status(asset.getStatus())
                .sysUptime(asset.getSysUptime())
                .lastCommunicatedTime(asset.getLastCommunicatedTime())
                .agentVersion(asset.getAgentVersion())
                .platformFamily(asset.getPlatformFamily())
                .platformCategory(asset.getPlatformCategory())
                .platformVersion(asset.getPlatformVersion())
                .patchStatus(asset.getPatchStatus())
                .warrantyExpiryDate(asset.getWarrantyExpiryDate())
                .purchasedDate(asset.getPurchasedDate())
                .lastReportedTime(asset.getLastReportedTime())
                .deviceCategoryName(asset.getDeviceCategoryName())
                .deviceCategoryId(asset.getDeviceCategoryId())
                .customFields(asset.getCustomFields());

        // Hardware summary
        if (summary != null) {
            builder.cpu(summary.getCpu())
                    .memory(summary.getMemory())
                    .diskVolumes(summary.getDisks())
                    .networkInterfaces(summary.getNetworkInterfaces())
                    .lastUserLog(summary.getLastUserLog());
        }

        // Disk details
        builder.diskDetails(diskDetails);

        // Software
        builder.installedSoftware(software)
                .totalSoftwareCount(totalSoftwareCount);

        return builder.build();
    }
}
