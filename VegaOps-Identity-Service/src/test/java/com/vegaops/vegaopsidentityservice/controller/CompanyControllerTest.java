package com.vegaops.vegaopsidentityservice.controller;

import com.vegaops.vegaopsidentityservice.dto.request.CreateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.request.UpdateCompanyRequest;
import com.vegaops.vegaopsidentityservice.dto.response.CompanyDto;
import com.vegaops.vegaopsidentityservice.dto.response.UserSummaryDto;
import com.vegaops.vegaopsidentityservice.service.CompanyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CompanyControllerTest {
    private CompanyService companyService;
    private CompanyController controller;

    @BeforeEach
    void setUp() {
        companyService = mock(CompanyService.class);
        controller = new CompanyController(companyService);
    }

    @Test
    void coversCompanyEndpoints() {
        UUID companyId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        CompanyDto company = mock(CompanyDto.class);
        UserSummaryDto user = mock(UserSummaryDto.class);
        CreateCompanyRequest createReq = mock(CreateCompanyRequest.class);
        UpdateCompanyRequest updateReq = mock(UpdateCompanyRequest.class);
        when(createReq.getName()).thenReturn("Acme");

        when(companyService.listCompanies()).thenReturn(List.of(company));
        when(companyService.getCompany(companyId)).thenReturn(company);
        when(companyService.getCompanyUsers(companyId)).thenReturn(List.of(user));
        when(companyService.getUnassignedUsers()).thenReturn(List.of(user));
        when(companyService.assignUserToCompany(companyId, userId)).thenReturn(user);
        when(companyService.createCompany(createReq)).thenReturn(company);
        when(companyService.updateCompany(companyId, updateReq)).thenReturn(company);
        when(companyService.syncFromSuperOps(List.of(Map.of("clientId", "1")))).thenReturn(Map.of("ok", true));
        when(companyService.createAdGroup(companyId)).thenReturn(company);
        when(companyService.linkAdGroup(companyId, "ad-group")).thenReturn(company);
        when(companyService.unlinkAdGroup(companyId)).thenReturn(company);
        when(companyService.testAzureConnection("t", "c", "s")).thenReturn(true);
        when(companyService.fetchAzureAdUsers(companyId)).thenReturn(List.of(Map.of("id", "u1")));
        when(companyService.importAzureAdUsers(companyId, List.of("u1"))).thenReturn(Map.of("imported", 1));

        assertEquals(1, controller.listCompanies().getBody().size());
        assertEquals(company, controller.getCompany(companyId).getBody());
        assertEquals(1, controller.getCompanyUsers(companyId).getBody().size());
        assertEquals(1, controller.getUnassignedUsers().getBody().size());
        assertEquals(user, controller.assignUser(companyId, userId).getBody());
        assertEquals(HttpStatus.NO_CONTENT, controller.removeUser(companyId, userId).getStatusCode());
        assertEquals(HttpStatus.CREATED, controller.createCompany(createReq).getStatusCode());
        assertEquals(company, controller.updateCompany(companyId, updateReq).getBody());
        assertEquals(true, controller.syncFromSuperOps(Map.of("clients", List.of(Map.of("clientId", "1")))).getBody().get("ok"));
        assertEquals(HttpStatus.NO_CONTENT, controller.deleteCompany(companyId).getStatusCode());
        assertEquals(company, controller.createAdGroup(companyId).getBody());
        assertEquals(company, controller.linkAdGroup(companyId, Map.of("adGroupId", "ad-group")).getBody());
        assertEquals(company, controller.unlinkAdGroup(companyId).getBody());
        assertEquals(true, controller.testAzureConnection(Map.of("tenantId", "t", "clientId", "c", "clientSecret", "s")).getBody().get("success"));
        assertEquals(1, controller.fetchAzureAdUsers(companyId).getBody().size());
        assertEquals(1, controller.importAzureAdUsers(companyId, Map.of("azureUserIds", List.of("u1"))).getBody().get("imported"));

        verify(companyService).deleteCompany(companyId);
    }
}
