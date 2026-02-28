package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.service.TicketStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/tickets/stats")
@RequiredArgsConstructor
@Tag(name = "Ticket Statistics", description = "Ticket statistics and analytics endpoints for dashboard")
public class TicketStatsController {

    private final TicketStatsService ticketStatsService;

    @GetMapping("/count")
    @Operation(summary = "Get total tickets count")
    public ResponseEntity<Long> getTotalTicketsCount() {
        return ResponseEntity.ok(ticketStatsService.getTotalTicketsCount());
    }

    @GetMapping("/by-status")
    @Operation(summary = "Get tickets grouped by status")
    public ResponseEntity<Map<String, Long>> getTicketsByStatus() {
        return ResponseEntity.ok(ticketStatsService.getTicketsByStatus());
    }

    @GetMapping("/by-priority")
    @Operation(summary = "Get tickets grouped by priority")
    public ResponseEntity<Map<String, Long>> getTicketsByPriority() {
        return ResponseEntity.ok(ticketStatsService.getTicketsByPriority());
    }

    @GetMapping("/by-category")
    @Operation(summary = "Get tickets grouped by category")
    public ResponseEntity<Map<String, Long>> getTicketsByCategory() {
        return ResponseEntity.ok(ticketStatsService.getTicketsByCategory());
    }

    @GetMapping("/created-today")
    @Operation(summary = "Get count of tickets created today")
    public ResponseEntity<Long> getTicketsCreatedToday() {
        return ResponseEntity.ok(ticketStatsService.getTicketsCreatedToday());
    }

    @GetMapping("/resolved-this-week")
    @Operation(summary = "Get count of tickets resolved this week")
    public ResponseEntity<Long> getTicketsResolvedThisWeek() {
        return ResponseEntity.ok(ticketStatsService.getTicketsResolvedThisWeek());
    }

    @GetMapping("/timeline")
    @Operation(summary = "Get tickets timeline data", description = "Returns ticket creation data for the specified number of days")
    public ResponseEntity<Map<String, Object>> getTicketsTimeline(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(ticketStatsService.getTicketsTimeline(days));
    }
}
