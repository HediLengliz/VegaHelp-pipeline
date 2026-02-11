package com.vegaops.notification.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class PushNotificationService {

    @Value("${firebase.enabled:false}")
    private boolean firebaseEnabled;

    // Send push notification TODO: Implement Firebase Cloud Messaging integration
    @Async
    public void sendPushNotification(String deviceToken, String title, String body) {
        if (!firebaseEnabled) {
            log.warn("Push notifications are disabled. Would have sent: title={}, body={}", title, body);
            return;
        }

        try {
            log.info("Sending push notification to device: {}", deviceToken);

            // TODO: Implement Firebase FCM
            // FirebaseMessaging.getInstance().send(message);

            log.info("Push notification sent successfully (stub)");

        } catch (Exception e) {
            log.error("Failed to send push notification: {}", e.getMessage(), e);
            throw new RuntimeException("Failed to send push notification", e);
        }
    }

    // Send notification to topic
    @Async
    public void sendToTopic(String topic, String title, String body) {
        if (!firebaseEnabled) {
            log.warn("Push notifications are disabled. Would have sent to topic {}: {}", topic, title);
            return;
        }

        try {
            log.info("Sending push notification to topic: {}", topic);

            // TODO: Implement Firebase FCM topic messaging

            log.info("Topic notification sent successfully (stub)");

        } catch (Exception e) {
            log.error("Failed to send topic notification: {}", e.getMessage(), e);
        }
    }
}
