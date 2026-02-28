package com.vegaops.ticketservice.controller;

import com.vegaops.ticketservice.integration.superops.SuperOpsTicketClient;
import com.vegaops.ticketservice.service.SuperOpsSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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

    private final SuperOpsTicketClient superOpsClient;
    private final SuperOpsSyncService  superOpsSyncService;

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
