package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GraphAuthOperationsTest {

    private GraphClientProvider provider;
    private GraphAuthOperations ops;

    @BeforeEach
    void setUp() {
        provider = mock(GraphClientProvider.class);
        ops = new GraphAuthOperations(provider);
    }

    @Test
    void returnsStubOrEmptyWhenProviderNotReady() {
        when(provider.isReady()).thenReturn(false);

        assertTrue(ops.resetPassword("u1", "p", true));
        assertTrue(ops.resetMfa("u1"));
        assertTrue(ops.getActiveSessions("u1").isEmpty());
        assertTrue(ops.revokeAllSessions("u1"));
    }

    @Test
    void coversReadyPathsIncludingFallbackAndErrorHandling() {
        when(provider.isReady()).thenReturn(true);
        com.microsoft.graph.requests.GraphServiceClient<okhttp3.Request> client =
                mock(com.microsoft.graph.requests.GraphServiceClient.class, RETURNS_DEEP_STUBS);
        when(provider.getClient()).thenReturn(client);

        User user = new User();
        when(client.users("u1").buildRequest().select("id,displayName,userPrincipalName").get()).thenReturn(user);

        assertTrue(ops.resetPassword("u1", "p", true));
        assertTrue(ops.revokeAllSessions("u1"));
        assertTrue(ops.getActiveSessions("u1").isEmpty());

        when(client.users("u3").revokeSignInSessions().buildRequest().post())
                .thenThrow(new RuntimeException("revoke failed"));
        assertFalse(ops.revokeAllSessions("u3"));
    }
}
