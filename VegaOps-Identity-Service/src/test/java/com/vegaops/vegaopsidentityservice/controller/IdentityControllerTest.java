package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAzureAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetMfaRequest;
import com.vegaops.vegaopsidentityservice.dto.request.ResetPasswordRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.CompanyDto;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import com.vegaops.vegaopsidentityservice.service.*;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

class IdentityControllerTest {
    private AdUnlockService adUnlockService;
    private PasswordResetService passwordResetService;
    private MfaResetService mfaResetService;
    private SessionService sessionService;
    private AuditService auditService;
    private AzureAdUserService azureAdUserService;
    private CompanyService companyService;
    private UserRepository userRepository;
    private IdentityController controller;

    @BeforeEach
    void setUp() {
        adUnlockService = mock(AdUnlockService.class);
        passwordResetService = mock(PasswordResetService.class);
        mfaResetService = mock(MfaResetService.class);
        sessionService = mock(SessionService.class);
        auditService = mock(AuditService.class);
        azureAdUserService = mock(AzureAdUserService.class);
        companyService = mock(CompanyService.class);
        userRepository = mock(UserRepository.class);
        controller = new IdentityController(adUnlockService, passwordResetService, mfaResetService, sessionService, auditService,
                azureAdUserService, companyService, userRepository);
        ReflectionTestUtils.setField(controller, "msGraphTenantDomain", "veganext.com");
    }

    @Test
    void coversMostEndpointsAndFallbackBranches() {
        Jwt jwt = Jwt.withTokenValue("t").header("alg", "none")
                .claim("preferred_username", "admin@vegaops.local")
                .claim("name", "Admin User")
                .build();
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRemoteAddr()).thenReturn("127.0.0.1");

        OperationResponse op = OperationResponse.builder()
                .success(true).message("ok").operation("X")
                .targetUser("u").timestamp(LocalDateTime.now()).build();
        when(adUnlockService.getUserStatus("u1")).thenReturn(mock(com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse.class));
        when(adUnlockService.getLiveUserStatus("u1")).thenReturn(UserStatusResult.builder().found(true).build());
        when(adUnlockService.verifyLockStatus("u1")).thenReturn(Map.of("locked", false));
        when(auditService.getAuditLogsByUser("u1")).thenReturn(List.of());
        when(adUnlockService.unlockAccount(any(), any(), any(), any())).thenReturn(op);
        when(adUnlockService.lockAccount(any(), any(), any(), any())).thenReturn(op);
        when(passwordResetService.resetPassword(any(), any(), any(), any())).thenReturn(op);
        when(mfaResetService.resetMfa(any(), any(), any(), any())).thenReturn(op);
        when(sessionService.getActiveSessions("u1")).thenReturn(mock(com.vegaops.vegaopsidentityservice.dto.response.SessionResponse.class));
        when(sessionService.terminateAllSessions(any(), any(), any(), any())).thenReturn(op);
        when(sessionService.restoreSession(any(), any(), any(), any())).thenReturn(op);
        when(adUnlockService.linkAdAccount(any(), any(), any(), any())).thenReturn(op);
        when(adUnlockService.unlinkAdAccount(any(), any(), any())).thenReturn(op);
        when(adUnlockService.getAdStatusByUserId("id1")).thenReturn(Map.of("ok", true));
        when(adUnlockService.syncAdInfoByUserId(any(), any(), any())).thenReturn(op);
        when(azureAdUserService.listAzureAdUsers()).thenReturn(List.of());
        when(azureAdUserService.createAzureAdUser(any(), any())).thenReturn(op);
        when(azureAdUserService.updateAzureAdUser(any(), any(), any())).thenReturn(op);
        when(azureAdUserService.deleteAzureAdUser(any(), any())).thenReturn(op);

        UUID userId = UUID.randomUUID();
        User user = mock(User.class);
        UserSummaryDto summary = mock(UserSummaryDto.class);
        CompanyDto company = mock(CompanyDto.class);
        when(company.getDisplayName()).thenReturn("Acme");
        when(user.getCompanyId()).thenReturn(UUID.randomUUID());
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(companyService.getCompany(any())).thenReturn(company);
        when(companyService.toUserSummary(eq(user), any())).thenReturn(summary);
        when(user.getAdObjectId()).thenReturn("ad-1");

        assertEquals(true, ((UserStatusResult) controller.getLiveUserStatus("u1").getBody()).isFound());
        assertEquals(false, ((Map<?, ?>) controller.verifyLockStatus("u1").getBody()).get("locked"));
        assertEquals(op, controller.unlockAccount(mock(UnlockAccountRequest.class), jwt, request).getBody());
        assertEquals(op, controller.lockAccount("u1", jwt, request).getBody());
        assertEquals(op, controller.resetPassword(mock(ResetPasswordRequest.class), jwt, request).getBody());
        assertEquals(op, controller.resetMfa(mock(ResetMfaRequest.class), jwt, request).getBody());
        assertEquals(op, controller.terminateAllSessions("u1", jwt, request).getBody());
        assertEquals(op, controller.restoreSession("u1", jwt, request).getBody());
        assertEquals(op, controller.linkAdAccount("id1", Map.of("adUsername", "ad@x"), jwt).getBody());
        assertEquals(op, controller.unlinkAdAccount("id1", jwt).getBody());
        assertEquals(true, ((Map<?, ?>) controller.getAdStatusByUserId("id1").getBody()).get("ok"));
        assertEquals(op, controller.syncAdInfoByUserId("id1", jwt).getBody());
        assertEquals(0, controller.listAzureAdUsers().getBody().size());
        assertEquals(op, controller.createFullAzureAdUser(mock(CreateAzureAdUserRequest.class), jwt).getBody());
        assertEquals(op, controller.updateAzureAdUser("ad1", Map.of("displayName", "n"), jwt).getBody());
        assertEquals(op, controller.deleteAzureAdUser("ad1", jwt).getBody());
        assertEquals(summary, controller.getUserSummary(userId).getBody());
        assertEquals(summary, controller.updateIdentityUser(userId, Map.of("displayName", "A", "department", "IT", "jobTitle", "Lead")).getBody());
        assertEquals(op, controller.deleteIdentityUser(userId, jwt).getBody());
        assertEquals("veganext.com", controller.getTenantDomain().getBody().get("tenantDomain"));
        assertEquals("Identity Service is running — Azure AD via MS Graph", controller.health().getBody());
    }

    @Test
    void deleteIdentityUserDeletesLocallyWhenNoAdObjectId() {
        UUID userId = UUID.randomUUID();
        Jwt jwt = Jwt.withTokenValue("t").header("alg", "none").claim("email", "x@y.com").build();
        User user = mock(User.class);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(user.getAdObjectId()).thenReturn("");
        when(user.getEmail()).thenReturn("x@y.com");

        assertEquals(true, controller.deleteIdentityUser(userId, jwt).getBody().isSuccess());
        verify(userRepository).delete(user);
    }

    @Test
    void throwsWhenUserMissing() {
        UUID userId = UUID.randomUUID();
        when(userRepository.findById(userId)).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> controller.getUserSummary(userId));
        assertThrows(RuntimeException.class, () -> controller.updateIdentityUser(userId, Map.of()));
        assertThrows(RuntimeException.class, () -> controller.deleteIdentityUser(userId, null));
    }
}
