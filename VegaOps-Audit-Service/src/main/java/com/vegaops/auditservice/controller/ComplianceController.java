package com.vegaops.auditservice.controller;
import com.vegaops.auditservice.dto.request.ComplianceReportRequest;
import com.vegaops.auditservice.dto.response.ComplianceReportResponse;
import com.vegaops.auditservice.entity.ComplianceRule;
import com.vegaops.auditservice.service.ComplianceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/complianceservice")
@RequiredArgsConstructor
@Tag(name = "Compliance Service", description = "Compliance monitoring and reporting API")
public class ComplianceController {
    private final ComplianceService complianceService;
    //get compliance report
    @PostMapping("/generatereport")
    @Operation(summary = "Generate compliance report")
    public ResponseEntity<ComplianceReportResponse> generateReport(
            @Valid @RequestBody ComplianceReportRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        String userId = jwt != null ? jwt.getSubject() : "system";
        return ResponseEntity.ok(complianceService.generateReport(request, userId));
    }

    //get all compliance rules
    @GetMapping("/getrules")
    @Operation(summary = "Get all compliance rules")
    public ResponseEntity<List<ComplianceRule>> getAllRules() {
        return ResponseEntity.ok(complianceService.getAllRules());
    }
    //get enabled compliance rules
    @GetMapping("/getenabledrules")
    @Operation(summary = "Get enabled compliance rules")
    public ResponseEntity<List<ComplianceRule>> getEnabledRules() {
        return ResponseEntity.ok(complianceService.getEnabledRules());
    }
    //create compliance rule
    @PostMapping("/createrule")
    @Operation(summary = "Create compliance rule")
    public ResponseEntity<ComplianceRule> createRule(@Valid @RequestBody ComplianceRule rule) {
        return ResponseEntity.status(HttpStatus.CREATED).body(complianceService.createRule(rule));
    }
    //update compliance rule
    @PutMapping("/updaterule/{id}")
    @Operation(summary = "Update compliance rule")
    public ResponseEntity<ComplianceRule> updateRule(
            @PathVariable UUID id,
            @Valid @RequestBody ComplianceRule rule) {
        return ResponseEntity.ok(complianceService.updateRule(id, rule));
    }
    //health check
    @GetMapping("/health")
    @Operation(summary = "Health check endpoint")
    public ResponseEntity<String> healthCheck() {
        return ResponseEntity.ok("Compliance Service is healthy");
    }

}
