package com.vegaops.ticketservice.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
public class SlaResponse {

    private String ticketNumber;
    private String priority;

    private LocalDateTime responseDeadline;
    private LocalDateTime resolutionDeadline;

    private boolean responseBreached;
    private boolean resolutionBreached;

    private long responseRemainingMinutes;
    private long resolutionRemainingMinutes;

    private String responseStatus; // ON_TRACK, AT_RISK, BREACHED, MET
    private String resolutionStatus;

    private LocalDateTime firstResponseAt;
    private LocalDateTime resolvedAt;

    private long actualResponseTimeMinutes;
    private long actualResolutionTimeMinutes;
}
