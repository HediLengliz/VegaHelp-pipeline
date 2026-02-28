package com.vegaops.ticketservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AddCommentRequest {

    @NotBlank(message = "Comment content is required")
    @Size(max = 10000, message = "Comment must be less than 10000 characters")
    private String content;

    // true = visible to requester, false = internal note
    private boolean isPublic = true;

    // For email threading
    private String emailMessageId;
    private String inReplyTo;

    // If true, notify the requester (for public comments)
    private boolean notifyRequester = true;

    // For threaded comments
    private java.util.UUID parentId;
}
