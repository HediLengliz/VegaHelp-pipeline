package dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsTicket {
    private String ticketId;
    private String ticketNumber;
    private String subject;
    private String description;
    private String status;
    private String priority;
    private String category;
    private String requesterId;
    private String requesterName;
    private String requesterEmail;
    private String assigneeId;
    private String assigneeName;
    private String createdAt;
    private String updatedAt;
    private String closedAt;
}
