package com.vegaops.ticketservice.dto.response;

import lombok.*;
import java.util.*;

@Data
@Builder
public class TicketStatsResponse {

    // Counts
    private long totalTickets;
    private long openTickets;
    private long closedTickets;
    private long newTicketsToday;
    private long resolvedToday;
    private long overdueTickets;
    private long slaBreachedTickets;

    // Averages
    private double averageResolutionTimeHours;
    private double averageFirstResponseTimeHours;
    private double slaComplianceRate;

    // By status
    private Map<String, Long> ticketsByStatus;

    // By priority
    private Map<String, Long> ticketsByPriority;

    // By category
    private Map<String, Long> ticketsByCategory;

    // By assignee (top 10)
    private List<AssigneeStats> topAssignees;

    // By team
    private Map<String, Long> ticketsByTeam;

    // Trends
    private Map<String, Long> ticketsByDay; // Last 30 days
    private Map<String, Long> ticketsByHour; // Last 24 hours

    @Data
    @Builder
    public static class AssigneeStats {
        private String assigneeId;
        private String assigneeName;
        private long openTickets;
        private long closedTickets;
        private long totalTickets;
        private double avgResolutionTimeHours;
    }
}
