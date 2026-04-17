package com.vegaops.bitlockerservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BitLockerStatsResponse {
    private long totalKeys;
    private long recentAccesses24h;
    private long keysRetrievedToday;
    private long keysRetrievedThisWeek;
    private long totalMachines;
    private long enabledCount;
    private long disabledCount;
    private long unknownCount;
    private Map<String, Long> encryptionStatus;
}
