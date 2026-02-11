package com.vegaops.asset.integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Detailed disk/volume information from SuperOps getAssetDiskDetails query.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsAssetDiskDetail {
    private String drive;
    private String discType;
    private String fileSystem;
    private String maxFileLength;
    private Boolean autoMounted;
    private Boolean compressed;
    private Boolean pageFile;
    private Boolean indexed;
    private String size;
    private String freeSize;
    private String activeTime;
    private String responseTime;
    private String readSpeed;
    private String writeSpeed;
    private String driveUsage;
}
