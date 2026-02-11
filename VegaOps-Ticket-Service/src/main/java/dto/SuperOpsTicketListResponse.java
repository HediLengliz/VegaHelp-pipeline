package dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SuperOpsTicketListResponse {
    private List<SuperOpsTicket> tickets;
    private int totalCount;
    private boolean hasMorePages;
    private int currentPage;
    private String error;
}
