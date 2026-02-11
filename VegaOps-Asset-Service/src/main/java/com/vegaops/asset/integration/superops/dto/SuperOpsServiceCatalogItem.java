package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Represents a service catalog item from SuperOps.ai
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsServiceCatalogItem {
    private String itemId;
    private String name;
    private String description;
    private String type;
    private String status;
    private String categoryId;
    private String categoryName;
    private String price;
    private String quantity;
}
