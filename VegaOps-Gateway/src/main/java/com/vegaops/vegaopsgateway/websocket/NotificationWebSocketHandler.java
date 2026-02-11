package com.vegaops.vegaopsgateway.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.socket.WebSocketHandler;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

// WebSocket handler for real-time notifications. Maintains WebSocket connections and broadcasts Kafka messages to conne...
@Component
@Slf4j
public class NotificationWebSocketHandler implements WebSocketHandler {

    private final ObjectMapper objectMapper;
    
    // Store sessions by user ID for targeted notifications
    private final Map<String, WebSocketSession> userSessions = new ConcurrentHashMap<>();
    
    // Sink for broadcasting messages to all connected clients
    private final Sinks.Many<String> broadcastSink = Sinks.many().multicast().onBackpressureBuffer();

    public NotificationWebSocketHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> handle(WebSocketSession session) {
        String userId = extractUserId(session);
        
        if (userId != null) {
            userSessions.put(userId, session);
            log.info("WebSocket connected for user: {}. Total sessions: {}", userId, userSessions.size());
        } else {
            log.warn("WebSocket connection without user ID");
        }

        // Send welcome message
        Mono<Void> sendWelcome = session.send(Mono.just(session.textMessage(
            "{\"type\":\"connection\",\"status\":\"connected\",\"userId\":\"" + userId + "\"}"
        )));

        // Handle incoming messages (heartbeat/acknowledgment) - use Flux to keep connection open
        Flux<Void> handleIncoming = session.receive()
            .flatMap(message -> {
                String payload = message.getPayloadAsText();
                log.debug("Received WebSocket message from {}: {}", userId, payload);
                
                // Handle heartbeat
                if (payload.contains("heartbeat") || payload.contains("ping")) {
                    return session.send(Mono.just(session.textMessage("{\"type\":\"pong\"}")))
                        .thenMany(Flux.empty());
                }
                
                return Flux.empty();
            });

        // Broadcast messages from Kafka to this session
        Flux<String> broadcastMessages = broadcastSink.asFlux()
            .filter(msg -> shouldReceiveMessage(msg, userId));

        Mono<Void> sendBroadcasts = session.send(
            broadcastMessages.map(session::textMessage)
        );

        // Clean up on disconnect
        Runnable cleanup = () -> {
            if (userId != null) {
                userSessions.remove(userId);
                log.info("WebSocket disconnected for user: {}. Total sessions: {}", userId, userSessions.size());
            }
        };

        // Combine all flows: welcome first, then handle incoming and broadcasts in parallel
        return sendWelcome
            .thenMany(Flux.merge(handleIncoming, sendBroadcasts))
            .then()
            .doFinally(signal -> cleanup.run());
    }

    // Listen to notification events from Kafka and broadcast to WebSocket clients. This listener is conditional and will on...
    @KafkaListener(
        topics = {
            "notification-events",
            "user-events", 
            "ticket-events",
            "identity-events"
        },
        groupId = "gateway-websocket-group"
    )
    @ConditionalOnProperty(name = "spring.kafka.enabled", havingValue = "true", matchIfMissing = true)
    public void onNotificationEvent(String message) {
        log.debug("Received Kafka message for WebSocket broadcast: {}", message);
        
        try {
            // Parse to check if it has a target user
            Map<String, Object> event = objectMapper.readValue(message, Map.class);
            String targetUserId = (String) event.get("userId");
            
            if (targetUserId != null && userSessions.containsKey(targetUserId)) {
                // Send to specific user
                WebSocketSession session = userSessions.get(targetUserId);
                if (session.isOpen()) {
                    session.send(Mono.just(session.textMessage(message))).subscribe();
                }
            } else {
                // Broadcast to all connected clients
                Sinks.EmitResult result = broadcastSink.tryEmitNext(message);
                if (result.isFailure()) {
                    log.warn("Failed to broadcast message: {}", result);
                }
            }
        } catch (Exception e) {
            log.error("Error processing Kafka message for WebSocket: {}", e.getMessage());
            // Still try to broadcast raw message
            broadcastSink.tryEmitNext(message);
        }
    }

    private String extractUserId(WebSocketSession session) {
        // Try to get user ID from session attributes or query params
        String query = session.getHandshakeInfo().getUri().getQuery();
        if (query != null && query.contains("userId=")) {
            String[] params = query.split("&");
            for (String param : params) {
                if (param.startsWith("userId=")) {
                    return param.substring(7);
                }
            }
        }
        
        // Try from session attributes (set by JWT authentication)
        Object userId = session.getAttributes().get("userId");
        if (userId != null) {
            return userId.toString();
        }
        
        // Generate anonymous ID
        return "anonymous_" + session.getId();
    }

    private boolean shouldReceiveMessage(String message, String userId) {
        try {
            Map<String, Object> event = objectMapper.readValue(message, Map.class);
            String targetUserId = (String) event.get("userId");
            
            // If no specific target, broadcast to all
            if (targetUserId == null) {
                return true;
            }
            
            // Only send to target user
            return targetUserId.equals(userId);
        } catch (Exception e) {
            // On parse error, allow the message through
            return true;
        }
    }

    public int getConnectedClientsCount() {
        return userSessions.size();
    }
}
