package com.vegaops.ticketservice.integration.superops.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class SuperOpsCreateTicketInput {
    private String subject;
    private String description;
    private String priority;      // Low, Medium, High, Urgent (SuperOps values)
    private String requesterEmail;
    private String requesterName;
    private String clientId;      // SuperOps clientId (required — NonNull in CreateTicketInput)
}
