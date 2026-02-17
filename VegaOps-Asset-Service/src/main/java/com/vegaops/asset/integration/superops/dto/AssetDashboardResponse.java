package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssetDashboardResponse {

    private SuperOpsAsset asset;
    private SuperOpsAssetSummary summary;
    private List<SuperOpsAssetDiskDetail> diskDetails;
    private AssetLiveMetrics liveMetrics;
    private String lastUpdated;
}
