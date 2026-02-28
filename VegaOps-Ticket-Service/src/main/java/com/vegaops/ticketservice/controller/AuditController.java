package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.dto.response.HistoryResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import com.vegaops.ticketservice.service.AuditService;

import java.util.UUID;

@RestController
@RequestMapping("/ticketservice/audits")
@RequiredArgsConstructor
@Tag(name = "Audit Service", description = "Helpdesk Audit and History API")
public class AuditController {

    private final AuditService auditService;

    @GetMapping("/ticket/{ticketId}")
    @Operation(summary = "Get audit history for a specific ticket")
    public ResponseEntity<java.util.List<HistoryResponse>> getTicketHistory(@PathVariable UUID ticketId) {
        return ResponseEntity.ok(auditService.getTicketHistory(ticketId));
    }

    @GetMapping("/all")
    @Operation(summary = "Get all helpdesk audits (Admin only)")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<HistoryResponse>> getAllAudits(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir) {

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.fromString(sortDir), sortBy));
        return ResponseEntity.ok(auditService.getAllAudits(pageable));
    }
}
