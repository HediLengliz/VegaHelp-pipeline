package com.vegaops.notification.config;

import com.vegaops.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableScheduling
@Slf4j
@RequiredArgsConstructor
public class SchedulerConfig {

    private final NotificationService notificationService;

    // Retry failed notifications every 10 minutes
    @Scheduled(fixedDelay = 600000, initialDelay = 60000)
    public void retryFailedNotifications() {
        log.debug("Running scheduled task: retryFailedNotifications");
        try {
            notificationService.retryFailedNotifications();
        } catch (Exception e) {
            log.error("Error in retryFailedNotifications scheduler: {}", e.getMessage(), e);
        }
    }

    // Process scheduled notifications every 5 minutes
    @Scheduled(fixedDelay = 300000, initialDelay = 30000)
    public void processScheduledNotifications() {
        log.debug("Running scheduled task: processScheduledNotifications");
        try {
            notificationService.processScheduledNotifications();
        } catch (Exception e) {
            log.error("Error in processScheduledNotifications scheduler: {}", e.getMessage(), e);
        }
    }
}
