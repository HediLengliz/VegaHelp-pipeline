package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.Company;
import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.CompanyStatus;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.CreateAzureAdUserRequest;
import com.vegaops.vegaopsidentityservice.dto.response.AzureAdUserDto;
import com.vegaops.vegaopsidentityservice.dto.response.OperationResponse;
import com.vegaops.vegaopsidentityservice.event.IdentityEventPublisher;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.integration.userservice.UserServiceClient;
import com.vegaops.vegaopsidentityservice.repository.AuditLogRepository;
import com.vegaops.vegaopsidentityservice.repository.CompanyRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AzureAdUserServiceTest {

    private MicrosoftGraphClient graphClient;
    private UserRepository userRepository;
    private AuditLogRepository auditLogRepository;
    private CompanyRepository companyRepository;
    private IdentityEventPublisher eventPublisher;
    private UserServiceClient userServiceClient;
    private IdentityCacheService identityCacheService;
    private AzureAdUserService service;

    @BeforeEach
    void setUp() {
        graphClient = mock(MicrosoftGraphClient.class);
        userRepository = mock(UserRepository.class);
        auditLogRepository = mock(AuditLogRepository.class);
        companyRepository = mock(CompanyRepository.class);
        eventPublisher = mock(IdentityEventPublisher.class);
        userServiceClient = mock(UserServiceClient.class);
        identityCacheService = mock(IdentityCacheService.class);
        service = new AzureAdUserService(graphClient, userRepository, auditLogRepository, companyRepository,
                eventPublisher, userServiceClient, identityCacheService);

        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void listAzureAdUsersFallsBackToAppUsersWhenGraphEmpty() {
        when(graphClient.listUsers()).thenReturn(List.of());
        User local = User.builder()
                .id(UUID.randomUUID())
                .username("john")
                .email("john@x.com")
                .displayName("John")
                .status(UserStatus.ACTIVE)
                .build();
        when(userRepository.findAll()).thenReturn(List.of(local));

        List<AzureAdUserDto> result = service.listAzureAdUsers();

        assertEquals(1, result.size());
        assertEquals(local.getId().toString(), result.get(0).getAppUserId());
    }

    @Test
    void createUpdateDeleteAzureAdUserCoversPrimaryPaths() {
        UUID companyId = UUID.randomUUID();
        Company company = Company.builder().id(companyId).name("acme").displayName("Acme").adGroupId("g1").status(CompanyStatus.ACTIVE).build();

        CreateAzureAdUserRequest req = new CreateAzureAdUserRequest();
        req.setDisplayName("New User");
        req.setUserPrincipalName("new@contoso.com");
        req.setPassword("Temp#1234");
        req.setCompanyId(companyId);
        req.setAppRole("ADMIN");

        com.microsoft.graph.models.User ad = new com.microsoft.graph.models.User();
        ad.id = "ad-1";
        when(graphClient.createUser(any(), any(), any(), any(), anyBoolean(), any(), any())).thenReturn(ad);
        when(userRepository.findByEmail("new@contoso.com")).thenReturn(Optional.empty());
        when(companyRepository.findById(companyId)).thenReturn(Optional.of(company));
        when(graphClient.addMemberToGroup("g1", "ad-1")).thenReturn(true);

        OperationResponse created = service.createAzureAdUser(req, "admin");
        assertTrue(created.isSuccess());
        verify(userServiceClient).createUser(any(), any(), any(), any(), any(), any());
        verify(identityCacheService).evict();

        User existing = User.builder().id(UUID.randomUUID()).username("new").email("new@contoso.com").status(UserStatus.ACTIVE).adObjectId("ad-1").build();
        when(userRepository.findByAdObjectId("ad-1")).thenReturn(Optional.of(existing));
        when(graphClient.updateUser("ad-1", "Changed", "Ops", "Lead")).thenReturn(true);

        OperationResponse updated = service.updateAzureAdUser("ad-1", Map.of("displayName", "Changed", "department", "Ops", "jobTitle", "Lead"), "admin");
        assertTrue(updated.isSuccess());
        assertEquals("Changed", existing.getDisplayName());

        when(graphClient.deleteUser("ad-1")).thenReturn(true);
        OperationResponse deleted = service.deleteAzureAdUser("ad-1", "admin");
        assertTrue(deleted.isSuccess());
        verify(userRepository).delete(existing);
    }
}
