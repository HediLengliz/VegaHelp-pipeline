package dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class CommentResponse {

    private UUID id;
    private String content;
    private String authorId;
    private String authorName;
    private String authorEmail;
    private String authorRole;
    private boolean isPublic;
    private LocalDateTime createdAt;
    private LocalDateTime editedAt;
}
