package integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsTicketCreateResponse {
    private boolean success;
    private String message;
    private String ticketId;
    private String ticketNumber;
}
