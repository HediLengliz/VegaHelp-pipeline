package com.vegaops.ticketservice.dto.request;

import com.vegaops.ticketservice.entity.enums.TicketCategory;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.entity.enums.TicketSource;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class CreateTicketRequest {

    @NotBlank(message = "Subject is required")
    @Size(max = 500, message = "Subject must be less than 500 characters")
    private String subject;

    @NotBlank(message = "Description is required")
    @Size(max = 10000, message = "Description must be less than 10000 characters")
    private String description;

    @NotNull(message = "Priority is required")
    private TicketPriority priority;

    @NotNull(message = "Category is required")
    private TicketCategory category;

    private TicketSource source = TicketSource.WEB_PORTAL;

    // Requester info (optional - uses authenticated user if not provided)
    private String requesterId;
    private String requesterName;

    @Email(message = "Invalid email format")
    private String requesterEmail;

    private String requesterDepartment;
    private String requesterPhone;
    private String requesterLocation;

    // Assignment (optional - for auto-assignment or manual assignment)
    private String assigneeId;
    private String assigneeName;
    private String teamId;
    private String teamName;

    // Related items
    private String assetId;
    private String assetName;
    private String relatedTicketId;
    private String parentTicketId;

    // Tags
    private List<String> tags;

    // Custom fields (JSON)
    private Map<String, Object> customFields;

    // SuperOps integration — per-ticket client, requester and technician selection (optional)
    private String superOpsClientId;
    private String superOpsRequesterId;
    private String superOpsTechnicianId;
}
