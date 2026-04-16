package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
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

class PasswordResetServiceTest {

    private UserRepository userRepository;
    private MicrosoftGraphClient graphClient;
    private AuditService auditService;
    private IdentityEventPublisher eventPublisher;
    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        graphClient = mock(MicrosoftGraphClient.class);
        auditService = mock(AuditService.class);
        eventPublisher = mock(IdentityEventPublisher.class);
        service = new PasswordResetService(userRepository, graphClient, auditService, eventPublisher);

        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void resetPasswordGeneratesTemporaryPasswordOnSuccess() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).username("john").email("john@contoso.com").adObjectId("ad-1").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        when(graphClient.resetPassword(eq("ad-1"), any(), eq(true))).thenReturn(true);

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setUserIdentifier("john");
        req.setGenerateTemporaryPassword(true);
        req.setForceChangeOnNextLogin(true);
        req.setReason("helpdesk");
        req.setTicketNumber("T-11");

        OperationResponse response = service.resetPassword(req, "admin", "Admin", "127.0.0.1");

        assertTrue(response.isSuccess());
        assertNotNull(response.getTemporaryPassword());
        assertEquals(14, response.getTemporaryPassword().length());
        verify(eventPublisher).publishPasswordReset(id.toString(), "john", "admin");
    }

    @Test
    void resetPasswordFailsWithoutAzureLinkOrGraphFailure() {
        User noLink = User.builder().id(UUID.randomUUID()).username("nolink").email("nolink.local").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("nolink")).thenReturn(Optional.of(noLink));

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setUserIdentifier("nolink");

        assertThrows(OperationFailedException.class, () -> service.resetPassword(req, "admin", "Admin", "127.0.0.1"));

        User linked = User.builder().id(UUID.randomUUID()).username("john").email("john@contoso.com").adObjectId("ad-1").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(linked));
        req.setUserIdentifier("john");
        when(graphClient.resetPassword(eq("ad-1"), any(), anyBoolean())).thenReturn(false);

        assertThrows(OperationFailedException.class, () -> service.resetPassword(req, "admin", "Admin", "127.0.0.1"));
    }

    @Test
    void resetPasswordHandlesMissingAdObjectId() {
        User user = User.builder().id(UUID.randomUUID()).username("u1").build();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setUserIdentifier(user.getId().toString());

        OperationFailedException ex = assertThrows(OperationFailedException.class, () -> service.resetPassword(req, "a", "A", "1"));
        assertTrue(ex.getMessage().contains("no Azure AD link"));
    }

    @Test
    void resetPasswordHandlesGraphFailure() {
        User user = User.builder().id(UUID.randomUUID()).username("u1").adObjectId("ad-1").build();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        ResetPasswordRequest req = new ResetPasswordRequest();
        req.setUserIdentifier(user.getId().toString());

        when(graphClient.resetPassword(eq("ad-1"), any(), eq(false))).thenReturn(false);
        assertThrows(OperationFailedException.class, () -> service.resetPassword(req, "a", "A", "1"));

        when(graphClient.resetPassword(eq("ad-1"), any(), eq(false))).thenThrow(new RuntimeException("API"));
        assertThrows(OperationFailedException.class, () -> service.resetPassword(req, "a", "A", "1"));
    }
}