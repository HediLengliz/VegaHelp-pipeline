package com.vegaops.bitlockerservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BitLockerActionResponse {
    private boolean success;
    private String computerName;
    private String activityId;
    private String status;
    private String message;
    private String error;
}
