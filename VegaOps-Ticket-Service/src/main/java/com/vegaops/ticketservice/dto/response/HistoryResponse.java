package com.vegaops.ticketservice.dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class HistoryResponse {

    private UUID id;
    private String action;
    private String field;
    private String oldValue;
    private String newValue;
    private String description;
    private String performedById;
    private String performedByName;
    private String performedByRole;
    private LocalDateTime createdAt;
}
