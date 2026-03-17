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
    private String source;               // TicketSource! (NonNull in SuperOps)
    private String requestType;          // required: incident, service_request, etc.
    private String requesterEmail;
    private String requesterName;
    private String superOpsRequesterId;  // SuperOps userId for the requester (from client user list)
    private String superOpsTechnicianId; // SuperOps userId for the assigned technician
    private String clientId;             // SuperOps clientId (required — NonNull in CreateTicketInput)
}
