package com.vegaops.ticketservice.event;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class TicketEvent {
    private String eventType;
    private String ticketId;
    private String ticketNumber;
    private String subject;
    private String status;
    private String priority;
    private String category;
    private String requesterId;
    private String requesterName;
    private String assigneeId;
    private String assigneeName;
    private String performedById;
    private String performedByName;
    private String details;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
