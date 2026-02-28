package com.vegaops.ticketservice.scheduler;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.vegaops.ticketservice.service.SlaService;

@Component
@RequiredArgsConstructor
@Slf4j
public class SlaMonitorScheduler {
    private final SlaService slaService;

    //Check for SLA breaches every 5 minutes
    @Scheduled(fixedRate = 300000) // 5 minutes
    public void checkSlaBreaches() {
        log.debug("Running SLA breach check...");
        try {
            slaService.checkSlaBreaches();
        } catch (Exception e) {
            log.error("Error during SLA breach check: {}", e.getMessage());
        }
    }
}
