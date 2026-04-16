package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class MfaResetServiceTest {

    private UserRepository userRepository;
    private MicrosoftGraphClient graphClient;
    private AuditService auditService;
    private IdentityEventPublisher eventPublisher;
    private MfaResetService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        graphClient = mock(MicrosoftGraphClient.class);
        auditService = mock(AuditService.class);
        eventPublisher = mock(IdentityEventPublisher.class);
        service = new MfaResetService(userRepository, graphClient, auditService, eventPublisher);

        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void resetMfaSucceedsAndPublishesEvent() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).username("john").email("john@contoso.com").adObjectId("ad-1").mfaEnabled(true).status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        when(graphClient.resetMfa("ad-1")).thenReturn(true);

        ResetMfaRequest req = new ResetMfaRequest();
        req.setUserIdentifier("john");
        req.setReason("incident");
        req.setTicketNumber("INC-2");

        OperationResponse response = service.resetMfa(req, "admin", "Admin", "127.0.0.1");

        assertTrue(response.isSuccess());
        assertFalse(user.getMfaEnabled());
        verify(eventPublisher).publishMfaReset(id.toString(), "john", "admin");
    }

    @Test
    void resetMfaFailsWithoutLinkOrOnGraphFailure() {
        User noLink = User.builder().id(UUID.randomUUID()).username("nolink").email("nolink.local").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("nolink")).thenReturn(Optional.of(noLink));

        ResetMfaRequest req = new ResetMfaRequest();
        req.setUserIdentifier("nolink");

        assertThrows(OperationFailedException.class, () -> service.resetMfa(req, "admin", "Admin", "127.0.0.1"));

        User linked = User.builder().id(UUID.randomUUID()).username("john").email("john@contoso.com").adObjectId("ad-1").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(linked));
        req.setUserIdentifier("john");
        when(graphClient.resetMfa("ad-1")).thenReturn(false);

        assertThrows(OperationFailedException.class, () -> service.resetMfa(req, "admin", "Admin", "127.0.0.1"));
    }

    @Test
    void resetMfaHandlesUserMissingAdGuid() {
        User user = User.builder().id(UUID.randomUUID()).username("u1").email("u@x.com").userPrincipalName("u@x.com").mfaEnabled(true).build();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        ResetMfaRequest req = new ResetMfaRequest();
        req.setUserIdentifier(user.getId().toString());

        when(graphClient.resetMfa("u@x.com")).thenThrow(new RuntimeException("Azure AD object ID missing"));
        
        OperationFailedException ex = assertThrows(OperationFailedException.class, () -> service.resetMfa(req, "admin", "Admin", "1.2.3.4"));
        assertTrue(ex.getMessage().contains("Azure AD object ID missing"));

        User user2 = User.builder().id(UUID.randomUUID()).username("u2").email("u@x.local").build();
        when(userRepository.findById(user2.getId())).thenReturn(Optional.of(user2));
        ResetMfaRequest req2 = new ResetMfaRequest();
        req2.setUserIdentifier(user2.getId().toString());
        assertThrows(OperationFailedException.class, () -> service.resetMfa(req2, "admin", "Admin", "1.2.3.4"));
    }

    @Test
    void resolveAdIdentifierVariants() {
        User u1 = User.builder().id(UUID.randomUUID()).username("john").email("u1@comp.com").build();
        when(userRepository.findById(u1.getId())).thenReturn(Optional.of(u1));
        when(graphClient.resetMfa("u1@comp.com")).thenReturn(true);
        ResetMfaRequest req1 = new ResetMfaRequest();
        req1.setUserIdentifier(u1.getId().toString());
        assertTrue(service.resetMfa(req1, "admin", "Admin", "1").isSuccess());

        User u2 = User.builder().id(UUID.randomUUID()).username("jane").userPrincipalName("u2@comp.com").build();
        when(userRepository.findById(u2.getId())).thenReturn(Optional.of(u2));
        when(graphClient.resetMfa("u2@comp.com")).thenReturn(true);
        ResetMfaRequest req2 = new ResetMfaRequest();
        req2.setUserIdentifier(u2.getId().toString());
        assertTrue(service.resetMfa(req2, "admin", "Admin", "1").isSuccess());
    }
}