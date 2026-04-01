package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.entity.SuperOpsClientCache;
import com.vegaops.ticketservice.entity.SuperOpsCompanyMapping;
import com.vegaops.ticketservice.entity.SuperOpsRequesterCache;
import com.vegaops.ticketservice.entity.SuperOpsSyncOutbox;
import com.vegaops.ticketservice.integration.superops.SuperOpsTicketClient;
import com.vegaops.ticketservice.entity.SuperOpsUserMapping;
import com.vegaops.ticketservice.repository.SuperOpsCompanyMappingRepository;
import com.vegaops.ticketservice.repository.SuperOpsSyncOutboxRepository;
import com.vegaops.ticketservice.repository.SuperOpsUserMappingRepository;
import com.vegaops.ticketservice.service.SuperOpsSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.vegaops.ticketservice.entity.SuperOpsTechnicianCache;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsConversation;
import com.vegaops.ticketservice.integration.superops.dto.SuperOpsNote;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Admin endpoints for managing the SuperOps integration.
 *
 * GET  /superops/status           — integration health & config summary
 * GET  /superops/clients          — list all SuperOps MSP clients (find your clientId here)
 * POST /superops/tickets/sync     — trigger an immediate pull sync from SuperOps
 */
@RestController
@RequestMapping("/superops")
@RequiredArgsConstructor
@Slf4j
public class SuperOpsController {

    private final SuperOpsTicketClient             superOpsClient;
    private final SuperOpsSyncService              superOpsSyncService;
    private final SuperOpsSyncOutboxRepository     outboxRepository;
    private final SuperOpsCompanyMappingRepository companyMappingRepository;
    private final SuperOpsUserMappingRepository    userMappingRepository;

    // ─── DEBUG ───────────────────────────────────────────────────────────────

    /**
     * Returns raw SuperOps API response for the 5 most recently updated tickets.
     * Use this to verify the API key works and to see the exact updatedTime format.
     * GET /superops/debug/raw
     */
    @GetMapping("/debug/raw")
    public ResponseEntity<String> debugRaw() {
        String raw = superOpsClient.getRawTicketListResponse();
        return ResponseEntity.ok()
                .header("Content-Type", "application/json")
                .body(raw);
    }

    /** Debug client users schema — shows what fields SuperOps actually returns. */
    @GetMapping("/debug/users")
    public ResponseEntity<String> debugUsers() {
        String raw = superOpsClient.getRawClientUsersResponse();
        return ResponseEntity.ok()
                .header("Content-Type", "application/json")
                .body(raw);
    }

    // ─── SYNC HEALTH ─────────────────────────────────────────────────────────

    /**
     * Outbox health — shows pending/failed push operations and circuit breaker state.
     * GET /superops/sync/health
     */
    @GetMapping("/sync/health")
    public ResponseEntity<Map<String, Object>> getSyncHealth() {
        long pending = outboxRepository.countByStatus(SuperOpsSyncOutbox.Status.PENDING);
        long failed  = outboxRepository.countByStatus(SuperOpsSyncOutbox.Status.FAILED);
        long done    = outboxRepository.countByStatus(SuperOpsSyncOutbox.Status.DONE);

        return ResponseEntity.ok(Map.of(
                "circuitBreaker",   superOpsClient.isCircuitOpen() ? "OPEN" : "CLOSED",
                "outbox",           Map.of("pending", pending, "failed", failed, "done", done),
                "hint",             failed > 0
                        ? failed + " push(es) failed — call POST /superops/sync/retry-failed to requeue"
                        : "All syncs healthy"
        ));
    }

