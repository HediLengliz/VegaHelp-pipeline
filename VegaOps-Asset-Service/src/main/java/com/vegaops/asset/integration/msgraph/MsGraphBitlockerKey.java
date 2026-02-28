package com.vegaops.asset.integration.msgraph;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class MsGraphBitlockerKey {
    private String id;
    private String deviceId;
    private String key;
    private String createdDateTime;
}
