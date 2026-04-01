package com.vegaops.userservice.service;

import com.vegaops.userservice.config.KeycloakConfig;
import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.dto.request.RegisterRequest;
import com.vegaops.userservice.dto.response.AuthResponse;
import com.vegaops.userservice.exception.BadRequestException;
import com.vegaops.userservice.exception.ResourceNotFoundException;
import jakarta.ws.rs.core.Response;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.admin.client.resource.UserResource;
import org.keycloak.admin.client.resource.UsersResource;
import org.keycloak.representations.AccessTokenResponse;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

// Keycloak Service for user management and authentication
@Service
@RequiredArgsConstructor
@Slf4j
public class KeycloakService {

    private final Keycloak keycloakAdmin;
    private final KeycloakConfig keycloakConfig;
    private final RestTemplate restTemplate = new RestTemplate();

    // Create user in Keycloak
    public String createUser(RegisterRequest request) {
        log.info("Creating user in Keycloak: {}", request.getUsername());

        UserRepresentation user = new UserRepresentation();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEnabled(true);
        user.setEmailVerified(false);

        // Set password
        CredentialRepresentation credential = new CredentialRepresentation();
        credential.setType(CredentialRepresentation.PASSWORD);
        credential.setValue(request.getPassword());
        credential.setTemporary(false);
        user.setCredentials(Collections.singletonList(credential));

        UsersResource usersResource = getUsersResource();
        Response response = usersResource.create(user);

        if (response.getStatus() == 201) {
            String userId = extractUserId(response);
            log.info("User created in Keycloak with ID: {}", userId);

            // Assign role
            assignRole(userId, request.getRole());

            return userId;
        } else if (response.getStatus() == 409) {
            log.info("User already exists in Keycloak, fetching existing user ID");
            return getUserByUsername(request.getUsername())
                    .map(UserRepresentation::getId)
                    .orElseGet(() -> getUserByEmail(request.getEmail())
                            .map(UserRepresentation::getId)
                            .orElseThrow(() -> new RuntimeException(
                                    "User already exists in Keycloak but could not be retrieved")));
        } else {
            throw new RuntimeException("Failed to create user in Keycloak: " + response.getStatusInfo());
        }
    }

    // User login to get access token
    public AuthResponse login(String username, String password, boolean rememberMe) {
        log.info("Authenticating user: {} (rememberMe: {})", username, rememberMe);

        String tokenUrl = keycloakConfig.getServerUrl() + "/realms/" +
                keycloakConfig.getRealm() + "/protocol/openid-connect/token";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "password");
        body.add("client_id", keycloakConfig.getClientId());
        if (keycloakConfig.getClientSecret() != null && !keycloakConfig.getClientSecret().isEmpty()) {
            body.add("client_secret", keycloakConfig.getClientSecret());
        }
        body.add("username", username);
        body.add("password", password);

