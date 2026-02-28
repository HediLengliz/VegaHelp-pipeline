package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.User;
import com.vegaops.vegaopsidentityservice.dto.response.SessionResponse;
import com.vegaops.vegaopsidentityservice.dto.response.UserStatusResult;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;


@Service
@RequiredArgsConstructor
public class MicrosoftGraphClient {

    private final GraphUserOperations  userOps;
    private final GraphAuthOperations  authOps;
    private final GraphGroupOperations groupOps;

    // ── User CRUD / status ──────────────────────────────────────────────────────

    public User getUser(String userId) {
        return userOps.getUser(userId);
    }

    public List<User> listUsers() {
        return userOps.listUsers();
    }

    public UserStatusResult getUserStatus(String userIdentifier) {
        return userOps.getUserStatus(userIdentifier);
    }

    public boolean isAccountLocked(String userId) {
        return userOps.isAccountLocked(userId);
    }

    public boolean unlockAccount(String userId) {
        return userOps.unlockAccount(userId);
    }

    public boolean lockAccount(String userId) {
        return userOps.lockAccount(userId);
    }

    public User createUser(String displayName, String upn, String mailNickname,
                           String password, boolean forceChangePassword,
                           String department, String jobTitle) {
        return userOps.createUser(displayName, upn, mailNickname,
                password, forceChangePassword, department, jobTitle);
    }

    public boolean updateUser(String userId, String displayName, String department, String jobTitle) {
        return userOps.updateUser(userId, displayName, department, jobTitle);
    }

    public boolean deleteUser(String userId) {
        return userOps.deleteUser(userId);
    }

    // ── Auth: password, MFA, sessions ──────────────────────────────────────────

    public boolean resetPassword(String userId, String newPassword, boolean forceChangeOnNextLogin) {
        return authOps.resetPassword(userId, newPassword, forceChangeOnNextLogin);
    }

    public boolean resetMfa(String userId) {
        return authOps.resetMfa(userId);
    }

    public List<SessionResponse.SessionInfo> getActiveSessions(String userId) {
        return authOps.getActiveSessions(userId);
    }

    public boolean revokeAllSessions(String userId) {
        return authOps.revokeAllSessions(userId);
    }

    // ── Groups ──────────────────────────────────────────────────────────────────

    public String createGroup(String displayName, String description, String mailNickname) {
        return groupOps.createGroup(displayName, description, mailNickname);
    }

    public boolean deleteGroup(String groupId) {
        return groupOps.deleteGroup(groupId);
    }

    public boolean addMemberToGroup(String groupId, String userId) {
        return groupOps.addMemberToGroup(groupId, userId);
    }

    public boolean removeGroupMember(String groupId, String userId) {
        return groupOps.removeGroupMember(groupId, userId);
    }
}
