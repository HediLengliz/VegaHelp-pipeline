package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.User;
import com.microsoft.graph.requests.UserCollectionPage;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GraphUserOperationsTest {

    private GraphClientProvider provider;
    private GraphUserOperations ops;

    @BeforeEach
    void setUp() {
        provider = mock(GraphClientProvider.class);
        ops = new GraphUserOperations(provider);
    }

    @Test
    void returnsSafeDefaultsWhenProviderNotReady() {
        when(provider.isReady()).thenReturn(false);

        assertNull(ops.getUser("u1"));
        assertTrue(ops.listUsers().isEmpty());
        assertNull(ops.getUserStatus("u1"));
        assertFalse(ops.isAccountLocked("u1"));
        assertTrue(ops.unlockAccount("u1"));
        assertTrue(ops.lockAccount("u1"));
        assertNotNull(ops.createUser("Name", "u@x.com", "u", "p", true, "dep", "job"));
        assertTrue(ops.updateUser("u1", "n", "d", "j"));
        assertTrue(ops.deleteUser("u1"));
    }

    @Test
    void coversReadyFlowForCoreOperations() {
        when(provider.isReady()).thenReturn(true);
        com.microsoft.graph.requests.GraphServiceClient<okhttp3.Request> client =
                mock(com.microsoft.graph.requests.GraphServiceClient.class, RETURNS_DEEP_STUBS);
        when(provider.getClient()).thenReturn(client);

        User found = new User();
        found.id = "id-1";
        found.displayName = "John";
        found.userPrincipalName = "john@contoso.com";
        found.mail = "john@contoso.com";
        found.accountEnabled = true;
        found.userType = "Member";

        when(client.users("john").buildRequest().get()).thenReturn(found);
        when(client.users("john").buildRequest().select(anyString()).get()).thenReturn(found);

        User byId = new User();
        byId.accountEnabled = false;
        when(client.users("id-1").buildRequest().select("accountEnabled").get()).thenReturn(byId);

        UserCollectionPage page = mock(UserCollectionPage.class);
        when(page.getCurrentPage()).thenReturn(List.of(found));
        when(client.users().buildRequest().select(anyString()).top(100).get()).thenReturn(page);
        when(client.users().buildRequest().post(any(User.class))).thenReturn(found);

        assertEquals(found, ops.getUser("john"));
        assertEquals(1, ops.listUsers().size());

        UserStatusResult status = ops.getUserStatus("john");
        assertNotNull(status);
        assertTrue(status.isFound());
        assertEquals("id-1", status.getObjectGuid());

        assertTrue(ops.unlockAccount("id-1"));
        assertTrue(ops.lockAccount("id-1"));
        assertTrue(ops.isAccountLocked("id-1"));
        assertNotNull(ops.createUser("John", "john@contoso.com", "john", "Pass#1", true, "IT", "Eng"));
        assertTrue(ops.updateUser("id-1", "John", "IT", "Lead"));
        assertTrue(ops.deleteUser("id-1"));
    }

    @Test
    void handlesLookupFailureAsNotFoundAndCoversDateHelper() {
        when(provider.isReady()).thenReturn(true);
        com.microsoft.graph.requests.GraphServiceClient<okhttp3.Request> client =
                mock(com.microsoft.graph.requests.GraphServiceClient.class, RETURNS_DEEP_STUBS);
        when(provider.getClient()).thenReturn(client);

        when(client.users("missing").buildRequest().select(anyString()).get())
                .thenThrow(new RuntimeException("direct fail"));

        UserCollectionPage filtered = mock(UserCollectionPage.class);
        when(filtered.getCurrentPage()).thenReturn(List.of());
        when(client.users().buildRequest().filter(anyString()).select(anyString()).top(1).get()).thenReturn(filtered);

        UserStatusResult status = ops.getUserStatus("missing");
        assertFalse(status.isFound());

        OffsetDateTime now = OffsetDateTime.now();
        LocalDateTime converted = GraphUserOperations.toLocalDateTime(now);
        assertEquals(now.toLocalDateTime(), converted);
        assertNull(GraphUserOperations.toLocalDateTime(null));
    }
}
