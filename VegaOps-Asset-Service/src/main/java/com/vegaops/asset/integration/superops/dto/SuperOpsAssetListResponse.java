package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Response wrapper for SuperOps asset list query
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAssetListResponse {
    private List<SuperOpsAsset> assets;
    private int totalCount;
    private boolean hasMorePages;
    private int currentPage;
    private String error;
}
