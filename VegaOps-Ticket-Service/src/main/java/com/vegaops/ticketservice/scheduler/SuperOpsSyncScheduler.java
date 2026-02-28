package com.vegaops.ticketservice.scheduler;

import com.vegaops.ticketservice.service.SuperOpsSyncService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Runs the SuperOps pull sync on a fixed schedule.
 * Every 5 minutes it fetches the latest 50 tickets from SuperOps
 * and reconciles them with the local VegaOps database.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SuperOpsSyncScheduler {

    private final SuperOpsSyncService superOpsSyncService;

    /**
     * Pull tickets from SuperOps every 5 minutes.
     * Adjust the cron expression or fixedDelay to tune the frequency.
     */
    @Scheduled(fixedDelayString = "${integration.superops.sync-interval-ms:300000}")
    public void syncTicketsFromSuperOps() {
        log.debug("[SuperOps Scheduler] Running pull sync...");
        try {
            superOpsSyncService.pullAndSync();
        } catch (Exception e) {
            log.error("[SuperOps Scheduler] Pull sync failed: {}", e.getMessage());
        }
    }
}
