package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.User;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class MicrosoftGraphClientTest {

    private GraphUserOperations userOps;
    private GraphAuthOperations authOps;
    private GraphGroupOperations groupOps;
    private MicrosoftGraphClient client;

    @BeforeEach
    void setUp() {
        userOps = mock(GraphUserOperations.class);
        authOps = mock(GraphAuthOperations.class);
        groupOps = mock(GraphGroupOperations.class);
        client = new MicrosoftGraphClient(userOps, authOps, groupOps);
    }

    @Test
    void delegatesAllCallsToUnderlyingOperationServices() {
        User user = new User();
        UserStatusResult status = UserStatusResult.builder().found(true).build();
        SessionResponse.SessionInfo session = SessionResponse.SessionInfo.builder().sessionId("s1").build();

        when(userOps.getUser("u1")).thenReturn(user);
        when(userOps.listUsers()).thenReturn(List.of(user));
        when(userOps.getUserStatus("u1")).thenReturn(status);
        when(userOps.isAccountLocked("u1")).thenReturn(true);
        when(userOps.unlockAccount("u1")).thenReturn(true);
        when(userOps.lockAccount("u1")).thenReturn(true);
        when(userOps.createUser(any(), any(), any(), any(), anyBoolean(), any(), any())).thenReturn(user);
        when(userOps.updateUser("u1", "d", "dep", "job")).thenReturn(true);
        when(userOps.deleteUser("u1")).thenReturn(true);

        when(authOps.resetPassword("u1", "p", true)).thenReturn(true);
        when(authOps.resetMfa("u1")).thenReturn(true);
        when(authOps.getActiveSessions("u1")).thenReturn(List.of(session));
        when(authOps.revokeAllSessions("u1")).thenReturn(true);

        when(groupOps.createGroup("g", "d", "m")).thenReturn("gid");
        when(groupOps.deleteGroup("gid")).thenReturn(true);
        when(groupOps.addMemberToGroup("gid", "uid")).thenReturn(true);
        when(groupOps.removeGroupMember("gid", "uid")).thenReturn(true);

        assertEquals(user, client.getUser("u1"));
        assertEquals(1, client.listUsers().size());
        assertEquals(status, client.getUserStatus("u1"));
        assertEquals(true, client.isAccountLocked("u1"));
        assertEquals(true, client.unlockAccount("u1"));
        assertEquals(true, client.lockAccount("u1"));
        assertEquals(user, client.createUser("d", "u@x", "u", "p", true, "dep", "job"));
        assertEquals(true, client.updateUser("u1", "d", "dep", "job"));
        assertEquals(true, client.deleteUser("u1"));
        assertEquals(true, client.resetPassword("u1", "p", true));
        assertEquals(true, client.resetMfa("u1"));
        assertEquals(1, client.getActiveSessions("u1").size());
        assertEquals(true, client.revokeAllSessions("u1"));
        assertEquals("gid", client.createGroup("g", "d", "m"));
        assertEquals(true, client.deleteGroup("gid"));
        assertEquals(true, client.addMemberToGroup("gid", "uid"));
        assertEquals(true, client.removeGroupMember("gid", "uid"));
    }
}
