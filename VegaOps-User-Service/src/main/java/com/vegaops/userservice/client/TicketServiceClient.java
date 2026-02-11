package com.vegaops.userservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Map;

@FeignClient(name = "VegaOps-Ticket-Service", url = "${services.ticket.url:http://localhost:8082}")
public interface TicketServiceClient {

    @GetMapping("/tickets/stats/count")
    Long getTotalTicketsCount();

    @GetMapping("/tickets/stats/by-status")
    Map<String, Long> getTicketsByStatus();

    @GetMapping("/tickets/stats/by-priority")
    Map<String, Long> getTicketsByPriority();

    @GetMapping("/tickets/stats/by-category")
    Map<String, Long> getTicketsByCategory();

    @GetMapping("/tickets/stats/created-today")
    Long getTicketsCreatedToday();

    @GetMapping("/tickets/stats/resolved-this-week")
    Long getTicketsResolvedThisWeek();

    @GetMapping("/tickets/stats/timeline")
    Object getTicketsTimeline(@RequestParam int days);
}
