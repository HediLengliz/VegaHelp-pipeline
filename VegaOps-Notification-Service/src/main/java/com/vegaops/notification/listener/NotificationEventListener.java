package com.vegaops.notification.listener;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.notification.dto.NotificationEvent;
import com.vegaops.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.kafka.support.KafkaHeaders;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class NotificationEventListener {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    // Listen to all notification events from various services
    @KafkaListener(
            topics = {
                    "notification-events",
                    "user-events",
                    "ticket-events",
                    "identity-events",
                    "asset-events",
                    "audit-events"
            },
            groupId = "notification-service-group",
            containerFactory = "kafkaListenerContainerFactory"
    )
    public void handleNotificationEvent(
            @Payload String message,
            @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
            Acknowledgment acknowledgment
    ) {
        try {
            log.info("Received notification event from topic: {}", topic);
            log.debug("Message content: {}", message);

            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);
            event.setEventSource(topic);

            notificationService.processNotificationEvent(event);

            acknowledgment.acknowledge();
            log.info("Successfully processed notification event from topic: {}", topic);

        } catch (JsonProcessingException e) {
            log.error("Failed to parse notification event from topic {}: {}", topic, e.getMessage());
            acknowledgment.acknowledge(); // Acknowledge to prevent reprocessing
        } catch (Exception e) {
            log.error("Error processing notification event from topic {}: {}", topic, e.getMessage(), e);
            // Don't acknowledge - message will be retried
        }
    }

    // Listen specifically to email notification events
    @KafkaListener(
            topics = "email-notifications",
            groupId = "notification-service-email-group",
            containerFactory = "kafkaListenerContainerFactory"
    )
    public void handleEmailNotification(
            @Payload String message,
            Acknowledgment acknowledgment
    ) {
        try {
            log.info("Received email notification event");

            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);
            notificationService.sendEmailNotification(event);

            acknowledgment.acknowledge();

        } catch (Exception e) {
            log.error("Error processing email notification: {}", e.getMessage(), e);
        }
    }

    // Listen specifically to SMS notification events
    @KafkaListener(
            topics = "sms-notifications",
            groupId = "notification-service-sms-group",
            containerFactory = "kafkaListenerContainerFactory"
    )
    public void handleSmsNotification(
            @Payload String message,
            Acknowledgment acknowledgment
    ) {
        try {
            log.info("Received SMS notification event");

            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);
            notificationService.sendSmsNotification(event);

            acknowledgment.acknowledge();

        } catch (Exception e) {
            log.error("Error processing SMS notification: {}", e.getMessage(), e);
        }
    }

    // Listen to ticket-related events and send notifications
    @KafkaListener(
            topics = "ticket-events",
            groupId = "notification-service-ticket-group",
            containerFactory = "kafkaListenerContainerFactory"
    )
    public void handleTicketEvent(
            @Payload String message,
            @Header(KafkaHeaders.RECEIVED_TOPIC) String topic,
            Acknowledgment acknowledgment
    ) {
        try {
            log.info("Received ticket event from topic: {}", topic);

            // Parse event and create appropriate notifications
            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);
            notificationService.handleTicketEventNotification(event);

            acknowledgment.acknowledge();

        } catch (Exception e) {
            log.error("Error processing ticket event: {}", e.getMessage(), e);
        }
    }

    // Listen to identity service events (account unlock, password reset, etc.)
    @KafkaListener(
            topics = "identity-events",
            groupId = "notification-service-identity-group",
            containerFactory = "kafkaListenerContainerFactory"
    )
    public void handleIdentityEvent(
            @Payload String message,
            Acknowledgment acknowledgment
    ) {
        try {
            log.info("Received identity event");

            NotificationEvent event = objectMapper.readValue(message, NotificationEvent.class);
            notificationService.handleIdentityEventNotification(event);

            acknowledgment.acknowledge();

        } catch (Exception e) {
            log.error("Error processing identity event: {}", e.getMessage(), e);
        }
    }
}