    /**
     * Requeue all FAILED outbox entries so OutboxProcessor retries them.
     * POST /superops/sync/retry-failed
     */
    @PostMapping("/sync/retry-failed")
    public ResponseEntity<Map<String, String>> retryFailed() {
        List<SuperOpsSyncOutbox> failed = outboxRepository.findAll().stream()
                .filter(e -> e.getStatus() == SuperOpsSyncOutbox.Status.FAILED)
                .peek(e -> {
                    e.setStatus(SuperOpsSyncOutbox.Status.PENDING);
                    e.setNextRetryAt(java.time.LocalDateTime.now());
                    e.setAttempts(0);
                })
                .collect(java.util.stream.Collectors.toList());

        outboxRepository.saveAll(failed);
        return ResponseEntity.ok(Map.of("requeued", String.valueOf(failed.size())));
    }

    // ─── STATUS ──────────────────────────────────────────────────────────────

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        boolean enabled = superOpsClient.isEnabled();
        String  clientId = superOpsClient.getDefaultClientId();

        Map<String, Object> status = Map.of(
                "enabled",          enabled,
                "clientIdConfigured", clientId != null && !clientId.isBlank(),
                "clientId",         clientId != null ? clientId : "NOT_SET",
                "hint",             enabled
                        ? "Integration is active. If clientId is NOT_SET, call GET /superops/clients to find it."
                        : "Integration is disabled. Set INTEGRATION_SUPEROPS_ENABLED=true and INTEGRATION_SUPEROPS_API_KEY."
        );

