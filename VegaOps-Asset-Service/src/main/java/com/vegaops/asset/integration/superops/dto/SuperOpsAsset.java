package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Represents an asset from SuperOps.ai
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAsset {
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
}
