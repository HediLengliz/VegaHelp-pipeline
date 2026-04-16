package com.vegaops.vegaopsidentityservice.service;

import com.vegaops.vegaopsidentityservice.domain.entity.Company;
import com.vegaops.vegaopsidentityservice.domain.entity.User;
import com.vegaops.vegaopsidentityservice.domain.enums.CompanyStatus;
import com.vegaops.vegaopsidentityservice.domain.enums.UserStatus;
import com.vegaops.vegaopsidentityservice.dto.request.CreateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UpdateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.response.CompanyDto;
import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.exception.OperationFailedException;
import com.vegaops.vegaopsidentityservice.integration.msgraph.CompanyGraphClientFactory;
import com.vegaops.vegaopsidentityservice.integration.msgraph.MicrosoftGraphClient;
import com.vegaops.vegaopsidentityservice.repository.CompanyRepository;
import com.vegaops.vegaopsidentityservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class CompanyServiceTest {

    private CompanyRepository companyRepository;
    private UserRepository userRepository;
    private MicrosoftGraphClient graphClient;
    private CompanyGraphClientFactory companyGraphFactory;
    private CompanyService service;

    @BeforeEach
    void setUp() {
        companyRepository = mock(CompanyRepository.class);
        userRepository = mock(UserRepository.class);
        graphClient = mock(MicrosoftGraphClient.class);
        companyGraphFactory = mock(CompanyGraphClientFactory.class);
        service = new CompanyService(companyRepository, userRepository, graphClient, companyGraphFactory);

        when(companyRepository.save(any(Company.class))).thenAnswer(inv -> {
            Company c = inv.getArgument(0);
            if (c.getId() == null) {
                c.setId(UUID.randomUUID());
            }
            return c;
        });
    }

    @Test
    void listAndGetCompanyIncludeUserCounts() {
        UUID c1 = UUID.randomUUID();
        UUID c2 = UUID.randomUUID();
        Company one = Company.builder().id(c1).name("acme").displayName("Acme").status(CompanyStatus.ACTIVE).build();
        Company two = Company.builder().id(c2).name("beta").displayName("Beta").status(CompanyStatus.INACTIVE).build();

        when(companyRepository.findAll()).thenReturn(List.of(one, two));
        when(userRepository.countByCompanyId(c1)).thenReturn(3L);
        when(userRepository.countByCompanyId(c2)).thenReturn(0L);
        when(companyRepository.findById(c1)).thenReturn(Optional.of(one));

        List<CompanyDto> list = service.listCompanies();
        CompanyDto detail = service.getCompany(c1);

        assertEquals(2, list.size());
        assertEquals(3L, list.get(0).getUserCount());
        assertEquals("Acme", detail.getDisplayName());
        assertEquals(3L, detail.getUserCount());
        
        List<UserSummaryDto> unassigned = service.getUnassignedUsers();
        assertNotNull(unassigned);
        
        when(userRepository.findByCompanyId(c1)).thenReturn(List.of(User.builder().id(UUID.randomUUID()).build()));
        List<UserSummaryDto> companyUsers = service.getCompanyUsers(c1);
        assertEquals(1, companyUsers.size());
    }

    @Test
    void createCompanyRejectsDuplicateSlugAndCreatesAdGroupWhenAvailable() {
        CreateCompanyRequest request = new CreateCompanyRequest();
        request.setName("Acme Inc");
        request.setDisplayName("Acme Inc");
        request.setDescription("desc");

        when(companyRepository.existsByName("acme-inc")).thenReturn(true);
        assertThrows(OperationFailedException.class, () -> service.createCompany(request));

        reset(companyRepository, graphClient);
        when(companyRepository.existsByName("acme-inc")).thenReturn(false);
        when(companyRepository.save(any(Company.class))).thenAnswer(inv -> {
            Company c = inv.getArgument(0);
            if (c.getId() == null) {
                c.setId(UUID.randomUUID());
            }
            return c;
        });
        when(graphClient.createGroup(any(), any(), any())).thenReturn("group-1");

        CompanyDto dto = service.createCompany(request);

        assertEquals("acme-inc", dto.getName());
        assertEquals("group-1", dto.getAdGroupId());
        verify(companyRepository, atLeast(2)).save(any(Company.class));
        
        // Covering when Graph throws exception
        when(graphClient.createGroup(anyString(), anyString(), anyString())).thenThrow(new RuntimeException("failed"));
        request.setName("Another");
        when(companyRepository.existsByName("another")).thenReturn(false);
        CompanyDto dto2 = service.createCompany(request);
        assertEquals("another", dto2.getName());
    }

    @Test
    void updateAndDeleteCompanyBranchChecks() {
        UUID id = UUID.randomUUID();
        Company c = Company.builder().id(id).name("acme").displayName("Acme").status(CompanyStatus.ACTIVE).adGroupId("g1").build();
        when(companyRepository.findById(id)).thenReturn(Optional.of(c));

        UpdateCompanyRequest bad = new UpdateCompanyRequest();
        bad.setStatus("wrong");
        assertThrows(OperationFailedException.class, () -> service.updateCompany(id, bad));

        UpdateCompanyRequest ok = new UpdateCompanyRequest();
        ok.setDisplayName(" Acme New ");
        ok.setDomain(" ");
        ok.setDescription("  ");
        ok.setStatus("inactive");
        when(userRepository.countByCompanyId(id)).thenReturn(2L);

        CompanyDto dto = service.updateCompany(id, ok);
        assertEquals("Acme New", dto.getDisplayName());
        assertEquals("INACTIVE", dto.getStatus());

        when(userRepository.countByCompanyId(id)).thenReturn(1L);
        assertThrows(OperationFailedException.class, () -> service.deleteCompany(id));

        when(userRepository.countByCompanyId(id)).thenReturn(0L);
        service.deleteCompany(id);
        verify(graphClient).deleteGroup("g1");
        verify(companyRepository).deleteById(id);
        
        // Exception in deleteGroup
        Company c2 = Company.builder().id(UUID.randomUUID()).adGroupId("g2").status(CompanyStatus.ACTIVE).build();
        when(companyRepository.findById(c2.getId())).thenReturn(Optional.of(c2));
        doThrow(new RuntimeException("fail")).when(graphClient).deleteGroup("g2");
        service.deleteCompany(c2.getId()); // should not throw
        
        // Null adGroup deletion
        Company c3 = Company.builder().id(UUID.randomUUID()).status(CompanyStatus.ACTIVE).build();
        when(companyRepository.findById(c3.getId())).thenReturn(Optional.of(c3));
        service.deleteCompany(c3.getId()); // should not throw
    }

    @Test
    void assignAndRemoveUserFromCompanyValidateMembership() {
        UUID companyId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        Company company = Company.builder().id(companyId).displayName("Acme").status(CompanyStatus.ACTIVE).adGroupId("group-x").build();
        User user = User.builder().id(userId).username("john").email("john@x.com").status(UserStatus.ACTIVE).adObjectId("ad-user-1").build();

        when(companyRepository.findById(companyId)).thenReturn(Optional.of(company));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        UserSummaryDto summary = service.assignUserToCompany(companyId, userId);
        assertEquals(companyId, summary.getCompanyId());
        verify(graphClient).addMemberToGroup("group-x", "ad-user-1");

        User otherMembership = User.builder().id(userId).username("john").email("john@x.com").status(UserStatus.ACTIVE).companyId(UUID.randomUUID()).build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(otherMembership));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.removeUserFromCompany(companyId, userId));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        
        // Remove properly
        when(userRepository.findById(userId)).thenReturn(Optional.of(User.builder().id(userId).companyId(companyId).build()));
        service.removeUserFromCompany(companyId, userId);
        
        // Cover assign exception
        doThrow(new RuntimeException("fail")).when(graphClient).addMemberToGroup("group-x", "ad-user-1");
        service.assignUserToCompany(companyId, userId); // should not throw
    }

    @Test
    void createAndLinkAdGroupCoverHappyAndFailurePaths() {
        UUID id = UUID.randomUUID();
        Company withGroup = Company.builder().id(id).name("acme").displayName("Acme").status(CompanyStatus.ACTIVE).adGroupId("exists").build();
        Company noGroup = Company.builder().id(id).name("acme").displayName("Acme").description("desc").status(CompanyStatus.ACTIVE).build();
        User linked = User.builder().id(UUID.randomUUID()).username("u1").email("u1@x.com").status(UserStatus.ACTIVE).adObjectId("ad1").build();

        when(companyRepository.findById(id)).thenReturn(Optional.of(withGroup));
        assertThrows(OperationFailedException.class, () -> service.createAdGroup(id));

        when(companyRepository.findById(id)).thenReturn(Optional.of(noGroup));
        when(graphClient.createGroup(any(), any(), any())).thenReturn("ad-group-new");
        when(userRepository.findByCompanyId(id)).thenReturn(List.of(linked));
        when(graphClient.addMemberToGroup("ad-group-new", "ad1")).thenReturn(true);
        when(userRepository.countByCompanyId(id)).thenReturn(1L);

        CompanyDto created = service.createAdGroup(id);
        assertEquals("ad-group-new", created.getAdGroupId());
        
        when(graphClient.createGroup(anyString(), anyString(), anyString())).thenReturn(null);
        assertThrows(OperationFailedException.class, () -> service.createAdGroup(id));

        assertThrows(OperationFailedException.class, () -> service.linkAdGroup(id, " "));

        CompanyDto linkedDto = service.linkAdGroup(id, " linked-group ");
        assertEquals("linked-group", linkedDto.getAdGroupId());

        CompanyDto unlinked = service.unlinkAdGroup(id);
        assertNull(unlinked.getAdGroupId());
    }

    @Test
    void fetchAndImportAzureUsersCoversCredentialAndSelectionBranches() {
        UUID companyId = UUID.randomUUID();
        Company company = Company.builder().id(companyId).name("acme").displayName("Acme").status(CompanyStatus.ACTIVE).build();
        when(companyRepository.findById(companyId)).thenReturn(Optional.of(company));

        when(companyGraphFactory.hasAzureCredentials(company)).thenReturn(false);
        assertThrows(OperationFailedException.class, () -> service.fetchAzureAdUsers(companyId));
        assertThrows(OperationFailedException.class, () -> service.importAzureAdUsers(companyId, List.of("1")));

        when(companyGraphFactory.hasAzureCredentials(company)).thenReturn(true);
        com.microsoft.graph.models.User missingMail = new com.microsoft.graph.models.User();
        missingMail.id = "a1";
        missingMail.displayName = "A One";

        com.microsoft.graph.models.User existing = new com.microsoft.graph.models.User();
        existing.id = "a2";
        existing.mail = "existing@contoso.com";
        existing.userPrincipalName = "existing@contoso.com";

        com.microsoft.graph.models.User newUser = new com.microsoft.graph.models.User();
        newUser.id = "a3";
        newUser.mail = "new@contoso.com";
        newUser.userPrincipalName = "new@contoso.com";
        newUser.displayName = "New User";

        when(companyGraphFactory.listUsersForCompany(company)).thenReturn(List.of(missingMail, existing, newUser));
        when(userRepository.findByEmail("existing@contoso.com"))
                .thenReturn(Optional.of(User.builder().id(UUID.randomUUID()).username("existing").email("existing@contoso.com").status(UserStatus.ACTIVE).build()));
        when(userRepository.findByEmail("new@contoso.com")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername("new")).thenReturn(false);

        List<Map<String, Object>> fetched = service.fetchAzureAdUsers(companyId);
        Map<String, Object> imported = service.importAzureAdUsers(companyId, List.of("a2", "a3"));

        assertEquals(3, fetched.size());
        assertEquals("done", imported.get("status"));
        assertEquals(1, imported.get("usersCreated"));
        assertEquals(1, imported.get("usersSkipped"));
        
        // Cover when azureUserIds is set but user doesn't match
        Map<String, Object> importedMissing = service.importAzureAdUsers(companyId, List.of("a99"));
        assertEquals(0, importedMissing.get("usersCreated"));

        // Cover importing all when list is empty
        Map<String, Object> importedAll = service.importAzureAdUsers(companyId, List.of());
        assertEquals(1, importedAll.get("usersCreated"));
        assertEquals(2, importedAll.get("usersSkipped"));

        // Test Azure Connection pass through
        when(companyGraphFactory.testConnection("t","c","s")).thenReturn(true);
        assertTrue(service.testAzureConnection("t","c","s"));
    }

    @Test
    void syncFromSuperOpsCreatesAndUpdatesCompaniesAndUsers() {
        UUID companyId = UUID.randomUUID();
        Company existingCompany = Company.builder().id(companyId).name("client-a").displayName("Old Name").status(CompanyStatus.ACTIVE).build();
        User existingUser = User.builder().id(UUID.randomUUID()).username("jane").email("jane@a.com").status(UserStatus.ACTIVE).build();

        when(companyRepository.findBySuperOpsClientId("100")).thenReturn(Optional.of(existingCompany));
        when(companyRepository.findBySuperOpsClientId("200")).thenReturn(Optional.empty());
        when(companyRepository.findByName("client-b")).thenReturn(Optional.empty());
        when(companyRepository.existsByName("client-b")).thenReturn(true, false); // cover duplicate slug loop

        when(userRepository.findByEmail("jane@a.com")).thenReturn(Optional.of(existingUser));
        when(userRepository.findByEmail("new@b.com")).thenReturn(Optional.empty());
        when(userRepository.findBySuperOpsUserId("u-2")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername(any())).thenReturn(false);

        Map<String, Object> c1 = Map.of(
                "clientId", "100",
                "clientName", "Client A",
                "status", "Active",
                "requesters", List.of(Map.of("userId", "u-1", "firstName", "Jane", "lastName", "Doe", "email", "jane@a.com"))
        );
        Map<String, Object> c2 = Map.of(
                "clientId", "200",
                "clientName", "Client B",
                "status", "Inactive",
                "requesters", List.of(Map.of("userId", "u-2", "firstName", "New", "lastName", "User", "email", "new@b.com"))
        );

        Map<String, Object> result = service.syncFromSuperOps(List.of(c1, c2));

        assertEquals("done", result.get("status"));
        assertEquals(1, result.get("companiesCreated"));
        assertEquals(1, result.get("companiesUpdated"));
        assertEquals(1, result.get("usersCreated"));
        assertEquals(1, result.get("usersUpdated"));
    }

    @Test
    void getCompanyThrowsNotFound() {
        when(companyRepository.findById(any())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.getCompany(UUID.randomUUID()));
    }

    @Test
    void getCompanyUsersThrowsNotFound() {
        when(companyRepository.findById(any())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.getCompanyUsers(UUID.randomUUID()));
    }

    @Test
    void assignUserToCompanyUserNotFound() {
        Company company = Company.builder().id(UUID.randomUUID()).build();
        when(companyRepository.findById(company.getId())).thenReturn(Optional.of(company));
        when(userRepository.findById(any())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.assignUserToCompany(company.getId(), UUID.randomUUID()));
    }

    @Test
    void removeUserFromCompanyUserNotFoundAndMismatch() {
        UUID companyId = UUID.randomUUID();
        when(companyRepository.findById(companyId)).thenReturn(Optional.of(Company.builder().id(companyId).build()));
        
        when(userRepository.findById(any())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.removeUserFromCompany(companyId, UUID.randomUUID()));
    }

    @Test
    void toUserSummaryBranches() {
        UserSummaryDto unlinked = service.toUserSummary(User.builder().id(UUID.randomUUID()).adObjectId("").userPrincipalName("").build(), "co");
        assertFalse(unlinked.isAdLinked());
        assertEquals("UNKNOWN", unlinked.getStatus());
        
        UserSummaryDto linked = service.toUserSummary(User.builder().id(UUID.randomUUID()).userPrincipalName("upn").build(), "co");
        assertTrue(linked.isAdLinked());
        
        UserSummaryDto linkedAd = service.toUserSummary(User.builder().id(UUID.randomUUID()).adObjectId("ad-id").build(), "co");
        assertTrue(linkedAd.isAdLinked());
    }

    @Test
    void syncFromSuperOpsFallbacks() {
        // findBySuperOpsClientId null, findByName found
        Company company = Company.builder().id(UUID.randomUUID()).name("client-c").build();
        when(companyRepository.findBySuperOpsClientId("300")).thenReturn(Optional.empty());
        when(companyRepository.findByName("client-c")).thenReturn(Optional.of(company));
        
        // no requesters email
        Map<String, Object> req1 = Map.of("userId", "u-3");
        Map<String, Object> req2 = Map.of("email", "  ");
        Map<String, Object> req3 = Map.of("email", "exists@x.com", "userId", "u-4", "firstName", "", "lastName", "");
        
        User exUser = User.builder().id(UUID.randomUUID()).email("exists@x.com").companyId(company.getId()).superOpsUserId("foo").build();
        when(userRepository.findByEmail("exists@x.com")).thenReturn(Optional.empty());
        when(userRepository.findBySuperOpsUserId("u-4")).thenReturn(Optional.of(exUser));
        
        Map<String, Object> c3 = Map.of(
            "clientId", "300",
            "clientName", "Client C",
            "requesters", List.of(req1, req2, req3)
        );
        Map<String, Object> res = service.syncFromSuperOps(List.of(c3));
        // companiesUpdated increases but since we mocked findByName it uses the existing company
        assertEquals(1, res.get("companiesUpdated"));
        assertEquals(1, res.get("usersUpdated"));
    }

    @Test
    void syncFromSuperOpsUserExistsByUsernameLoop() {
        Company company = Company.builder().id(UUID.randomUUID()).name("client-d").build();
        when(companyRepository.findBySuperOpsClientId("400")).thenReturn(Optional.of(company));
        
        Map<String, Object> req = Map.of("email", "u@x.com", "userId", "u-5");
        Map<String, Object> c = Map.of(
            "clientId", "400",
            "clientName", "Client D",
            "requesters", List.of(req)
        );
        
        when(userRepository.findByEmail("u@x.com")).thenReturn(Optional.empty());
        when(userRepository.findBySuperOpsUserId("u-5")).thenReturn(Optional.empty());
        when(userRepository.existsByUsername("u.x.com")).thenReturn(true);
        when(userRepository.existsByUsername("u.x.com1")).thenReturn(true);
        // existsByUsername("u.x.com2") defaults to false → loop exits

        service.syncFromSuperOps(List.of(c));
        verify(userRepository, atLeastOnce()).save(argThat(user -> user.getUsername().equals("u.x.com2")));
    }

}