        // Request offline token for 30-day remember me
        if (rememberMe) {
            body.add("scope", "offline_access");
        }

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<AccessTokenResponse> response = restTemplate.postForEntity(
                    tokenUrl, request, AccessTokenResponse.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                AccessTokenResponse tokenResponse = response.getBody();

                return AuthResponse.builder()
                        .accessToken(tokenResponse.getToken())
                        .refreshToken(tokenResponse.getRefreshToken())
                        .tokenType("Bearer")
                        .expiresIn(tokenResponse.getExpiresIn())
                        .refreshExpiresIn(tokenResponse.getRefreshExpiresIn())
                        .build();
            }
            throw new org.springframework.security.authentication.BadCredentialsException("Failed to authenticate");
        } catch (Exception e) {
            log.error("Authentication failed for user {}: {}", username, e.getMessage());
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid credentials");
        }

    }

    // Refresh access token using refresh token
    public AuthResponse refreshToken(String refreshToken) {
        log.info("Refreshing token");

        String tokenUrl = keycloakConfig.getServerUrl() + "/realms/" +
                keycloakConfig.getRealm() + "/protocol/openid-connect/token";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("grant_type", "refresh_token");
        body.add("client_id", keycloakConfig.getClientId());
        if (keycloakConfig.getClientSecret() != null && !keycloakConfig.getClientSecret().isEmpty()) {
            body.add("client_secret", keycloakConfig.getClientSecret());
        }
        body.add("refresh_token", refreshToken);

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<AccessTokenResponse> response = restTemplate.postForEntity(
                    tokenUrl, request, AccessTokenResponse.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                AccessTokenResponse tokenResponse = response.getBody();

                return AuthResponse.builder()
                        .accessToken(tokenResponse.getToken())
                        .refreshToken(tokenResponse.getRefreshToken())
                        .tokenType("Bearer")
                        .expiresIn(tokenResponse.getExpiresIn())
                        .refreshExpiresIn(tokenResponse.getRefreshExpiresIn())
                        .build();
            }
            throw new org.springframework.security.authentication.BadCredentialsException("Failed to refresh token");
        } catch (Exception e) {
            log.error("Token refresh failed: {}", e.getMessage());
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid refresh token");
        }
    }

    // Logout user by invalidating refresh token
    public void logout(String refreshToken) {
        log.info("Logging out user");

        String logoutUrl = keycloakConfig.getServerUrl() + "/realms/" +
                keycloakConfig.getRealm() + "/protocol/openid-connect/logout";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("client_id", keycloakConfig.getClientId());
        if (keycloakConfig.getClientSecret() != null && !keycloakConfig.getClientSecret().isEmpty()) {
            body.add("client_secret", keycloakConfig.getClientSecret());
        }
        body.add("refresh_token", refreshToken);

        HttpEntity<MultiValueMap<String, String>> request = new HttpEntity<>(body, headers);

        try {
            restTemplate.postForEntity(logoutUrl, request, Void.class);
            log.info("User logged out successfully");
        } catch (Exception e) {
            log.warn("Logout request failed: {}", e.getMessage());
        }
    }

    // Assign role to user in Keycloak
    public void assignRole(String userId, Role role) {
        if (role == null) role = Role.IT_SUPPORT;
        log.info("Assigning role {} to user {}", role.getKeycloakRole(), userId);

        try {
            RealmResource realmResource = getRealmResource();
            UserResource userResource = realmResource.users().get(userId);

            RoleRepresentation roleRep = realmResource.roles()
                    .get(role.getKeycloakRole())
                    .toRepresentation();

            userResource.roles().realmLevel().add(Collections.singletonList(roleRep));
            log.info("Role assigned successfully");
        } catch (Exception e) {
            log.error("Failed to assign role: {}", e.getMessage());
        }
    }

    // Get user by ID
    public Optional<UserRepresentation> getUserById(String userId) {
        try {
            return Optional.of(getUsersResource().get(userId).toRepresentation());
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    // Get user by username
    public Optional<UserRepresentation> getUserByUsername(String username) {
        List<UserRepresentation> users = getUsersResource().search(username, true);
        return users.isEmpty() ? Optional.empty() : Optional.of(users.get(0));
    }

    // Delete user from Keycloak
    public void deleteUser(String userId) {
        log.info("Deleting user from Keycloak: {}", userId);
        getUsersResource().delete(userId);
    }

    // Update user information in Keycloak
    public void updateUser(String userId, String firstName, String lastName, String email) {
        log.info("Updating user in Keycloak: {}", userId);

        UserResource userResource = getUsersResource().get(userId);
        UserRepresentation user = userResource.toRepresentation();

        if (firstName != null)
            user.setFirstName(firstName);
        if (lastName != null)
            user.setLastName(lastName);
        if (email != null)
            user.setEmail(email);

        userResource.update(user);
    }

    private RealmResource getRealmResource() {
        return keycloakAdmin.realm(keycloakConfig.getRealm());
    }

    private UsersResource getUsersResource() {
        return getRealmResource().users();
    }

    private String extractUserId(Response response) {
        String location = response.getHeaderString("Location");
        if (location != null) {
            String[] parts = location.split("/");
            return parts[parts.length - 1];
        }
        return null;
    }

    public void resetUserPassword(String keycloakUserId, String newPassword, boolean temporary) {
        log.info("Resetting password in Keycloak for user: {}", keycloakUserId);

        try {
            CredentialRepresentation credential = new CredentialRepresentation();
            credential.setType(CredentialRepresentation.PASSWORD);
            credential.setValue(newPassword);
            credential.setTemporary(temporary);

            getUsersResource().get(keycloakUserId).resetPassword(credential);
            log.info("Password reset successfully in Keycloak for user: {}", keycloakUserId);
        } catch (Exception e) {
            log.error("Failed to reset password in Keycloak for user {}: {}", keycloakUserId, e.getMessage());
            throw new RuntimeException("Failed to reset password in Keycloak", e);
        }
    }

    public void changeUserPassword(String keycloakUserId, String currentPassword, String newPassword) {
        log.info("Changing password in Keycloak for user: {}", keycloakUserId);

        // First verify current password by attempting login
        UserRepresentation user = getUserById(keycloakUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found in Keycloak"));

        try {
            // Verify current password
            login(user.getUsername(), currentPassword, false);
        } catch (Exception e) {
            throw new BadRequestException("Current password is incorrect");
        }

        // Reset to new password
        resetUserPassword(keycloakUserId, newPassword, false);
    }

    public void verifyUserEmail(String keycloakUserId) {
        log.info("Verifying email in Keycloak for user: {}", keycloakUserId);

        try {
            UserResource userResource = getUsersResource().get(keycloakUserId);
            UserRepresentation user = userResource.toRepresentation();
            user.setEmailVerified(true);
            userResource.update(user);
            log.info("Email verified in Keycloak for user: {}", keycloakUserId);
        } catch (Exception e) {
            log.error("Failed to verify email in Keycloak for user {}: {}", keycloakUserId, e.getMessage());
            // Don't throw - local verification succeeded, Keycloak sync is secondary
        }
    }

    public void sendKeycloakVerificationEmail(String keycloakUserId) {
        log.info("Sending verification email via Keycloak for user: {}", keycloakUserId);

        try {
            getUsersResource().get(keycloakUserId).sendVerifyEmail();
            log.info("Verification email sent via Keycloak for user: {}", keycloakUserId);
        } catch (Exception e) {
            log.error("Failed to send verification email via Keycloak for user {}: {}", keycloakUserId, e.getMessage());
            throw new RuntimeException("Failed to send verification email", e);
        }
    }

    public void sendKeycloakPasswordResetEmail(String keycloakUserId) {
        log.info("Sending password reset email via Keycloak for user: {}", keycloakUserId);

        try {
            getUsersResource().get(keycloakUserId)
                    .executeActionsEmail(List.of("UPDATE_PASSWORD"));
            log.info("Password reset email sent via Keycloak for user: {}", keycloakUserId);
        } catch (Exception e) {
            log.error("Failed to send password reset email via Keycloak for user {}: {}", keycloakUserId,
                    e.getMessage());
            throw new RuntimeException("Failed to send password reset email", e);
        }
    }

    public void removeRole(String userId, Role role) {
        log.info("Removing role {} from user {}", role.getKeycloakRole(), userId);

        try {
            RealmResource realmResource = getRealmResource();
            UserResource userResource = realmResource.users().get(userId);

            RoleRepresentation roleRep = realmResource.roles()
                    .get(role.getKeycloakRole())
                    .toRepresentation();

            userResource.roles().realmLevel().remove(Collections.singletonList(roleRep));
            log.info("Role removed successfully");
        } catch (Exception e) {
            log.error("Failed to remove role: {}", e.getMessage());
        }
    }

    public List<RoleRepresentation> getUserRoles(String userId) {
        try {
            return getRealmResource().users().get(userId).roles().realmLevel().listEffective();
        } catch (Exception e) {
            log.error("Failed to get user roles: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    public Optional<UserRepresentation> getUserByEmail(String email) {
        List<UserRepresentation> users = getUsersResource().searchByEmail(email, true);
        return users.isEmpty() ? Optional.empty() : Optional.of(users.get(0));
    }

    public boolean userExistsByUsername(String username) {
        return getUserByUsername(username).isPresent();
    }

    public boolean userExistsByEmail(String email) {
        return getUserByEmail(email).isPresent();
    }

    public void setUserEnabled(String userId, boolean enabled) {
        log.info("{} user in Keycloak: {}", enabled ? "Enabling" : "Disabling", userId);

        UserResource userResource = getUsersResource().get(userId);
        UserRepresentation user = userResource.toRepresentation();
        user.setEnabled(enabled);
        userResource.update(user);
    }

}
