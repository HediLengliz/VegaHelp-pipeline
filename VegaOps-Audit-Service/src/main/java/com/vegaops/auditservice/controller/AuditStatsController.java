package com.vegaops.auditservice.controller;

import com.vegaops.auditservice.service.AuditStatsService;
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
@RequestMapping("/audit/stats")
@RequiredArgsConstructor
@Tag(name = "Audit Statistics", description = "Audit log statistics and analytics endpoints for dashboard")
public class AuditStatsController {

    private final AuditStatsService auditStatsService;

    @GetMapping("/count")
    @Operation(summary = "Get total audit logs count")
    public ResponseEntity<Long> getTotalAuditLogsCount() {
        return ResponseEntity.ok(auditStatsService.getTotalAuditLogsCount());
    }

    @GetMapping("/by-action")
    @Operation(summary = "Get audit logs grouped by action type")
    public ResponseEntity<Map<String, Long>> getAuditLogsByAction(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(auditStatsService.getAuditLogsByAction(days));
    }

    @GetMapping("/by-user")
    @Operation(summary = "Get audit logs grouped by user")
    public ResponseEntity<Map<String, Long>> getAuditLogsByUser(@RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(auditStatsService.getAuditLogsByUser(days));
    }

    @GetMapping("/today")
    @Operation(summary = "Get count of audit logs created today")
    public ResponseEntity<Long> getAuditLogsToday() {
        return ResponseEntity.ok(auditStatsService.getAuditLogsToday());
    }

    @GetMapping("/this-week")
    @Operation(summary = "Get count of audit logs created this week")
    public ResponseEntity<Long> getAuditLogsThisWeek() {
        return ResponseEntity.ok(auditStatsService.getAuditLogsThisWeek());
    }

    @GetMapping("/high-risk-this-month")
    @Operation(summary = "Get count of high-risk actions this month")
    public ResponseEntity<Long> getHighRiskActionsThisMonth() {
        return ResponseEntity.ok(auditStatsService.getHighRiskActionsThisMonth());
    }
}
