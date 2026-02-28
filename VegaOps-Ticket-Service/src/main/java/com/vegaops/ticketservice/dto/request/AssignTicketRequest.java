package com.vegaops.ticketservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AssignTicketRequest {

    @NotBlank(message = "Assignee ID is required")
    private String assigneeId;

    @NotBlank(message = "Assignee name is required")
    private String assigneeName;

    private String assigneeEmail;

    private String teamId;
    private String teamName;

    // Optional note to add with assignment
    private String note;

    // If true, notify the assignee via email
    private boolean notifyAssignee = true;
}
