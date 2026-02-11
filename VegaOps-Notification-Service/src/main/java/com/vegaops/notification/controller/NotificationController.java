package com.vegaops.notification.controller;

import com.vegaops.notification.dto.NotificationEvent;
import com.vegaops.notification.dto.NotificationResponse;
import com.vegaops.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Slf4j
public class NotificationController {

    private final NotificationService notificationService;

    // Send manual notification
    @PostMapping("/send")
    public ResponseEntity<String> sendNotification(@RequestBody NotificationEvent event) {
        log.info("Received manual notification request: type={}, recipient={}",
                event.getType(), event.getRecipient());

        notificationService.processNotificationEvent(event);

        return ResponseEntity.ok("Notification queued successfully");
    }

    // Send email notification
    @PostMapping("/send/email")
    public ResponseEntity<String> sendEmail(@RequestBody NotificationEvent event) {
        log.info("Received email notification request: recipient={}", event.getRecipient());

        notificationService.sendEmailNotification(event);

        return ResponseEntity.ok("Email notification queued successfully");
    }

    // Send SMS notification
    @PostMapping("/send/sms")
    public ResponseEntity<String> sendSms(@RequestBody NotificationEvent event) {
        log.info("Received SMS notification request: recipient={}", event.getRecipient());

        notificationService.sendSmsNotification(event);

        return ResponseEntity.ok("SMS notification queued successfully");
    }

    // Get user notifications
    @GetMapping("/user/{userId}")
    public ResponseEntity<Page<NotificationResponse>> getUserNotifications(
            @PathVariable String userId,
            Pageable pageable
    ) {
        log.info("Fetching notifications for user: {}", userId);

        Page<NotificationResponse> notifications = notificationService.getUserNotifications(userId, pageable);

        return ResponseEntity.ok(notifications);
    }

    // Retry failed notifications
    @PostMapping("/retry-failed")
    public ResponseEntity<String> retryFailedNotifications() {
        log.info("Retrying failed notifications");

        notificationService.retryFailedNotifications();

        return ResponseEntity.ok("Failed notifications retry initiated");
    }

    // Process scheduled notifications
    @PostMapping("/process-scheduled")
    public ResponseEntity<String> processScheduledNotifications() {
        log.info("Processing scheduled notifications");

        notificationService.processScheduledNotifications();

        return ResponseEntity.ok("Scheduled notifications processed");
    }

    // Health check
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Notification Service is running");
    }
}
