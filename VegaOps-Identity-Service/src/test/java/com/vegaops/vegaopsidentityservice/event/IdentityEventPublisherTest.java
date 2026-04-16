package com.vegaops.vegaopsidentityservice.event;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

import java.util.concurrent.CompletableFuture;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class IdentityEventPublisherTest {
    private KafkaTemplate<String, String> kafkaTemplate;
    private ObjectMapper objectMapper;
    private IdentityEventPublisher publisher;

    @BeforeEach
    void setUp() {
        kafkaTemplate = mock(KafkaTemplate.class);
        objectMapper = spy(new ObjectMapper());
        publisher = new IdentityEventPublisher(kafkaTemplate, objectMapper);
    }

    @Test
    void publishesAllIdentityEvents() throws Exception {
        when(kafkaTemplate.send(any(), any(), any())).thenReturn(CompletableFuture.completedFuture(null));

        publisher.publishAccountUnlocked("u1", "user", "admin");
        publisher.publishAccountLocked("u1", "user", "admin");
        publisher.publishPasswordReset("u1", "user", "admin");
        publisher.publishMfaReset("u1", "user", "admin");
        publisher.publishSessionTerminated("u1", "user", "admin", 2);
        publisher.publishAdLink("u1", "user", "u@x", "admin");
        publisher.publishAdUnlink("u1", "user", "admin");
        publisher.publishAdSync("u1", "user", "admin");
        publisher.publishUserCreated("u1", "user", "User Name", "admin");
        publisher.publishUserUpdated("u1", "user", "admin");
        publisher.publishUserDeleted("u1", "user", "admin");
        publisher.publishAuditEvent("UNLOCK", "u1", "user", "admin", true, null);

        verify(kafkaTemplate, atLeast(12)).send(any(), any(), any());
    }

    @Test
    void serializationErrorIsHandled() throws Exception {
        ObjectMapper brokenMapper = mock(ObjectMapper.class);
        when(kafkaTemplate.send(any(), any(), any())).thenReturn(CompletableFuture.completedFuture(null));
        when(brokenMapper.writeValueAsString(any())).thenThrow(new JsonProcessingException("bad") {});
        IdentityEventPublisher broken = new IdentityEventPublisher(kafkaTemplate, brokenMapper);

        broken.publishAccountUnlocked("u1", "user", "admin");
        verify(kafkaTemplate, never()).send(eq("identity-events"), any(), any());
    }
}
