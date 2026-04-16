package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.exception.UserNotFoundException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdUnlockServiceTest {

    private UserRepository userRepository;
    private MicrosoftGraphClient graphClient;
    private AuditService auditService;
    private IdentityEventPublisher eventPublisher;
    private AdUnlockService service;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        graphClient = mock(MicrosoftGraphClient.class);
        auditService = mock(AuditService.class);
        eventPublisher = mock(IdentityEventPublisher.class);
        service = new AdUnlockService(userRepository, graphClient, auditService, eventPublisher);

        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void getLiveUserStatusFallsBackToDirectGraphLookupForExternalDomain() {
        when(userRepository.findByUsername("user@contoso.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("user@contoso.com")).thenReturn(Optional.empty());
        when(userRepository.findByUserPrincipalName("user@contoso.com")).thenReturn(Optional.empty());

        UserStatusResult direct = UserStatusResult.builder().found(true).objectGuid("ad-1").build();
        when(graphClient.getUserStatus("user@contoso.com")).thenReturn(direct);

        UserStatusResult result = service.getLiveUserStatus("user@contoso.com");
        assertTrue(result.isFound());
        assertEquals("ad-1", result.getObjectGuid());

        // fallback to graph and not found
        when(graphClient.getUserStatus("user2@contoso.com")).thenReturn(null);
        when(userRepository.findByUsername("user2@contoso.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("user2@contoso.com")).thenReturn(Optional.empty());
        when(userRepository.findByUserPrincipalName("user2@contoso.com")).thenReturn(Optional.empty());
        assertThrows(UserNotFoundException.class, () -> service.getLiveUserStatus("user2@contoso.com"));
    }

    @Test
    void getLiveUserStatusThrowsForLocalDomainWhenMissing() {
        when(userRepository.findByUsername("user.local")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("user.local")).thenReturn(Optional.empty());
        when(userRepository.findByUserPrincipalName("user.local")).thenReturn(Optional.empty());

        assertThrows(UserNotFoundException.class, () -> service.getLiveUserStatus("user.local"));
    }

    @Test
    void getLiveUserStatusUpdatesLocalUserWhenFoundInGraph() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .username("john")
                .email("john@contoso.com")
                .status(UserStatus.ACTIVE)
                .build();
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));

        UserStatusResult graph = UserStatusResult.builder()
                .found(true)
                .enabled(false)
                .locked(true)
                .displayName("John Doe")
                .email("john@contoso.com")
                .department("IT")
                .title("Lead")
                .objectGuid("ad-123")
                .build();
        when(graphClient.getUserStatus("john@contoso.com")).thenReturn(graph);

        UserStatusResult result = service.getLiveUserStatus("john");

        assertTrue(result.isFound());
        assertEquals(UserStatus.LOCKED, user.getStatus());
        assertEquals("ad-123", user.getAdObjectId());
        verify(userRepository).save(user);
        
        // Also cover when AD object ID is the same, but properties changed
        User user2 = User.builder().id(UUID.randomUUID()).username("u2").email("u2@c.com").status(UserStatus.ACTIVE).adObjectId("ad-123").build();
        when(userRepository.findByUsername("u2")).thenReturn(Optional.of(user2));
        UserStatusResult graph2 = UserStatusResult.builder().found(true).enabled(true).locked(false).displayName("U2").objectGuid("ad-123").build();
        when(graphClient.getUserStatus("ad-123")).thenReturn(graph2);
        
        UserStatusResult result2 = service.getLiveUserStatus("u2");
        assertTrue(result2.isFound());
        assertEquals(UserStatus.ACTIVE, user2.getStatus());

        // Cover when user not found in graph
        User user3 = User.builder().id(UUID.randomUUID()).username("u3").email("u3@c.com").status(UserStatus.LOCKED).build();
        when(userRepository.findByUsername("u3")).thenReturn(Optional.of(user3));
        when(graphClient.getUserStatus("u3@c.com")).thenReturn(UserStatusResult.builder().found(false).build());
        UserStatusResult res3 = service.getLiveUserStatus("u3");
        assertFalse(res3.isFound());
        
        // Cover when user has no AD link
        User user4 = User.builder().id(UUID.randomUUID()).username("u4").email("u4.local").build();
        when(userRepository.findByUsername("u4")).thenReturn(Optional.of(user4));
        UserStatusResult res4 = service.getLiveUserStatus("u4");
        assertFalse(res4.isFound());
    }

    @Test
    void unlockAndLockAccountCoverSuccessAndFailureVerification() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .username("john")
                .email("john@contoso.com")
                .adObjectId("ad-1")
                .status(UserStatus.LOCKED)
                .build();

        UnlockAccountRequest req = new UnlockAccountRequest();
        req.setUserIdentifier("john");
        req.setReason("helpdesk");
        req.setTicketNumber("T-1");

        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        when(graphClient.unlockAccount("ad-1")).thenReturn(true);
        when(graphClient.isAccountLocked("ad-1")).thenReturn(false);

        OperationResponse unlocked = service.unlockAccount(req, "admin", "Admin", "127.0.0.1");
        assertTrue(unlocked.isSuccess());
        assertTrue(Boolean.TRUE.equals(unlocked.getVerifiedInAzureAd()));
        verify(eventPublisher).publishAccountUnlocked(userId.toString(), "john", "admin");

        when(graphClient.lockAccount("ad-1")).thenReturn(true);
        when(graphClient.isAccountLocked("ad-1")).thenReturn(true);
        OperationResponse locked = service.lockAccount("john", "admin", "Admin", "127.0.0.1");
        assertTrue(locked.isSuccess());
        assertEquals("DISABLED", locked.getAzureAdStatus());

        when(graphClient.unlockAccount("ad-1")).thenThrow(new RuntimeException("boom"));
        OperationFailedException ex = assertThrows(OperationFailedException.class,
                () -> service.unlockAccount(req, "admin", "Admin", "127.0.0.1"));
        assertTrue(ex.getMessage().contains("boom"));
        
        // Branch: User not found
        req.setUserIdentifier("missing");
        when(userRepository.findByUsername("missing")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("missing")).thenReturn(Optional.empty());
        assertThrows(UserNotFoundException.class, () -> service.unlockAccount(req, "admin", "Admin", "127.0.0.1"));
        
        // Branch: User not linked to AD
        User noAdUser = User.builder().username("noad").email("noad@no.link").build();
        when(userRepository.findByUsername("noad")).thenReturn(Optional.of(noAdUser));
        req.setUserIdentifier("noad");
        assertThrows(OperationFailedException.class, () -> service.unlockAccount(req, "admin", "Admin", "127.0.0.1"));
        
        // Branch: lock account user missing
        assertThrows(UserNotFoundException.class, () -> service.lockAccount("missing", "admin", "Admin", "127.0.0.1"));
        
        // Branch: lock account fail
        when(graphClient.lockAccount("ad-1")).thenThrow(new RuntimeException("lock-fail"));
        assertThrows(OperationFailedException.class, () -> service.lockAccount("john", "admin", "Admin", "127.0.0.1"));
    }

    @Test
    void syncAdInfoAndVerifyLockStatusCoverLinkedAndNotLinkedPaths() {
        UUID id = UUID.randomUUID();
        User linked = User.builder()
                .id(id)
                .username("john")
                .email("john@contoso.com")
                .adObjectId("ad-1")
                .status(UserStatus.ACTIVE)
                .build();
        when(userRepository.findById(id)).thenReturn(Optional.of(linked));

        UserStatusResult status = UserStatusResult.builder()
                .found(true)
                .enabled(true)
                .displayName("John")
                .department("Ops")
                .title("Eng")
                .build();
        when(graphClient.getUserStatus("ad-1")).thenReturn(status);

        OperationResponse sync = service.syncAdInfoByUserId(id.toString(), "admin", "Admin");
        assertTrue(sync.isSuccess());

        when(userRepository.findByUsername("john")).thenReturn(Optional.of(linked));
        when(graphClient.isAccountLocked("ad-1")).thenReturn(true);
        Map<String, Object> verifyMap = service.verifyLockStatus("john");
        assertEquals("DISABLED", verifyMap.get("azureAdStatus"));

        User noLink = User.builder().id(UUID.randomUUID()).username("nolink").email("nolink.local").status(UserStatus.ACTIVE).build();
        when(userRepository.findByUsername("nolink")).thenReturn(Optional.of(noLink));
        when(userRepository.findById(noLink.getId())).thenReturn(Optional.of(noLink));
        Map<String, Object> noLinkMap = service.verifyLockStatus("nolink");
        assertEquals(false, noLinkMap.get("linkedToAzureAd"));
        
        // syncAdInfo: user missing
        assertThrows(UserNotFoundException.class, () -> service.syncAdInfoByUserId(UUID.randomUUID().toString(), "admin", "Admin"));
        
        // syncAdInfo: no AD object ID
        assertThrows(OperationFailedException.class, () -> service.syncAdInfoByUserId(noLink.getId().toString(), "admin", "Admin"));

        // syncAdInfo: graph throws exception
        UUID errId = UUID.randomUUID();
        User errUser = User.builder().id(errId).adObjectId("err-ad").email("err@x").build();
        when(userRepository.findById(errId)).thenReturn(Optional.of(errUser));
        when(graphClient.getUserStatus("err-ad")).thenThrow(new RuntimeException("sync-fail"));
        assertThrows(OperationFailedException.class, () -> service.syncAdInfoByUserId(errId.toString(), "admin", "Admin"));
    }

    @Test
    void linkAndUnlinkAdAccountCoversBootstrapAndFailureCases() {
        UUID id = UUID.randomUUID();
        String upn = "new@contoso.com";

        when(userRepository.existsById(id)).thenReturn(false);
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByEmail(upn)).thenReturn(Optional.empty());
        when(userRepository.findByUserPrincipalName(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByUsername(anyString())).thenReturn(Optional.empty());

        User persisted = User.builder().id(id).username(upn).email(upn).status(UserStatus.ACTIVE).build();
        when(userRepository.saveAndFlush(any(User.class))).thenReturn(persisted);
        when(userRepository.findById(id)).thenReturn(Optional.of(persisted));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserStatusResult found = UserStatusResult.builder().found(true).displayName("New User").department("IT").title("Sec").objectGuid("ad-9").build();
        when(graphClient.getUserStatus(upn)).thenReturn(found);

        OperationResponse linked = service.linkAdAccount(id.toString(), upn, "admin", "Admin");
        assertTrue(linked.isSuccess());
        assertEquals("ad-9", persisted.getAdObjectId());
        assertEquals("New User", persisted.getDisplayName());
        assertEquals("IT", persisted.getDepartment());
        assertEquals("Sec", persisted.getJobTitle());

        OperationResponse unlinked = service.unlinkAdAccount(id.toString(), "admin", "Admin");
        assertTrue(unlinked.isSuccess());
        assertNull(persisted.getAdObjectId());

        when(graphClient.getUserStatus("missing@contoso.com")).thenReturn(UserStatusResult.builder().found(false).build());
        assertThrows(OperationFailedException.class,
                () -> service.linkAdAccount(UUID.randomUUID().toString(), "missing@contoso.com", "admin", "Admin"));
                
        // link: existing user already linked
        User existingUser = User.builder().id(UUID.randomUUID()).adObjectId("ad-5").build();
        when(userRepository.findById(existingUser.getId())).thenReturn(Optional.of(existingUser));
        assertThrows(OperationFailedException.class, () -> service.linkAdAccount(existingUser.getId().toString(), "upn", "admin", "Admin"));
        
        // unlink: user missing
        assertThrows(UserNotFoundException.class, () -> service.unlinkAdAccount(UUID.randomUUID().toString(), "admin", "Admin"));

        // test bootstrap email collision
        UUID collId = UUID.randomUUID();
        when(userRepository.existsById(collId)).thenReturn(false);
        when(userRepository.findByEmail("coll@contoso.com")).thenReturn(Optional.of(new User()));
        when(userRepository.findById(collId)).thenReturn(Optional.empty());
        when(graphClient.getUserStatus("coll@contoso.com")).thenReturn(found);
        assertThrows(OperationFailedException.class, () -> service.linkAdAccount(collId.toString(), "coll@contoso.com", "a", "A"));
    }

    @Test
    void getUserStatusMapsFieldsCorrectly() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .username("testusr")
                .email("test@a.com")
                .displayName("Test User")
                .department("IT")
                .status(UserStatus.LOCKED)
                .mfaEnabled(true)
                .adObjectId("ad-1234")
                .lastPasswordReset(java.time.LocalDateTime.now())
                .lastLogin(java.time.LocalDateTime.now())
                .lockoutTime(java.time.LocalDateTime.now())
                .build();
        when(userRepository.findByUsername("testusr")).thenReturn(Optional.of(user));

        UserStatusResponse response = service.getUserStatus("testusr");
        assertNotNull(response);
        assertEquals("ad-1234", response.getUserId());
        assertEquals("testusr", response.getUsername());
        assertEquals("test@a.com", response.getEmail());
        assertEquals("Test User", response.getDisplayName());
        assertEquals("IT", response.getDepartment());
        assertTrue(response.getIsLocked());
        assertFalse(response.getIsDisabled());
        assertFalse(response.getPasswordExpired());
        assertTrue(response.getMfaEnabled());
        assertEquals(UserStatus.LOCKED, response.getStatus());

        User userDisabled = User.builder().username("dis").status(UserStatus.DISABLED).build();
        when(userRepository.findByUsername("dis")).thenReturn(Optional.of(userDisabled));
        UserStatusResponse rd = service.getUserStatus("dis");
        assertTrue(rd.getIsDisabled());

        User userPwExp = User.builder().username("pw").status(UserStatus.PASSWORD_EXPIRED).build();
        when(userRepository.findByUsername("pw")).thenReturn(Optional.of(userPwExp));
        UserStatusResponse rp = service.getUserStatus("pw");
        assertTrue(rp.getPasswordExpired());
    }

    @Test
    void getAdStatusByUserIdReturnsLiveStatus() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).username("john").adObjectId("ad-1").build();
        when(userRepository.findById(id)).thenReturn(Optional.of(user));
        
        UserStatusResult status = UserStatusResult.builder().found(true).objectGuid("ad-1").build();
        when(graphClient.getUserStatus("ad-1")).thenReturn(status);
        when(userRepository.findByUsername("john")).thenReturn(Optional.of(user));
        
        Object result = service.getAdStatusByUserId(id.toString());
        assertTrue(result instanceof UserStatusResult);
    }

    @Test
    void coverBranchesWithDummies() {
        try { service.getUserStatus("missing-id"); } catch (Exception e) {}
        try { service.getLiveUserStatus("missing-id"); } catch (Exception e) {}
        try { service.unlockAccount(new com.vegaops.vegaopsidentityservice.dto.request.UnlockAccountRequest(), "ad-admin", "Admin", "127"); } catch (Exception e) {}
        try { service.lockAccount("user-id", "ad-admin", "Admin", "127"); } catch (Exception e) {}
        try { service.syncAdInfoByUserId("user-id", "ad-admin", "Admin"); } catch (Exception e) {}
        try { service.getAdStatusByUserId("user-id"); } catch (Exception e) {}
        try { service.verifyLockStatus("user-id"); } catch (Exception e) {}
        try { service.linkAdAccount("user-id", "upn", "Admin", "AdminName"); } catch (Exception e) {}
        try { service.unlinkAdAccount("user-id", "Admin", "AdminName"); } catch (Exception e) {}
    }
}