        return ResponseEntity.ok(status);
    }

    // ─── CLIENTS ─────────────────────────────────────────────────────────────

    /**
     * Returns all SuperOps MSP clients with their IDs.
     * Use the returned clientId as your SUPEROPS_CLIENT_ID env var.
     */
    @GetMapping("/clients")
    public ResponseEntity<?> getClients(
            @RequestParam(defaultValue = "100") int pageSize) {

        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of(
                    "error",  "SuperOps integration is disabled",
                    "hint",   "Set INTEGRATION_SUPEROPS_ENABLED=true and INTEGRATION_SUPEROPS_API_KEY in your environment"
            ));
        }

        List<Map<String, String>> clients = superOpsClient.getClients(pageSize);

        if (clients.isEmpty()) {
            return ResponseEntity.ok(Map.of(
                    "clients", List.of(),
                    "hint",    "No clients found. Verify your API key and subdomain are correct."
            ));
        }

        return ResponseEntity.ok(Map.of(
                "clients", clients,
                "total",   clients.size(),
                "hint",    "Copy the clientId of your target company and set it as SUPEROPS_CLIENT_ID"
        ));
    }

    // ─── CLIENT USERS (requesters) ───────────────────────────────────────────

    /**
     * Returns users (requesters) registered for a specific SuperOps client company.
     * Use the returned userId as the superOpsRequesterId when creating tickets.
     */
    @GetMapping("/clients/{clientId}/users")
    public ResponseEntity<?> getClientUsers(
            @PathVariable String clientId,
            @RequestParam(defaultValue = "100") int pageSize) {

        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("error", "SuperOps integration is disabled"));
        }

        List<Map<String, String>> users = superOpsClient.getClientUsers(clientId, pageSize);
        return ResponseEntity.ok(Map.of("users", users, "total", users.size()));
    }

    // ─── TECHNICIANS (MSP staff / IT support) ────────────────────────────────

    /**
     * Returns all SuperOps technicians (MSP staff members).
     * Use the returned userId as the superOpsTechnicianId when creating tickets.
     */
    @GetMapping("/technicians")
    public ResponseEntity<?> getTechnicians(
            @RequestParam(defaultValue = "100") int pageSize) {

        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("error", "SuperOps integration is disabled"));
        }

        List<Map<String, String>> technicians = superOpsClient.getTechnicians(pageSize);
        return ResponseEntity.ok(Map.of("technicians", technicians, "total", technicians.size()));
    }

    // ─── CLIENTS & REQUESTERS CACHE ──────────────────────────────────────────

    /**
     * Pulls all clients and requesters from SuperOps and stores them locally.
     * Call once after startup, then it runs automatically every 15 minutes.
     */
    /**
     * Kicks off a background cache sync and returns 202 Accepted immediately.
     * The sync makes 1 + N SuperOps API calls (N = number of clients), so it can take
     * 30-60+ seconds — far too long for the gateway's 10s circuit-breaker timeout.
     * Clients should reload cached data after ~30s or listen for a refresh event.
     */
    @PostMapping("/cache/sync")
    public ResponseEntity<Map<String, Object>> syncCache() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }
        log.info("[SuperOps] Manual cache sync triggered — running in background");
        CompletableFuture.runAsync(() -> {
            try {
                superOpsSyncService.syncClientsAndRequesters();
            } catch (Exception e) {
                log.error("[SuperOps] Background cache sync failed: {}", e.getMessage(), e);
            }
        });
        return ResponseEntity.accepted().body(Map.of(
                "status",  "accepted",
                "message", "Cache sync started in background — data will update in ~30s"
        ));
    }

    /** Returns all cached clients — instant, no SuperOps API call. */
    @GetMapping("/cache/clients")
    public ResponseEntity<List<SuperOpsClientCache>> getCachedClients() {
        return ResponseEntity.ok(superOpsSyncService.getCachedClients());
    }

    /**
     * Returns cached clients with requester counts — used by the Companies dashboard.
     * GET /superops/cache/companies
     */
    @GetMapping("/cache/companies")
    public ResponseEntity<List<Map<String, Object>>> getCachedCompanies() {
        return ResponseEntity.ok(superOpsSyncService.getCachedClientsWithStats());
    }

    /** Returns cached requesters, optionally filtered by clientId. */
    @GetMapping("/cache/requesters")
    public ResponseEntity<List<SuperOpsRequesterCache>> getCachedRequesters(
            @RequestParam(required = false) String clientId) {
        return ResponseEntity.ok(superOpsSyncService.getCachedRequesters(clientId));
    }

    // ─── COMPANY → CLIENT SYNC ────────────────────────────────────────────────

    /**
     * Fetches all clients + requesters from the SuperOps portal and upserts
     * them as VegaOps companies + users in the Identity-Service.
     * This is the primary "Sync from SuperOps" action triggered from the UI.
     *
     * POST /superops/companies/sync-from-portal
     */
    @PostMapping("/companies/sync-from-portal")
    public ResponseEntity<Map<String, Object>> syncCompaniesFromPortal() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }
        log.info("[SuperOps] sync-from-portal triggered via API");
        Map<String, Object> result = superOpsSyncService.syncCompaniesFromPortal();
        return ResponseEntity.ok(result);
    }

    /**
     * Syncs VegaOps companies to SuperOps as clients.
     * - Matches by name if a SuperOps client already exists
     * - Creates new SuperOps clients for unmatched companies
     */
    @PostMapping("/companies/sync")
    public ResponseEntity<Map<String, Object>> syncCompanies() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }

        log.info("[SuperOps] Company sync triggered via API");
        Map<String, Object> result = superOpsSyncService.syncCompanies();
        return ResponseEntity.ok(result);
    }

    /**
     * Returns all stored VegaOps company ↔ SuperOps client mappings.
     */
    @GetMapping("/companies/mappings")
    public ResponseEntity<List<SuperOpsCompanyMapping>> getCompanyMappings() {
        return ResponseEntity.ok(superOpsSyncService.getCompanyMappings());
    }

    /**
     * Full sync: creates/links VegaOps companies in SuperOps, then creates each
     * company's users as SuperOps requesters. Idempotent — already-synced users skipped.
     *
     * POST /superops/companies/sync-with-users
     */
    @PostMapping("/companies/sync-with-users")
    public ResponseEntity<Map<String, Object>> syncCompaniesWithUsers() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }
        log.info("[SuperOps] Full company+users sync triggered via API");
        Map<String, Object> result = superOpsSyncService.syncCompaniesWithUsers();
        return ResponseEntity.ok(result);
    }

    // ─── COMPANY MAPPING (used by Asset dashboard) ───────────────────────────

    /**
     * Looks up the SuperOps clientId for a VegaOps company.
     * Used by the Asset dashboard to know which SuperOps client to pull assets from.
     *
     * GET /superops/company-mapping/{vegaOpsCompanyId}
     */
    @GetMapping("/company-mapping/{vegaOpsCompanyId}")
    public ResponseEntity<?> getCompanyMapping(@PathVariable String vegaOpsCompanyId) {
        return companyMappingRepository.findByVegaOpsCompanyId(vegaOpsCompanyId)
                .map(m -> ResponseEntity.ok((Object) Map.of(
                        "vegaOpsCompanyId",   m.getVegaOpsCompanyId(),
                        "vegaOpsCompanyName", m.getVegaOpsCompanyName() != null ? m.getVegaOpsCompanyName() : "",
                        "superOpsClientId",   m.getSuperOpsClientId() != null ? m.getSuperOpsClientId() : "",
                        "superOpsClientName", m.getSuperOpsClientName() != null ? m.getSuperOpsClientName() : "",
                        "mapped",             m.getSuperOpsClientId() != null && !m.getSuperOpsClientId().isBlank()
                )))
                .orElse(ResponseEntity.ok(Map.of("mapped", false)));
    }

    /**
     * Saves or updates the SuperOps client link for a VegaOps company.
     * Called from the Asset dashboard "Link to SuperOps" picker.
     *
     * POST /superops/company-mapping
     * Body: { vegaOpsCompanyId, vegaOpsCompanyName, superOpsClientId, superOpsClientName }
     */
    @PostMapping("/company-mapping")
    public ResponseEntity<?> saveCompanyMapping(@RequestBody Map<String, String> body) {
        String vegaOpsId   = body.get("vegaOpsCompanyId");
        String vegaOpsName = body.get("vegaOpsCompanyName");
        String soClientId  = body.get("superOpsClientId");
        String soClientName= body.get("superOpsClientName");

        if (vegaOpsId == null || soClientId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "vegaOpsCompanyId and superOpsClientId are required"));
        }

        SuperOpsCompanyMapping mapping = companyMappingRepository.findByVegaOpsCompanyId(vegaOpsId)
                .orElse(SuperOpsCompanyMapping.builder().build());

        mapping.setVegaOpsCompanyId(vegaOpsId);
        mapping.setVegaOpsCompanyName(vegaOpsName);
        mapping.setSuperOpsClientId(soClientId);
        mapping.setSuperOpsClientName(soClientName);
        mapping.setSyncedAt(java.time.LocalDateTime.now());

        companyMappingRepository.save(mapping);
        log.info("[SuperOps] Company mapping saved: {} → {}", vegaOpsId, soClientId);

        return ResponseEntity.ok(Map.of(
                "status",  "saved",
                "vegaOpsCompanyId",   vegaOpsId,
                "superOpsClientId",   soClientId,
                "superOpsClientName", soClientName != null ? soClientName : ""
        ));
    }

    // ─── USER MAPPINGS (technicians + requesters ↔ VegaOps users) ───────────

    /** List all user mappings, optionally filtered by type (TECHNICIAN / REQUESTER). */
    @GetMapping("/user-mappings")
    public ResponseEntity<List<SuperOpsUserMapping>> getUserMappings(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String clientId) {

        List<SuperOpsUserMapping> result;
        if (clientId != null && !clientId.isBlank()) {
            result = userMappingRepository.findBySuperOpsClientId(clientId);
        } else if (type != null && !type.isBlank()) {
            result = userMappingRepository.findByMappingType(type.toUpperCase());
        } else {
            result = userMappingRepository.findAll();
        }
        return ResponseEntity.ok(result);
    }

    /**
     * Save or update a SuperOps user ↔ VegaOps user link.
     * Body: { vegaOpsUserId, vegaOpsUsername, vegaOpsEmail,
     *         superOpsUserId, superOpsFirstName, superOpsLastName, superOpsEmail,
     *         mappingType (TECHNICIAN|REQUESTER), superOpsClientId? }
     */
    @PostMapping("/user-mappings")
    public ResponseEntity<?> saveUserMapping(@RequestBody Map<String, String> body) {
        String superOpsUserId = body.get("superOpsUserId");
        String vegaOpsUserId  = body.get("vegaOpsUserId");
        String mappingType    = body.get("mappingType");

        if (superOpsUserId == null || vegaOpsUserId == null || mappingType == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "superOpsUserId, vegaOpsUserId and mappingType are required"));
        }

        SuperOpsUserMapping mapping = userMappingRepository
                .findBySuperOpsUserId(superOpsUserId)
                .orElse(SuperOpsUserMapping.builder().build());

        mapping.setSuperOpsUserId(superOpsUserId);
        mapping.setSuperOpsFirstName(body.get("superOpsFirstName"));
        mapping.setSuperOpsLastName(body.get("superOpsLastName"));
        mapping.setSuperOpsEmail(body.get("superOpsEmail"));
        mapping.setVegaOpsUserId(vegaOpsUserId);
        mapping.setVegaOpsUsername(body.get("vegaOpsUsername"));
        mapping.setVegaOpsEmail(body.get("vegaOpsEmail"));
        mapping.setMappingType(mappingType.toUpperCase());
        mapping.setSuperOpsClientId(body.get("superOpsClientId"));

        userMappingRepository.save(mapping);
        log.info("[SuperOps] User mapping saved: {} ({}) → vegaops:{}", superOpsUserId, mappingType, vegaOpsUserId);
        return ResponseEntity.ok(mapping);
    }

    /** Remove a user mapping by SuperOps userId. */
    @DeleteMapping("/user-mappings/{superOpsUserId}")
    public ResponseEntity<?> deleteUserMapping(@PathVariable String superOpsUserId) {
        userMappingRepository.findBySuperOpsUserId(superOpsUserId).ifPresent(m -> {
            userMappingRepository.delete(m);
            log.info("[SuperOps] User mapping removed: {}", superOpsUserId);
        });
        return ResponseEntity.ok(Map.of("status", "deleted", "superOpsUserId", superOpsUserId));
    }

    // ─── FULL PORTAL SYNC ────────────────────────────────────────────────────

    /**
     * Triggers a FULL portal sync — fetches every single entity from SuperOps:
     * all tickets (paginated), all clients, all requesters, all technicians.
     * Runs automatically every 7 hours; use this endpoint to trigger manually.
     *
     * POST /superops/sync/full
     */
    @PostMapping("/sync/full")
    public ResponseEntity<Map<String, Object>> triggerFullSync() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }

        log.info("[SuperOps] Full portal sync triggered via API");
        CompletableFuture.runAsync(() -> {
            try {
                superOpsSyncService.fullPortalSync();
            } catch (Exception e) {
                log.error("[SuperOps] Manual full portal sync failed: {}", e.getMessage(), e);
            }
        });
        return ResponseEntity.accepted().body(Map.of(
                "status", "accepted",
                "message", "Full portal sync started in background — this may take several minutes"
        ));
    }

    // ─── TECHNICIANS CACHE ──────────────────────────────────────────────────

    /** Returns cached technicians — instant, no SuperOps API call. */
    @GetMapping("/cache/technicians")
    public ResponseEntity<List<SuperOpsTechnicianCache>> getCachedTechnicians() {
        return ResponseEntity.ok(superOpsSyncService.getCachedTechnicians());
    }

    /** Triggers a manual technician cache sync. */
    @PostMapping("/cache/technicians/sync")
    public ResponseEntity<Map<String, Object>> syncTechnicians() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "skipped", "reason", "SuperOps integration is disabled"));
        }
        Map<String, Object> result = superOpsSyncService.syncTechnicians();
        return ResponseEntity.ok(result);
    }

    // ─── TICKET CONVERSATIONS (from SuperOps) ────────────────────────────────

    /**
     * Fetches all conversation entries for a ticket directly from SuperOps.
     * The frontend filters by conversation type to populate the 4 tabs:
     *   - Content tab:      DESCRIPTION + REQ_REPLY + TECH_REPLY
     *   - Conversations tab: REQ_REPLY + TECH_REPLY (the back-and-forth thread)
     *   - General Updates:   REQ_NOTIFICATION + TECH_NOTIFICATION
     *
     * GET /superops/tickets/{superOpsTicketId}/conversations
     */
    @GetMapping("/tickets/{superOpsTicketId}/conversations")
    public ResponseEntity<?> getTicketConversations(@PathVariable String superOpsTicketId) {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("error", "SuperOps integration is disabled"));
        }

        List<SuperOpsConversation> conversations = superOpsClient.getTicketConversations(superOpsTicketId);
        return ResponseEntity.ok(Map.of(
                "conversations", conversations,
                "total", conversations.size()
        ));
    }

    /**
     * Fetches all notes (public + private) for a ticket directly from SuperOps.
     * Used by the Notes tab on the ticket detail page.
     *
     * GET /superops/tickets/{superOpsTicketId}/notes
     */
    @GetMapping("/tickets/{superOpsTicketId}/notes")
    public ResponseEntity<?> getTicketNotes(@PathVariable String superOpsTicketId) {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("error", "SuperOps integration is disabled"));
        }

        List<SuperOpsNote> notes = superOpsClient.getTicketNotes(superOpsTicketId);
        return ResponseEntity.ok(Map.of(
                "notes", notes,
                "total", notes.size()
        ));
    }

    // ─── WEBHOOK LISTENER ────────────────────────────────────────────────────

    /**
     * Receives real-time events from SuperOps (ticket created / updated / deleted).
     * Configure in SuperOps: Settings → Webhooks → POST https://<host>/superops/webhook
     *
     * SuperOps expects a 200 OK within a few seconds; processing is done async.
     */
    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> handleWebhook(
            @RequestBody Map<String, Object> payload) {

        log.info("[SuperOps] Webhook received: eventType={}", payload.getOrDefault("eventType", payload.getOrDefault("event", "unknown")));

        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of("status", "ignored", "reason", "integration disabled"));
        }

        try {
            superOpsSyncService.handleWebhookEvent(payload);
        } catch (Throwable e) {
            // Never let errors bubble up — SuperOps must get 200 or it will retry endlessly
            log.error("[SuperOps] Webhook processing error: {}", e.getMessage(), e);
        }

        return ResponseEntity.ok(Map.of("status", "accepted"));
    }

    // ─── MANUAL SYNC ─────────────────────────────────────────────────────────

    /**
     * Triggers an immediate pull sync from SuperOps → VegaOps.
     * The scheduler runs this automatically every 5 minutes; use this endpoint
     * to force an immediate sync without waiting.
     */
    @PostMapping("/tickets/sync")
    public ResponseEntity<Map<String, String>> triggerSync() {
        if (!superOpsClient.isEnabled()) {
            return ResponseEntity.ok(Map.of(
                    "status", "skipped",
                    "reason", "SuperOps integration is disabled"
            ));
        }

        log.info("[SuperOps] Manual sync triggered via API");
        try {
            superOpsSyncService.pullAndSync();
            return ResponseEntity.ok(Map.of(
                    "status",  "completed",
                    "message", "Pull sync from SuperOps completed successfully"
            ));
        } catch (Exception e) {
            log.error("[SuperOps] Manual sync failed: {}", e.getMessage());
            return ResponseEntity.ok(Map.of(
                    "status",  "error",
                    "message", e.getMessage()
            ));
        }
    }
}
