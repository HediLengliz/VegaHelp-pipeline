package com.vegaops.aiservice.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.vegaops.aiservice.dto.request.ChatRequest;
import com.vegaops.aiservice.service.AiAgentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Slf4j
@RequiredArgsConstructor
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final AiAgentService aiAgentService;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(@NonNull WebSocketSession session) {
        sessions.put(session.getId(), session);
        log.info("WebSocket connection established: {}", session.getId());
        try {
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                Map.of("type", "connected", "sessionId", session.getId())
            )));
        } catch (Exception e) {
            log.error("Error sending connection message", e);
        }
    }

    @Override
    protected void handleTextMessage(@NonNull WebSocketSession session, @NonNull TextMessage message) throws Exception {
        try {
            ChatRequest request = objectMapper.readValue(message.getPayload(), ChatRequest.class);
            log.info("WebSocket chat request from session: {}", session.getId());

            // Send typing indicator
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                Map.of("type", "typing", "status", true)
            )));

            // Process with AI service
            aiAgentService.processChat(request)
                .subscribe(
                    response -> {
                        try {
                            // Send the response
                            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                                Map.of(
                                    "type", "message",
                                    "response", response.getResponse(),
                                    "sessionId", response.getSessionId(),
                                    "provider", response.getProvider(),
                                    "model", response.getModel()
                                )
                            )));
                            // Send typing done
                            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                                Map.of("type", "typing", "status", false)
                            )));
                        } catch (Exception e) {
                            log.error("Error sending WebSocket response", e);
                        }
                    },
                    error -> {
                        try {
                            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                                Map.of(
                                    "type", "error",
                                    "message", "Failed to process your request. Please try again."
                                )
                            )));
                        } catch (Exception e) {
                            log.error("Error sending error message", e);
                        }
                    }
                );
        } catch (Exception e) {
            log.error("Error processing WebSocket message", e);
            session.sendMessage(new TextMessage(objectMapper.writeValueAsString(
                Map.of("type", "error", "message", "Invalid message format.")
            )));
        }
    }

    @Override
    public void afterConnectionClosed(@NonNull WebSocketSession session, @NonNull CloseStatus status) {
        sessions.remove(session.getId());
        log.info("WebSocket connection closed: {} with status: {}", session.getId(), status);
    }
}
