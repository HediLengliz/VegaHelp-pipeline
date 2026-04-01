package com.vegaops.auditservice.controller;

import com.vegaops.auditservice.dto.request.AuditSearchRequest;
import com.vegaops.auditservice.dto.request.CreateAuditRequest;
import com.vegaops.auditservice.dto.response.AuditResponse;
import com.vegaops.auditservice.dto.response.AuditSearchResponse;
import com.vegaops.auditservice.dto.response.AuditStatsResponse;
import com.vegaops.auditservice.service.AuditSearchService;
import com.vegaops.auditservice.service.AuditService;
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
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/audit")
@RequiredArgsConstructor
@Tag(name = "Audit Service", description = "Audit logging and monitoring API")
public class AuditController {

    private final AuditService auditService;
    private final AuditSearchService auditSearchService;

    // create audit
    @PostMapping("/createaudit")
    @Operation(summary = "Create a new audit entry")
    public ResponseEntity<AuditResponse> createAudit(@Valid @RequestBody CreateAuditRequest request) {
        AuditResponse response = auditService.createAudit(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // get audit by id
    @GetMapping("/getaudit/{id}")
    @Operation(summary = "Get audit entry by ID")
    public ResponseEntity<AuditResponse> getAudit(@PathVariable UUID id) {
        return ResponseEntity.ok(auditService.getAudit(id));
    }

    // get audit by user id
    @GetMapping("/getauditsbyuser/{userId}")
    @Operation(summary = "Get audit entries by user ID")
    public ResponseEntity<?> getAuditsByUser(
            @PathVariable String userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Jwt jwt) {

        // Get current user info
        String currentUserId = jwt != null ? jwt.getSubject() : null;
        List<String> roles = jwt != null ? jwt.getClaimAsStringList("realm_access.roles") : null;

        // Check if user has permission to view audit logs
        boolean isItSupport = roles != null && roles.contains("IT_SUPPORT") &&
                        !roles.contains("ADMIN") && !roles.contains("SUPER_ADMIN");

        if (isItSupport && !userId.equals(currentUserId)) {
            // IT_SUPPORT role can only view their own audit logs
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body("You do not have permission to view audit logs for other users");
        }

        return ResponseEntity.ok(auditService.getAuditsByUser(userId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }

    // get audits by entity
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

    // get audits by correlation id
    @GetMapping("/getauditsbycorrelation/{correlationId}")
    @Operation(summary = "Get audit entries by correlation ID")
    public ResponseEntity<Page<AuditResponse>> getAuditsByCorrelation(
            @PathVariable String correlationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByCorrelation(correlationId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }

    // get audits by service name
    @GetMapping("/getauditsbyservice/{serviceName}")
    @Operation(summary = "Get audit entries by service name")
    public ResponseEntity<Page<AuditResponse>> getAuditsByService(
            @PathVariable String serviceName,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByService(serviceName,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }

    // get audits by time range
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

    // search audits with Elasticsearch
    @PostMapping("/search")
    @Operation(summary = "Advanced search with Elasticsearch")
    public ResponseEntity<AuditSearchResponse> search(@RequestBody AuditSearchRequest request) {
        return ResponseEntity.ok(auditSearchService.search(request));
    }

    // get audit statistics
    @GetMapping("/getstats")
    @Operation(summary = "Get audit statistics")
    public ResponseEntity<AuditStatsResponse> getStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        return ResponseEntity.ok(auditService.getStats(start, end));
    }

    // get compliance violations
    @GetMapping("/getcomplianceviolations")
    @Operation(summary = "Get compliance violations")
    public ResponseEntity<List<AuditResponse>> getComplianceViolations(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        return ResponseEntity.ok(auditService.getComplianceViolations(start, end));
    }

    // ==================== TICKET-SPECIFIC ENDPOINTS ====================

    // get audits by ticket id
    @GetMapping("/ticket/{ticketId}")
    @Operation(summary = "Get audit entries for a specific ticket", description = "Retrieve all audit logs related to a ticket")
    public ResponseEntity<Page<AuditResponse>> getAuditsByTicket(
            @PathVariable String ticketId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(auditService.getAuditsByEntity("TICKET", ticketId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"))));
    }

    // delete single audit
    @DeleteMapping("/deleteaudit/{id}")
    @Operation(summary = "Delete an audit entry", description = "Permanently remove an audit log entry")
    public ResponseEntity<Void> deleteAudit(@PathVariable UUID id) {
        auditService.deleteAudit(id);
        return ResponseEntity.noContent().build();
    }

    // bulk delete audits
    @DeleteMapping("/deleteaudits")
    @Operation(summary = "Delete multiple audit entries", description = "Permanently remove a list of audit log entries in one request")
    public ResponseEntity<Void> deleteAudits(@RequestBody List<UUID> ids) {
        auditService.deleteAudits(ids);
        return ResponseEntity.noContent().build();
    }

    // get all audits
    @GetMapping("/all")
    @Operation(summary = "Get all audit entries", description = "Retrieve all audit logs with pagination")
    public ResponseEntity<?> getAllAudits(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "timestamp") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir) {

        try {
            Sort.Direction direction = Sort.Direction.fromString(sortDir);
            return ResponseEntity.ok(auditService.getAllAudits(PageRequest.of(page, size, Sort.by(direction, sortBy))));
        } catch (Exception e) {
            e.printStackTrace(); // Log to stdout/stderr
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error fetching audits: " + e.getMessage());
        }
    }

    // file compliance for unresolved closed tickets
    @PostMapping("/ticket/{ticketId}/compliance")
    @Operation(summary = "File compliance report", description = "File a compliance report for a ticket that was closed but issue not resolved")
    public ResponseEntity<AuditResponse> fileTicketCompliance(
            @PathVariable String ticketId,
            @Valid @RequestBody CreateAuditRequest request) {
        // Override certain fields to ensure this is tagged as a compliance violation
        request.setAction(com.vegaops.auditservice.entity.enums.AuditAction.COMPLIANCE_FILED);
        request.setEntityType(com.vegaops.auditservice.entity.enums.EntityType.TICKET);
        request.setEntityId(ticketId);
        request.setComplianceViolation(true);
        if (request.getServiceName() == null) {
            request.setServiceName("ticket-service");
        }
        AuditResponse response = auditService.createAudit(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // health check endpoint
    @GetMapping("/health")
    @Operation(summary = "Health check")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Audit Service is healthy");
    }
}
