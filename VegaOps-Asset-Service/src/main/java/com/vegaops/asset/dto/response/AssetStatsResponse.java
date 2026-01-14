package com.vegaops.asset.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class AssetStatsResponse {
    private long totalAssets;
    private long activeAssets;
    private long deployedAssets;
    private long inStockAssets;
    private long maintenanceAssets;
    private long retiredAssets;

    private Map<String, Long> assetsByType;
    private Map<String, Long> assetsByStatus;
    private Map<String, Long> assetsByFormFactor;
    private Map<String, Long> assetsByDepartment;
    private Map<String, Long> assetsByLocation;
    private Map<String, Long> assetsByManufacturer;

    private long assetsWithBitlocker;
    private long assetsWithoutBitlocker;

    private long assetsUnderWarranty;
    private long assetsWarrantyExpiring30Days;
    private long assetsWarrantyExpired;

    private long laptopsTotal;
    private long desktopsTotal;
    private long serversTotal;

    private double averageBatteryHealth;
    private long lowBatteryHealthCount;
}