package integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsTicketUpdateRequest {
    private String status;
    private String priority;
    private String assignedToId;
    private String description;
    private String resolution;
}
