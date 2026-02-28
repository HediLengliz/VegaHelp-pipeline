package com.vegaops.ticketservice.integration.superops.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class SuperOpsTicketListResponse {
    private List<SuperOpsTicket> data;
    private int totalCount;
    private int pageSize;
    private int pageNo;
}
