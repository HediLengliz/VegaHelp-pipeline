package com.vegaops.ticketservice.controller;
import com.vegaops.ticketservice.dto.response.SlaResponse;
import com.vegaops.ticketservice.entity.SlaPolicy;
import com.vegaops.ticketservice.entity.enums.TicketPriority;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.vegaops.ticketservice.service.SlaService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/ticketservice/sla")
@RequiredArgsConstructor
@Tag(name = "SLA Service", description = "Service Level Agreement Management API")
public class SlaController {
    private final SlaService slaService;

    // SLA STATUS
    @GetMapping("/getstatus/{ticketId}")
    @Operation(summary = "Get SLA status for a ticket")
    public ResponseEntity<SlaResponse> getSlaStatus(@PathVariable UUID ticketId) {
        return ResponseEntity.ok(slaService.getSlaStatus(ticketId));
    }

    @GetMapping("/getstatusbynumber/{ticketNumber}")
    @Operation(summary = "Get SLA status by ticket number")
    public ResponseEntity<SlaResponse> getSlaStatusByNumber(@PathVariable String ticketNumber) {
        return ResponseEntity.ok(slaService.getSlaStatusByTicketNumber(ticketNumber));
    }

    // SLA POLICIES═
    @GetMapping("/getpolicies")
    @Operation(summary = "Get all SLA policies")
    public ResponseEntity<List<SlaPolicy>> getAllPolicies() {
        return ResponseEntity.ok(slaService.getAllPolicies());
    }

    @GetMapping("/getenabledpolicies")
    @Operation(summary = "Get enabled SLA policies")
    public ResponseEntity<List<SlaPolicy>> getEnabledPolicies() {
        return ResponseEntity.ok(slaService.getEnabledPolicies());
    }

    @GetMapping("/getpolicybypriority/{priority}")
    @Operation(summary = "Get SLA policy by priority")
    public ResponseEntity<SlaPolicy> getPolicyByPriority(@PathVariable TicketPriority priority) {
        SlaPolicy policy = slaService.getPolicyByPriority(priority);
        if (policy == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(policy);
    }

    @PostMapping("/createpolicy")
    @Operation(summary = "Create SLA policy")
    public ResponseEntity<SlaPolicy> createPolicy(@Valid @RequestBody SlaPolicy policy) {
        return ResponseEntity.status(HttpStatus.CREATED).body(slaService.createPolicy(policy));
    }

    @PutMapping("/updatepolicy/{id}")
    @Operation(summary = "Update SLA policy")
    public ResponseEntity<SlaPolicy> updatePolicy(
            @PathVariable UUID id,
            @Valid @RequestBody SlaPolicy policy) {
        return ResponseEntity.ok(slaService.updatePolicy(id, policy));
    }

    @DeleteMapping("/deletepolicy/{id}")
    @Operation(summary = "Delete SLA policy")
    public ResponseEntity<Void> deletePolicy(@PathVariable UUID id) {
        slaService.deletePolicy(id);
        return ResponseEntity.noContent().build();
    }

}
