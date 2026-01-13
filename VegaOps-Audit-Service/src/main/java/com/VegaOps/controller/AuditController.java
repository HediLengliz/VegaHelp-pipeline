package com.VegaOps.controller;
import com.VegaOps.dto.request.AuditSearchRequest;
import com.VegaOps.dto.request.CreateAuditRequest;
import com.VegaOps.dto.response.AuditResponse;
import com.VegaOps.dto.response.AuditSearchResponse;
import com.VegaOps.dto.response.AuditStatsResponse;
import com.VegaOps.service.AuditSearchService;
import com.VegaOps.service.AuditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/auditservice")
@RequiredArgsConstructor
@Tag(name = "Audit Service", description = "Audit logging and monitoring API")
public class AuditController {

    private final AuditService auditService;
    private final AuditSearchService auditSearchService;

    //create audit
    @PostMapping("/createaudit")
    @Operation(summary = "Create a new audit entry")
    public ResponseEntity<AuditResponse> createAudit(@Valid @RequestBody CreateAuditRequest request) {
        AuditResponse response = auditService.createAudit(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
    //get audit by id
    @GetMapping("/getaudit/{id}")
    @Operation(summary = "Get audit entry by ID")
    public ResponseEntity<AuditResponse> getAudit(@PathVariable UUID id) {
        return ResponseEntity.ok(auditService.getAudit(id));
    }
    //get audit by user id
    @GetMapping("/getauditsbyuser/{userId}")
    @Operation(summary = "Get audit entries by user ID")
    public ResponseEntity<Page<AuditResponse>> getAuditsByUser(
            @PathVariable String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByUser(userId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }
    //get audits by entity
    @GetMapping("/getauditsbyentity/{entityType}/{entityId}")
    @Operation(summary = "Get audit entries by entity")
    public ResponseEntity<Page<AuditResponse>> getAuditsByEntity(
            @PathVariable String entityType,
            @PathVariable String entityId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByEntity(entityType, entityId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }
    //get audits by correlation id
    @GetMapping("/getauditsbycorrelation/{correlationId}")
    @Operation(summary = "Get audit entries by correlation ID")
    public ResponseEntity<Page<AuditResponse>> getAuditsByCorrelation(
            @PathVariable String correlationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByCorrelation(correlationId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }
    //get audits by service name
    @GetMapping("/getauditsbyservice/{serviceName}")
    @Operation(summary = "Get audit entries by service name")
    public ResponseEntity<Page<AuditResponse>> getAuditsByService(
            @PathVariable String serviceName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByService(serviceName,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }
    //get audits by time range
    @GetMapping("/getauditsbytimerange")
    @Operation(summary = "Get audit entries by time range")
    public ResponseEntity<Page<AuditResponse>> getAuditsByTimeRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByTimeRange(start, end,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }

    //search audits with Elasticsearch
    @PostMapping("/search")
    @Operation(summary = "Advanced search with Elasticsearch")
    public ResponseEntity<AuditSearchResponse> search(@RequestBody AuditSearchRequest request) {
        return ResponseEntity.ok(auditSearchService.search(request));
    }

    //get audit statistics
    @GetMapping("/getstats")
    @Operation(summary = "Get audit statistics")
    public ResponseEntity<AuditStatsResponse> getStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        return ResponseEntity.ok(auditService.getStats(start, end));
    }
    //get compliance violations
    @GetMapping("/getcomplianceviolations")
    @Operation(summary = "Get compliance violations")
    public ResponseEntity<List<AuditResponse>> getComplianceViolations(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        return ResponseEntity.ok(auditService.getComplianceViolations(start, end));
    }

    //health check endpoint
    @GetMapping("/health")
    @Operation(summary = "Health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Audit Service is healthy");
    }
}
