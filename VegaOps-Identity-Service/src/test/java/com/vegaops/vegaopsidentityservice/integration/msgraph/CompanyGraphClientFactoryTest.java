package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.User;
import com.microsoft.graph.requests.UserCollectionPage;
import com.vegaops.vegaopsidentityservice.domain.entity.Company;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CompanyGraphClientFactoryTest {

    @Test
    void validatesCredentialPresenceAndHandlesMissingCredentialsGracefully() {
        CompanyGraphClientFactory factory = new CompanyGraphClientFactory();
        Company company = Company.builder().id(UUID.randomUUID()).displayName("Acme").name("acme").build();

        assertFalse(factory.hasAzureCredentials(company));
        assertNull(factory.createClientForCompany(company));
        assertTrue(factory.listUsersForCompany(company).isEmpty());
        assertFalse(factory.testConnection(null, "client", "secret"));
        assertFalse(factory.testConnection("tenant", "", "secret"));
        assertFalse(factory.testConnection("tenant", "client", " "));

        company.setAzureTenantId("tenant");
        company.setAzureClientId("client");
        company.setAzureClientSecret("secret");
        assertTrue(factory.hasAzureCredentials(company));
        
        // This will attempt to test connection and fail gracefully reaching catch block
        assertFalse(factory.testConnection("tenant", "client", "secret"));
    }

    @Test
    void listUsersForCompanyReturnsDataAndHandlesFailures() {
        CompanyGraphClientFactory factory = spy(new CompanyGraphClientFactory());
        Company company = Company.builder()
                .id(UUID.randomUUID())
                .name("acme")
                .displayName("Acme")
                .azureTenantId("tenant")
                .azureClientId("client")
                .azureClientSecret("secret")
                .build();

        com.microsoft.graph.requests.GraphServiceClient<okhttp3.Request> client =
                mock(com.microsoft.graph.requests.GraphServiceClient.class, RETURNS_DEEP_STUBS);
        doReturn(client).when(factory).createClientForCompany(company);

        UserCollectionPage page = mock(UserCollectionPage.class);
        User user = new User();
        user.id = "u1";
        when(page.getCurrentPage()).thenReturn(List.of(user));
        when(client.users().buildRequest().select(anyString()).top(999).get()).thenReturn(page);

        List<User> users = factory.listUsersForCompany(company);
        assertEquals(1, users.size());

        doReturn(null).when(factory).createClientForCompany(company);
        assertTrue(factory.listUsersForCompany(company).isEmpty());

        doThrow(new RuntimeException("failed")).when(factory).createClientForCompany(company);
        assertTrue(factory.listUsersForCompany(company).isEmpty());
    }
}