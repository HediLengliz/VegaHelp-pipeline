package com.vegaops.userservice.controller;

import com.vegaops.userservice.dto.response.DashboardStatsResponse;
import com.vegaops.userservice.service.DashboardStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard", description = "Dashboard statistics and analytics endpoints")
public class DashboardController {

    private final DashboardStatsService dashboardStatsService;

    @GetMapping("/stats")
    @Operation(summary = "Get dashboard statistics")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats() {
        return ResponseEntity.ok(dashboardStatsService.getDashboardStats());
    }

    @GetMapping("/tickets/timeline")
    @Operation(summary = "Get tickets timeline data")
    public ResponseEntity<?> getTicketsTimeline(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(dashboardStatsService.getTicketsTimeline(days));
    }

    @GetMapping("/tickets/charts")
    @Operation(summary = "Get tickets chart data")
    public ResponseEntity<?> getTicketCharts() {
        // This is a combined endpoint for status, priority, category
        Map<String, Object> charts = new HashMap<>();
        charts.put("byStatus", dashboardStatsService.getTicketsByStatus());
        charts.put("byPriority", dashboardStatsService.getTicketsByPriority());
        // Add more if needed
        return ResponseEntity.ok(charts);
    }

    @GetMapping("/assets")
    @Operation(summary = "Get asset statistics")
    public ResponseEntity<?> getAssetStats() {
        return ResponseEntity.ok(dashboardStatsService.getAssetStats());
    }

    @GetMapping("/audits")
    @Operation(summary = "Get audit statistics")
    public ResponseEntity<?> getAuditStats() {
        return ResponseEntity.ok(dashboardStatsService.getAuditStats());
    }

    @GetMapping("/bitlocker")
    @Operation(summary = "Get BitLocker statistics")
    public ResponseEntity<?> getBitLockerStats() {
        return ResponseEntity.ok(dashboardStatsService.getBitLockerStats());
    }

    @GetMapping("/user-activity")
    @Operation(summary = "Get user activity data")
    public ResponseEntity<?> getUserActivity(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(dashboardStatsService.getUserActivity(days));
    }
}
