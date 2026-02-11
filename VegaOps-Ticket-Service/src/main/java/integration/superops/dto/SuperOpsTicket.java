package integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsTicket {
    private String id;
    private String ticketNumber;
    private String subject;
    private String description;
    private String status;
    private String priority;
    private String category;
    private String source;

    // Requester
    private String requesterId;
    private String requesterName;
    private String requesterEmail;
    private String requesterPhone;

    // Assignment
    private String assignedToId;
    private String assignedToName;
    private String assignedToEmail;

    // Team
    private String teamId;
    private String teamName;

    // Timestamps
    private String createdAt;
    private String updatedAt;
    private String resolvedAt;
    private String closedAt;
}
