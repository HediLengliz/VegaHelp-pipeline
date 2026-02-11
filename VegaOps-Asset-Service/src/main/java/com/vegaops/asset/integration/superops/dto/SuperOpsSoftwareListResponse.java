package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

// Paginated response for software list from SuperOps.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsSoftwareListResponse {
    private List<SuperOpsAssetSoftware> software;
    private int totalCount;
    private boolean hasMorePages;
    private int currentPage;
    private String error;
}
