package com.vegaops.vegaopsidentityservice.event;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Component
@RequiredArgsConstructor
@Slf4j
public class IdentityEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    private static final String IDENTITY_EVENTS_TOPIC = "identity-events";
    private static final String AUDIT_EVENTS_TOPIC = "audit-events";

    public void publishAccountUnlocked(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "ACCOUNT_UNLOCKED", userId, username, performedBy, null);
    }

    public void publishAccountLocked(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "ACCOUNT_LOCKED", userId, username, performedBy, null);
    }

    public void publishPasswordReset(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "PASSWORD_RESET", userId, username, performedBy, null);
    }

    public void publishMfaReset(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "MFA_RESET", userId, username, performedBy, null);
    }

    public void publishSessionTerminated(String userId, String username, String performedBy, int sessionCount) {
        Map<String, Object> details = new HashMap<>();
        details.put("sessionsTerminated", sessionCount);
        publishEvent(IDENTITY_EVENTS_TOPIC, "SESSION_TERMINATED", userId, username, performedBy, details);
    }

    public void publishAdLink(String userId, String username, String upn, String performedBy) {
        Map<String, Object> details = new HashMap<>();
        details.put("userPrincipalName", upn);
        publishEvent(IDENTITY_EVENTS_TOPIC, "AD_LINK", userId, username, performedBy, details);
    }

    public void publishAdUnlink(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "AD_UNLINK", userId, username, performedBy, null);
    }

    public void publishAdSync(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "AD_SYNC", userId, username, performedBy, null);
    }

    public void publishUserCreated(String userId, String username, String displayName, String performedBy) {
        Map<String, Object> details = new HashMap<>();
        details.put("displayName", displayName);
        publishEvent(IDENTITY_EVENTS_TOPIC, "USER_CREATED", userId, username, performedBy, details);
    }

    public void publishUserUpdated(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "USER_UPDATED", userId, username, performedBy, null);
    }

    public void publishUserDeleted(String userId, String username, String performedBy) {
        publishEvent(IDENTITY_EVENTS_TOPIC, "USER_DELETED", userId, username, performedBy, null);
    }

    public void publishAuditEvent(String action, String targetUserId, String targetUsername,
                                   String performedBy, boolean success, String errorMessage) {
        Map<String, Object> event = new HashMap<>();
        event.put("eventType", "AUDIT");
        event.put("action", action);
        event.put("targetUserId", targetUserId);
        event.put("targetUsername", targetUsername);
        event.put("performedBy", performedBy);
        event.put("success", success);
        event.put("errorMessage", errorMessage);
        event.put("timestamp", LocalDateTime.now().toString());
        event.put("service", "identity-service");

        sendToKafka(AUDIT_EVENTS_TOPIC, targetUserId, event);
    }

    private void publishEvent(String topic, String eventType, String userId, String username,
                              String performedBy, Map<String, Object> additionalDetails) {
        Map<String, Object> event = new HashMap<>();
        event.put("eventType", eventType);
        event.put("userId", userId);
        event.put("username", username);
        event.put("performedBy", performedBy);
        event.put("timestamp", LocalDateTime.now().toString());
        event.put("service", "identity-service");

        if (additionalDetails != null) {
            event.putAll(additionalDetails);
        }

        sendToKafka(topic, userId, event);
    }

    private void sendToKafka(String topic, String key, Map<String, Object> event) {
        try {
            String message = objectMapper.writeValueAsString(event);
            kafkaTemplate.send(topic, key, message)
                .whenComplete((result, ex) -> {
                    if (ex != null) {
                        log.error("Failed to send event to Kafka topic {}: {}", topic, ex.getMessage());
                    } else {
                        log.debug("Event sent to Kafka topic {}: {}", topic, event.get("eventType"));
                    }
                });
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize event: {}", e.getMessage());
        }
    }
}

