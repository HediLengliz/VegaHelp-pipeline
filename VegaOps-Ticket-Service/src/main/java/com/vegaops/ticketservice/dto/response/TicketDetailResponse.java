package com.vegaops.ticketservice.dto.response;
import lombok.*;
import lombok.experimental.SuperBuilder;


import java.util.List;

@Data
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class TicketDetailResponse extends TicketResponse {

    private List<CommentResponse> comments;
    private List<AttachmentResponse> attachments;
    private List<HistoryResponse> history;
    private List<RelatedTicketResponse> relatedTickets;
}
