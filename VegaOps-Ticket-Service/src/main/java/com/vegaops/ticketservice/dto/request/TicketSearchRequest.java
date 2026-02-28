package com.vegaops.ticketservice.dto.request;

import com.vegaops.ticketservice.entity.enums.*;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class TicketSearchRequest {

    // Full-text search
    private String query;

    // Filters
    private List<TicketStatus> statuses;
    private List<TicketPriority> priorities;
    private List<TicketCategory> categories;
    private List<TicketSource> sources;

    private String requesterId;
    private String requesterEmail;
    private String requesterDepartment;

    private String assigneeId;
    private String teamId;

    private List<String> tags;

    // SLA filters
    private Boolean slaBreached;
    private Boolean overdue;

    // Date range
    private LocalDateTime createdAfter;
    private LocalDateTime createdBefore;
    private LocalDateTime updatedAfter;
    private LocalDateTime updatedBefore;

    // Pagination
    private int page = 0;
    private int size = 20;

    // Sorting
    private String sortBy = "createdAt";
    private String sortDirection = "DESC";
}
