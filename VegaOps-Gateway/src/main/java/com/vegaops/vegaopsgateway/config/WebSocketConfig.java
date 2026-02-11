package com.vegaops.vegaopsgateway.config;

import com.vegaops.vegaopsgateway.websocket.NotificationWebSocketHandler;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.reactive.HandlerMapping;
import org.springframework.web.reactive.handler.SimpleUrlHandlerMapping;
import org.springframework.web.reactive.socket.server.support.WebSocketHandlerAdapter;

import java.util.HashMap;
import java.util.Map;

// WebSocket configuration for the Gateway. Maps WebSocket endpoints to handlers.
@Configuration
public class WebSocketConfig {

    @Bean
    public HandlerMapping webSocketMapping(NotificationWebSocketHandler notificationHandler) {
        Map<String, Object> map = new HashMap<>();
        map.put("/ws/notifications", notificationHandler);

        SimpleUrlHandlerMapping handlerMapping = new SimpleUrlHandlerMapping();
        handlerMapping.setUrlMap(map);
        handlerMapping.setOrder(-1); // Before other handlers
        return handlerMapping;
    }

    @Bean
    public WebSocketHandlerAdapter handlerAdapter() {
        return new WebSocketHandlerAdapter();
    }
}
