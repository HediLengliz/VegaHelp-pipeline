package com.vegaops.ticketservice.dto.response;

import lombok.*;

@Data
@Builder
public class RelatedTicketResponse {

    private String ticketNumber;
    private String subject;
    private String status;
    private String priority;
    private String relationship; // PARENT, CHILD, RELATED
}
