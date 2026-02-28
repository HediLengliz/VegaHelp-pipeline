package com.vegaops.ticketservice.event;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class AuditEvent {
    private String service;
    private String action;
    private String entityType;
    private String entityId;
    private String userId;
    private String details;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}