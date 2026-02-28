package com.vegaops.ticketservice.dto.request;

import com.vegaops.ticketservice.entity.enums.TicketCategory;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import com.vegaops.ticketservice.entity.enums.TicketStatus;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class UpdateTicketRequest {

    @Size(max = 500, message = "Subject must be less than 500 characters")
    private String subject;

    @Size(max = 10000, message = "Description must be less than 10000 characters")
    private String description;

    private TicketStatus status;
    private TicketPriority priority;
    private TicketCategory category;

    // Assignment
    private String assigneeId;
    private String assigneeName;
    private String teamId;
    private String teamName;

    // Resolution
    private String resolution;
    private String resolutionCode;
    private String rootCause;

    // Related items
    private String assetId;
    private String assetName;

    // Tags
    private List<String> tags;

    // Custom fields
    private Map<String, Object> customFields;

    // Internal note (optional - add comment with update)
    private String internalNote;

    // Satisfaction feedback
    private Integer satisfactionRating;
    private String satisfactionComment;
}
