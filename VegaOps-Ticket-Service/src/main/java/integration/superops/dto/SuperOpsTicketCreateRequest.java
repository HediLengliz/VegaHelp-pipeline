package integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsTicketCreateRequest {
    private String subject;
    private String description;
    private String priority; // LOW, MEDIUM, HIGH, CRITICAL
    private String category; // HARDWARE, SOFTWARE, NETWORK, ACCESS, OTHER
    private String requesterId;
    private String requesterName;
    private String requesterEmail;
}
