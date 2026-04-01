package com.vegaops.ticketservice.scheduler;

import com.vegaops.ticketservice.service.SuperOpsSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class SuperOpsSyncScheduler {

    private final SuperOpsSyncService superOpsSyncService;

    /** On startup: populate cache, import companies+users, then import all existing tickets. */
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        log.info("[SuperOps Scheduler] Startup: syncing clients cache...");
        try {
            superOpsSyncService.syncClientsAndRequesters();
        } catch (Exception e) {
            log.warn("[SuperOps Scheduler] Startup cache sync failed (non-fatal): {}", e.getMessage());
        }
        try {
            log.info("[SuperOps Scheduler] Startup: syncing companies from SuperOps portal...");
            superOpsSyncService.syncCompaniesFromPortal();
        } catch (Exception e) {
            log.warn("[SuperOps Scheduler] Startup company sync failed (non-fatal): {}", e.getMessage());
        }
        try {
            log.info("[SuperOps Scheduler] Startup: importing all SuperOps tickets...");
            superOpsSyncService.pullAndSync();
        } catch (Exception e) {
            log.warn("[SuperOps Scheduler] Startup ticket import failed (non-fatal): {}", e.getMessage());
        }
    }

    /**
     * Incremental ticket sync — every 20 seconds.
     * Only processes tickets whose updatedTime changed since last run.
     * Most cycles process 0 tickets (no-op), giving near real-time updates
     * with minimal API load.
     */
    @Scheduled(fixedDelayString = "${integration.superops.sync-interval-ms:20000}")
    public void syncTicketsFromSuperOps() {
        try {
            superOpsSyncService.pullAndSync();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Ticket sync failed: {}", e.getMessage());
        }
    }

    /**
     * Full re-sync safety net — every 60 seconds.
     * Resets lastSyncTime so ALL tickets are re-evaluated,
     * catching any edge cases the incremental sync might have missed.
     */
    @Scheduled(fixedDelay = 60000)
    public void fullResync() {
        log.info("[SuperOps Scheduler] Running full re-sync safety net...");
        try {
            superOpsSyncService.resetSyncTime();
            superOpsSyncService.pullAndSync();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Full re-sync failed: {}", e.getMessage());
        }
    }

    /** Clients & requesters cache refresh + company sync — every 15 minutes. */
    @Scheduled(fixedDelay = 900000)
    public void refreshClientsCache() {
        try {
            superOpsSyncService.syncClientsAndRequesters();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Cache refresh failed: {}", e.getMessage());
        }
        try {
            superOpsSyncService.syncCompaniesFromPortal();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Company sync failed: {}", e.getMessage());
        }
    }

    /**
     * Full portal sync — every 7 hours.
     * Fetches EVERY entity from SuperOps: all tickets (paginated), all clients,
     * all requesters per client, all technicians. Persists everything locally
     * and pushes companies/users to Identity-Service.
     *
     * 7 hours = 25,200,000 ms. Initial delay: 5 minutes (let incremental syncs warm up first).
     */
    @Scheduled(fixedDelayString = "${integration.superops.full-sync-interval-ms:25200000}", initialDelay = 300000)
    public void fullPortalSync() {
        log.info("[SuperOps Scheduler] ═══ 7-HOUR FULL PORTAL SYNC TRIGGERED ═══");
        try {
            superOpsSyncService.fullPortalSync();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Full portal sync failed: {}", e.getMessage(), e);
        }
    }
}
