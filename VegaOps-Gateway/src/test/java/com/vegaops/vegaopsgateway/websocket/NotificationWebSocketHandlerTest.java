package com.vegaops.vegaopsgateway.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.reactive.socket.HandshakeInfo;
import org.springframework.web.reactive.socket.WebSocketMessage;
import org.springframework.web.reactive.socket.WebSocketSession;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import reactor.core.publisher.Sinks;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class NotificationWebSocketHandlerTest {

    private NotificationWebSocketHandler handler;

    @BeforeEach
    void setUp() {
        handler = new NotificationWebSocketHandler(new ObjectMapper());
    }

    @Test
    void onNotificationEventBroadcastsWhenNoTargetUser() {
        handler.onNotificationEvent("{\"type\":\"ticket.created\"}");

        boolean shouldReceive = ReflectionTestUtils.invokeMethod(
                handler, "shouldReceiveMessage", "{\"type\":\"ticket.created\"}", "user-1");
        assertTrue(shouldReceive);
    }

    @Test
    void onNotificationEventIgnoresTargetUserWhenSessionMissing() {
        handler.onNotificationEvent("{\"type\":\"notification\",\"userId\":\"missing-user\"}");

        assertEquals(0, handler.getConnectedClientsCount());
    }

    @Test
    void onNotificationEventSendsDirectlyWhenTargetSessionIsOpen() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.isOpen()).thenReturn(true);
        when(session.textMessage(any(String.class))).thenAnswer(invocation -> mock(org.springframework.web.reactive.socket.WebSocketMessage.class));
        when(session.send(any())).thenReturn(Mono.empty());

        @SuppressWarnings("unchecked")
        Map<String, WebSocketSession> userSessions =
                (Map<String, WebSocketSession>) ReflectionTestUtils.getField(handler, "userSessions");
        userSessions.put("user-123", session);

        handler.onNotificationEvent("{\"userId\":\"user-123\",\"type\":\"notification\"}");

        verify(session).send(any());
    }

    @Test
    void onNotificationEventSkipsSendWhenTargetSessionClosed() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.isOpen()).thenReturn(false);

        @SuppressWarnings("unchecked")
        Map<String, WebSocketSession> userSessions =
                (Map<String, WebSocketSession>) ReflectionTestUtils.getField(handler, "userSessions");
        userSessions.put("user-closed", session);

        handler.onNotificationEvent("{\"userId\":\"user-closed\",\"type\":\"notification\"}");

        verify(session, org.mockito.Mockito.never()).send(any());
    }

    @Test
    void onNotificationEventFallsBackToRawBroadcastOnInvalidJson() {
        handler.onNotificationEvent("not-json");

        boolean shouldReceive = ReflectionTestUtils.invokeMethod(
                handler, "shouldReceiveMessage", "not-json", "any-user");
        assertTrue(shouldReceive);
    }

    @Test
    void shouldReceiveMessageRespectsTargetUserId() {
        boolean shouldReceive = ReflectionTestUtils.invokeMethod(
                handler, "shouldReceiveMessage", "{\"userId\":\"user-1\"}", "user-1");
        boolean shouldNotReceive = ReflectionTestUtils.invokeMethod(
                handler, "shouldReceiveMessage", "{\"userId\":\"user-2\"}", "user-1");

        assertTrue(shouldReceive);
        assertFalse(shouldNotReceive);
    }

    @Test
    void extractUserIdFromQueryStringHasPriority() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getHandshakeInfo()).thenReturn(mock(org.springframework.web.reactive.socket.HandshakeInfo.class));
        when(session.getHandshakeInfo().getUri()).thenReturn(URI.create("ws://localhost/ws/notifications?userId=query-user&x=1"));
        when(session.getAttributes()).thenReturn(new HashMap<>());

        String userId = ReflectionTestUtils.invokeMethod(handler, "extractUserId", session);
        assertEquals("query-user", userId);
    }

    @Test
    void extractUserIdUsesAttributesWhenQueryMissing() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getHandshakeInfo()).thenReturn(mock(org.springframework.web.reactive.socket.HandshakeInfo.class));
        when(session.getHandshakeInfo().getUri()).thenReturn(URI.create("ws://localhost/ws/notifications"));
        Map<String, Object> attributes = new HashMap<>();
        attributes.put("userId", "attr-user");
        when(session.getAttributes()).thenReturn(attributes);

        String userId = ReflectionTestUtils.invokeMethod(handler, "extractUserId", session);
        assertEquals("attr-user", userId);
    }

    @Test
    void extractUserIdFallsBackToAnonymousId() {
        WebSocketSession session = mock(WebSocketSession.class);
        when(session.getHandshakeInfo()).thenReturn(mock(org.springframework.web.reactive.socket.HandshakeInfo.class));
        when(session.getHandshakeInfo().getUri()).thenReturn(URI.create("ws://localhost/ws/notifications"));
        when(session.getAttributes()).thenReturn(new HashMap<>());
        when(session.getId()).thenReturn("session-99");

        String userId = ReflectionTestUtils.invokeMethod(handler, "extractUserId", session);
        assertEquals("anonymous_session-99", userId);
    }

    @Test
    void handleRegistersAndCleansUpSession() {
        WebSocketSession session = mock(WebSocketSession.class);
        HandshakeInfo handshakeInfo = mock(HandshakeInfo.class);
        WebSocketMessage webSocketMessage = mock(WebSocketMessage.class);

        when(handshakeInfo.getUri()).thenReturn(URI.create("ws://localhost/ws/notifications?userId=user-a"));
        when(session.getHandshakeInfo()).thenReturn(handshakeInfo);
        when(session.getAttributes()).thenReturn(new HashMap<>());
        when(session.getId()).thenReturn("s-1");
        when(session.receive()).thenReturn(Flux.empty());
        when(session.textMessage(any(String.class))).thenReturn(webSocketMessage);
        when(session.send(any())).thenAnswer(invocation -> Flux.from(invocation.getArgument(0)).take(1).then());

        handler.handle(session).block();

        assertEquals(0, handler.getConnectedClientsCount());
        verify(session).send(any());
    }

    @Test
    void handleRespondsToHeartbeatWithPong() {
        WebSocketSession session = mock(WebSocketSession.class);
        HandshakeInfo handshakeInfo = mock(HandshakeInfo.class);
        WebSocketMessage incomingMessage = mock(WebSocketMessage.class);
        WebSocketMessage outgoingMessage = mock(WebSocketMessage.class);

        when(handshakeInfo.getUri()).thenReturn(URI.create("ws://localhost/ws/notifications?userId=user-b"));
        when(session.getHandshakeInfo()).thenReturn(handshakeInfo);
        when(session.getAttributes()).thenReturn(new HashMap<>());
        when(session.getId()).thenReturn("s-2");
        when(incomingMessage.getPayloadAsText()).thenReturn("ping");
        when(session.receive()).thenReturn(Flux.just(incomingMessage));
        when(session.textMessage(any(String.class))).thenReturn(outgoingMessage);
        when(session.isOpen()).thenReturn(true);
        when(session.send(any())).thenAnswer(invocation -> Flux.from(invocation.getArgument(0)).take(1).then());

        handler.handle(session).block();

        assertEquals(0, handler.getConnectedClientsCount());
    }

    @Test
    void handleIncomingLambdaSendsPongWhenPingAndSessionOpen() {
        WebSocketSession session = mock(WebSocketSession.class);
        WebSocketMessage incomingMessage = mock(WebSocketMessage.class);
        WebSocketMessage outgoingMessage = mock(WebSocketMessage.class);

        when(incomingMessage.getPayloadAsText()).thenReturn("heartbeat-ping");
        when(session.isOpen()).thenReturn(true);
        when(session.textMessage(any(String.class))).thenReturn(outgoingMessage);
        when(session.send(any())).thenReturn(Mono.empty());

        ReflectionTestUtils.invokeMethod(handler, "lambda$handle$2", "user-1", session, incomingMessage);

        verify(session).isOpen();
        verify(session).send(any());
    }

    @Test
    void handleIncomingLambdaSkipsPongWhenNotHeartbeat() {
        WebSocketSession session = mock(WebSocketSession.class);
        WebSocketMessage incomingMessage = mock(WebSocketMessage.class);

        when(incomingMessage.getPayloadAsText()).thenReturn("normal-message");

        ReflectionTestUtils.invokeMethod(handler, "lambda$handle$2", "user-1", session, incomingMessage);

        verify(session, org.mockito.Mockito.never()).send(any());
    }

    @Test
    void handleIncomingLambdaSkipsPongWhenSessionClosed() {
        WebSocketSession session = mock(WebSocketSession.class);
        WebSocketMessage incomingMessage = mock(WebSocketMessage.class);

        when(incomingMessage.getPayloadAsText()).thenReturn("ping");
        when(session.isOpen()).thenReturn(false);

        ReflectionTestUtils.invokeMethod(handler, "lambda$handle$2", "user-1", session, incomingMessage);

        verify(session).isOpen();
        verify(session, org.mockito.Mockito.never()).send(any());
    }

    @Test
    void handleFilterLambdaDelegatesToShouldReceiveMessage() {
        boolean allowed = ReflectionTestUtils.invokeMethod(
                handler, "lambda$handle$1", "user-7", "{\"userId\":\"user-7\"}");
        boolean denied = ReflectionTestUtils.invokeMethod(
                handler, "lambda$handle$1", "user-7", "{\"userId\":\"other\"}");

        assertTrue(allowed);
        assertFalse(denied);
    }

    @Test
    void onNotificationEventHandlesBroadcastSinkFailureBranch() {
        @SuppressWarnings("unchecked")
        Sinks.Many<String> failingSink = mock(Sinks.Many.class);
        when(failingSink.tryEmitNext(any(String.class))).thenReturn(Sinks.EmitResult.FAIL_NON_SERIALIZED);
        ReflectionTestUtils.setField(handler, "broadcastSink", failingSink);

        handler.onNotificationEvent("{\"type\":\"notification\"}");

        verify(failingSink).tryEmitNext(any(String.class));
    }
}
