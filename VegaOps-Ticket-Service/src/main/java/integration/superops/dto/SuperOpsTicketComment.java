package integration.superops.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SuperOpsTicketComment {
    private String id;
    private String body;
    private String authorId;
    private String authorName;
    private String authorEmail;
    private Boolean isInternal;
    private String createdAt;
    private String updatedAt;
}
