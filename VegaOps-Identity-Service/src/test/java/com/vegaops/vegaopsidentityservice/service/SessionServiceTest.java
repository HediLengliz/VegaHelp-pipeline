package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SessionServiceTest {

    private UserRepository userRepository;
    private MicrosoftGraphClient graphClient;
    private AuditService auditService;
    private SessionService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        graphClient = mock(MicrosoftGraphClient.class);
        auditService = mock(AuditService.class);
        service = new SessionService(userRepository, graphClient, auditService);
    }

    @Test
    void getActiveSessionsUsesGraphWhenLinked() {
        User user = User.builder().id(UUID.randomUUID()).username("john").email("john@contoso.com").adObjectId("ad-1").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        when(graphClient.getActiveSessions("ad-1")).thenReturn(List.of(SessionResponse.SessionInfo.builder().sessionId("s1").build()));

        SessionResponse response = service.getActiveSessions("john");

        assertEquals(1, response.getActiveSessionCount());
        assertEquals("john", response.getUsername());
    }

    @Test
    void getActiveSessionsFallbackNoLink() {
        User user = User.builder().id(UUID.randomUUID()).username("john").email("john@contoso.local").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));

        SessionResponse response = service.getActiveSessions("john");

        assertEquals(0, response.getActiveSessionCount());
        assertEquals("john", response.getUsername());
    }

    @Test
    void resolveAdIdentifierUsesUPNOrEmail() {
        User user1 = User.builder().id(UUID.randomUUID()).username("john").userPrincipalName("john@contoso.com").build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user1));
        when(graphClient.getActiveSessions("john@contoso.com")).thenReturn(List.of());
        assertEquals(0, service.getActiveSessions("john").getActiveSessionCount());

        User user2 = User.builder().id(UUID.randomUUID()).username("jane").email("jane@contoso.com").build();
        when(userRepository.findByUsername("jane")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("jane")).thenReturn(Optional.of(user2));
        when(graphClient.getActiveSessions("jane@contoso.com")).thenReturn(List.of());
        assertEquals(0, service.getActiveSessions("jane").getActiveSessionCount());

        User user3 = User.builder().id(UUID.randomUUID()).username("jack").userPrincipalName("jack@contoso.local").email("jack@contoso.LAN").build();
        when(userRepository.findByUsername("jack")).thenReturn(Optional.of(user3));
        assertEquals(0, service.getActiveSessions("jack").getActiveSessionCount());
    }

    @Test
    void terminateAndRestoreSessionCoverSuccessAndFailure() {
        User user = User.builder().id(UUID.randomUUID()).username("john").email("john@contoso.com").adObjectId("ad-1").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        when(graphClient.revokeAllSessions("ad-1")).thenReturn(true);

        OperationResponse ok = service.terminateAllSessions("john", "admin", "Admin", "127.0.0.1");
        assertTrue(ok.isSuccess());

        OperationResponse restored = service.restoreSession("john", "admin", "Admin", "127.0.0.1");
        assertEquals("SESSION_RESTORE", restored.getOperation());

        when(graphClient.revokeAllSessions("ad-1")).thenReturn(false);
        assertThrows(OperationFailedException.class,
                () -> service.terminateAllSessions("john", "admin", "Admin", "127.0.0.1"));

        User noLink = User.builder().id(UUID.randomUUID()).username("nolink").email("nolink.local").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("nolink")).thenReturn(Optional.of(noLink));
        assertThrows(OperationFailedException.class,
                () -> service.terminateAllSessions("nolink", "admin", "Admin", "127.0.0.1"));
    }

    @Test
    void terminateSessionHandlesGraphFailure() {
        User user = User.builder().id(UUID.randomUUID()).username("u1").adObjectId("ad-1").build();
        when(userRepository.findByUsername("u1")).thenReturn(Optional.of(user));
        
        when(graphClient.revokeAllSessions("ad-1")).thenThrow(new RuntimeException("API Err"));
        assertThrows(OperationFailedException.class, () -> service.terminateAllSessions("u1", "a", "A", "1"));
    }
}