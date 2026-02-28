package com.vegaops.vegaopsidentityservice.integration.msgraph;

import com.microsoft.graph.models.Group;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.UUID;

/**
 * Single-responsibility service: Azure AD Security Group lifecycle and membership.
 * One VegaOps company = one Azure AD Security Group.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GraphGroupOperations {

    private final GraphClientProvider provider;

    // ── Group lifecycle ─────────────────────────────────────────────────────────

    /**
     * Creates an Azure AD security group.
     *
     * @return the Azure AD object ID of the created group, or a stub UUID when Graph
     *         is disabled, or {@code null} on error.
     */
    public String createGroup(String displayName, String description, String mailNickname) {
        if (!provider.isReady()) {
            String stubId = UUID.randomUUID().toString();
            log.warn("Graph not ready — simulating group creation for '{}' (stubId={})",
                    displayName, stubId);
            return stubId;
        }
        try {
            log.info("Creating Azure AD security group: {}", displayName);
            Group newGroup = buildSecurityGroup(displayName, description, mailNickname);
            Group created = provider.getClient().groups().buildRequest().post(newGroup);
            log.info("Azure AD group created: id={}, displayName={}", created.id, created.displayName);
            return created.id;
        } catch (Exception e) {
            log.error("Failed to create Azure AD group '{}': {}", displayName, e.getMessage(), e);
            return null;
        }
    }

    /**
     * Deletes an Azure AD security group by its object ID.
     */
    public boolean deleteGroup(String groupId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating group deletion: groupId={}", groupId);
            return true;
        }
        try {
            log.info("Deleting Azure AD group: {}", groupId);
            provider.getClient().groups(groupId).buildRequest().delete();
            log.info("Azure AD group deleted: {}", groupId);
            return true;
        } catch (Exception e) {
            log.error("Failed to delete Azure AD group {}: {}", groupId, e.getMessage(), e);
            return false;
        }
    }

    // ── Group membership ────────────────────────────────────────────────────────

    /**
     * Adds a user (by Azure AD object ID) to a group.
     * Uses a direct HTTP POST to bypass the MS Graph SDK v5 $ref serialisation bug
     * (the SDK sends {@code "id": null} instead of {@code "@odata.id": "..."}).
     */
    public boolean addMemberToGroup(String groupId, String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating addMemberToGroup: groupId={}, userId={}",
                    groupId, userId);
            return true;
        }
        try {
            String token = provider.getAccessToken();
            if (token == null) {
                log.error("Cannot add group member: failed to acquire access token");
                return false;
            }
            log.info("Adding user {} to Azure AD group {} (direct HTTP)", userId, groupId);
            String body = "{\"@odata.id\":\"https://graph.microsoft.com/v1.0/directoryObjects/" + userId + "\"}";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://graph.microsoft.com/v1.0/groups/" + groupId + "/members/$ref"))
                    .header("Authorization", "Bearer " + token)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient()
                    .send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 204 || response.statusCode() == 200) {
                log.info("User {} added to Azure AD group {}", userId, groupId);
                return true;
            }
            log.error("Failed to add user {} to group {}: HTTP {} — {}",
                    userId, groupId, response.statusCode(), response.body());
            return false;
        } catch (Exception e) {
            log.error("Failed to add user {} to group {}: {}", userId, groupId, e.getMessage(), e);
            return false;
        }
    }

    /**
     * Removes a user (by Azure AD object ID) from a group.
     */
    public boolean removeGroupMember(String groupId, String userId) {
        if (!provider.isReady()) {
            log.warn("Graph not ready — simulating removeGroupMember: groupId={}, userId={}",
                    groupId, userId);
            return true;
        }
        try {
            log.info("Removing user {} from Azure AD group {}", userId, groupId);
            provider.getClient().groups(groupId).members(userId).reference()
                    .buildRequest().delete();
            log.info("User {} removed from Azure AD group {}", userId, groupId);
            return true;
        } catch (Exception e) {
            log.error("Failed to remove user {} from group {}: {}",
                    userId, groupId, e.getMessage(), e);
            return false;
        }
    }

    // ── Private helpers ─────────────────────────────────────────────────────────

    private Group buildSecurityGroup(String displayName, String description, String mailNickname) {
        Group g = new Group();
        g.displayName = displayName;
        g.description = description;
        g.mailNickname = mailNickname != null
                ? mailNickname
                : displayName.toLowerCase().replaceAll("[^a-z0-9]", "-");
        g.mailEnabled = false;
        g.securityEnabled = true;
        return g;
    }
}
