package com.vegaops.ticketservice.dto.request;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EscalateTicketRequest {
    private String ticketId;
    private String ticketNumber;
    private String previousPriority;
    private String newPriority;
    private String escalatedBy;
    private String reason;

    // Escalation target - user
    private String escalateToUserId;
    private String escalateToUserName;
    private String escalateToUserEmail;

    // Escalation target - team
    private String escalateToTeamId;
    private String escalateToTeamName;
}
