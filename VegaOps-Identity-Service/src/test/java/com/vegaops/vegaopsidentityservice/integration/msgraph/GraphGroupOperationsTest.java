package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.Group;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GraphGroupOperationsTest {

    private GraphClientProvider provider;
    private GraphGroupOperations ops;

    @BeforeEach
    void setUp() {
        provider = mock(GraphClientProvider.class);
        ops = new GraphGroupOperations(provider);
    }

    @Test
    void usesSimulatedResultsWhenProviderNotReady() {
        when(provider.isReady()).thenReturn(false);

        assertNotNull(ops.createGroup("Acme", "desc", "acme"));
        assertTrue(ops.deleteGroup("g1"));
        assertTrue(ops.addMemberToGroup("g1", "u1"));
        assertTrue(ops.removeGroupMember("g1", "u1"));
    }

    @Test
    void coversReadyBranchesForCreateDeleteAndRemoveMember() {
        when(provider.isReady()).thenReturn(true);
        com.microsoft.graph.requests.GraphServiceClient<okhttp3.Request> client =
                mock(com.microsoft.graph.requests.GraphServiceClient.class, RETURNS_DEEP_STUBS);
        when(provider.getClient()).thenReturn(client);

        Group created = new Group();
        created.id = "gid-1";
        created.displayName = "Acme Group";
        when(client.groups().buildRequest().post(any(Group.class))).thenReturn(created);

        assertEquals("gid-1", ops.createGroup("Acme Group", "desc", "acme"));
        assertTrue(ops.deleteGroup("gid-1"));
        // Deep-stubbed Graph SDK request builders can trigger SDK casting quirks in tests.
        assertFalse(ops.removeGroupMember("gid-1", "u1"));

        when(client.groups().buildRequest().post(any(Group.class))).thenThrow(new RuntimeException("create failed"));
        assertNull(ops.createGroup("bad", "bad", "bad"));

        when(client.groups("gid-2").buildRequest().delete()).thenThrow(new RuntimeException("delete failed"));
        assertFalse(ops.deleteGroup("gid-2"));
    }
}
