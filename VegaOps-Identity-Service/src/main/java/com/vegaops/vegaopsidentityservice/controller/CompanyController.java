package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.dto.request.CreateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UpdateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.response.CompanyDto;
import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.service.CompanyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * REST controller for company management.
 * Role enforcement is handled by Spring Security (configured in SecurityConfig).
 * All endpoints require authentication; role checks are done at the service level
 * or via method-level @PreAuthorize annotations when fine-grained control is needed.
 */
@RestController
@RequestMapping("/identity/companies")
@RequiredArgsConstructor
@Slf4j
public class CompanyController {

    private final CompanyService companyService;

    /** List all companies with user counts. */
    @GetMapping
    public ResponseEntity<List<CompanyDto>> listCompanies() {
        return ResponseEntity.ok(companyService.listCompanies());
    }

    /** Get a single company by ID. */
    @GetMapping("/{id}")
    public ResponseEntity<CompanyDto> getCompany(@PathVariable UUID id) {
        return ResponseEntity.ok(companyService.getCompany(id));
    }

    /** List all users belonging to a company. */
    @GetMapping("/{id}/users")
    public ResponseEntity<List<UserSummaryDto>> getCompanyUsers(@PathVariable UUID id) {
        return ResponseEntity.ok(companyService.getCompanyUsers(id));
    }

    /** List all registered users who are not assigned to any company. */
    @GetMapping("/unassigned-users")
    public ResponseEntity<List<UserSummaryDto>> getUnassignedUsers() {
        return ResponseEntity.ok(companyService.getUnassignedUsers());
    }

    /** Assign an existing registered user to a company. */
    @PutMapping("/{id}/users/{userId}")
    public ResponseEntity<UserSummaryDto> assignUser(
            @PathVariable UUID id,
            @PathVariable UUID userId) {
        log.info("Assigning user {} to company {}", userId, id);
        return ResponseEntity.ok(companyService.assignUserToCompany(id, userId));
    }

    /** Remove a user from a company (unlinks — does NOT delete the user). */
    @DeleteMapping("/{id}/users/{userId}")
    public ResponseEntity<Void> removeUser(
            @PathVariable UUID id,
            @PathVariable UUID userId) {
        log.info("Removing user {} from company {}", userId, id);
        companyService.removeUserFromCompany(id, userId);
        return ResponseEntity.noContent().build();
    }

    /** Create a new company (ADMIN / SUPERADMIN). */
    @PostMapping
    public ResponseEntity<CompanyDto> createCompany(@Valid @RequestBody CreateCompanyRequest req) {
        log.info("Creating company: {}", req.getName());
        CompanyDto created = companyService.createCompany(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /** Update an existing company (ADMIN / SUPERADMIN). */
    @PutMapping("/{id}")
    public ResponseEntity<CompanyDto> updateCompany(
            @PathVariable UUID id,
            @RequestBody UpdateCompanyRequest req) {
        log.info("Updating company: {}", id);
        return ResponseEntity.ok(companyService.updateCompany(id, req));
    }

    /**
     * Upsert companies and their requesters imported from the SuperOps portal.
     * Called internally by the Ticket-Service after fetching clients from SuperOps.
     * POST /identity/companies/superops-sync
     * Body: { clients: [ { clientId, clientName, status,
     *           requesters: [{userId, firstName, lastName, email}] } ] }
     */
    @PostMapping("/superops-sync")
    public ResponseEntity<Map<String, Object>> syncFromSuperOps(
            @RequestBody Map<String, Object> body) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> clients =
                (List<Map<String, Object>>) body.getOrDefault("clients", List.of());
        return ResponseEntity.ok(companyService.syncFromSuperOps(clients));
    }

    /** Delete a company (SUPERADMIN only — guarded in service). */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCompany(@PathVariable UUID id) {
        log.info("Deleting company: {}", id);
        companyService.deleteCompany(id);
        return ResponseEntity.noContent().build();
    }

    // ── Azure AD Group management ─────────────────────────────────────────────

    /**
     * Create a new Azure AD security group for a company that has no group yet.
     * Requires Group.ReadWrite.All application permission with admin consent.
     */
    @PostMapping("/{id}/ad-group")
    public ResponseEntity<CompanyDto> createAdGroup(@PathVariable UUID id) {
        log.info("Creating Azure AD group for company: {}", id);
        return ResponseEntity.ok(companyService.createAdGroup(id));
    }

    /**
     * Link an existing Azure AD group to a company by providing its object ID.
     * Existing AD-linked users are automatically added to the group.
     */
    @PutMapping("/{id}/ad-group")
    public ResponseEntity<CompanyDto> linkAdGroup(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body) {
        log.info("Linking Azure AD group to company: {}", id);
        return ResponseEntity.ok(companyService.linkAdGroup(id, body.get("adGroupId")));
    }

    /**
     * Remove the Azure AD group link from a company.
     * Does NOT delete the group in Azure AD — only clears the local reference.
     */
    @DeleteMapping("/{id}/ad-group")
    public ResponseEntity<CompanyDto> unlinkAdGroup(@PathVariable UUID id) {
        log.info("Unlinking Azure AD group from company: {}", id);
        return ResponseEntity.ok(companyService.unlinkAdGroup(id));
    }

    // ── Azure AD User Fetch (per-company credentials) ──────────────────────

    /**
     * Test Azure AD connection with provided credentials (before saving).
     * POST /identity/companies/test-azure-connection
     * Body: { tenantId, clientId, clientSecret }
     */
    @PostMapping("/test-azure-connection")
    public ResponseEntity<Map<String, Object>> testAzureConnection(
            @RequestBody Map<String, String> body) {
        boolean ok = companyService.testAzureConnection(
                body.get("tenantId"), body.get("clientId"), body.get("clientSecret"));
        return ResponseEntity.ok(Map.of("success", ok));
    }

    /**
     * Fetch users from a company's own Azure AD tenant.
     * Returns a list of user summaries (not imported yet).
     * GET /identity/companies/{id}/azure-users
     */
    @GetMapping("/{id}/azure-users")
    public ResponseEntity<List<Map<String, Object>>> fetchAzureAdUsers(@PathVariable UUID id) {
        log.info("Fetching Azure AD users for company: {}", id);
        return ResponseEntity.ok(companyService.fetchAzureAdUsers(id));
    }

    /**
     * Import selected users from the company's Azure AD into VegaOps.
     * POST /identity/companies/{id}/import-azure-users
     * Body: { azureUserIds: ["id1", "id2", ...] } — empty list = import all
     */
    @PostMapping("/{id}/import-azure-users")
    public ResponseEntity<Map<String, Object>> importAzureAdUsers(
            @PathVariable UUID id,
            @RequestBody Map<String, Object> body) {
        @SuppressWarnings("unchecked")
        List<String> azureUserIds = (List<String>) body.getOrDefault("azureUserIds", List.of());
        log.info("Importing {} Azure AD users for company: {}", azureUserIds.size(), id);
        return ResponseEntity.ok(companyService.importAzureAdUsers(id, azureUserIds));
    }
}
