package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Installed software entry from SuperOps getAssetSoftwareList query.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAssetSoftware {
    private String name;
    private String version;
    private String publisher;
    private String installDate;
    private String size;
    private String architecture;
    private String installLocation;
}
