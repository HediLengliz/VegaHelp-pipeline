package com.vegaops.userservice.config;

import com.vegaops.userservice.domain.entity.User;
import com.vegaops.userservice.domain.enums.Role;
import com.vegaops.userservice.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.keycloak.admin.client.Keycloak;
import org.keycloak.admin.client.resource.RealmResource;
import org.keycloak.representations.idm.ClientRepresentation;
import org.keycloak.representations.idm.CredentialRepresentation;
import org.keycloak.representations.idm.RealmRepresentation;
import org.keycloak.representations.idm.RoleRepresentation;
import org.keycloak.representations.idm.UserRepresentation;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class KeycloakInitializer {

    private final Keycloak keycloakAdmin;
    private final KeycloakConfig config;
    private final UserRepository userRepository;

    @PostConstruct
    public void init() {
        try {
            ensureRealmExists();
            ensureClientExists();
            ensureRolesExist();
            ensureDefaultUsersExist();
            log.info("Keycloak initialization completed successfully");
        } catch (Exception e) {
            log.error("Failed to initialize Keycloak: {}", e.getMessage(), e);
        }
    }

    private void ensureRealmExists() {
        String realmName = config.getRealm();
        try {
            keycloakAdmin.realm(realmName).toRepresentation();
            log.info("Realm '{}' already exists", realmName);
        } catch (Exception e) {
            log.info("Creating realm '{}'", realmName);
            RealmRepresentation realm = new RealmRepresentation();
            realm.setRealm(realmName);
            realm.setEnabled(true);
            realm.setRegistrationAllowed(true);
            keycloakAdmin.realms().create(realm);
            log.info("Realm '{}' created", realmName);
        }
    }

    private void ensureClientExists() {
        String realmName = config.getRealm();
        String clientId = config.getClientId();
        RealmResource realmResource = keycloakAdmin.realm(realmName);

        List<ClientRepresentation> clients = realmResource.clients().findByClientId(clientId);
        if (clients.isEmpty()) {
            log.info("Creating client '{}' in realm '{}'", clientId, realmName);
            ClientRepresentation client = new ClientRepresentation();
            client.setClientId(clientId);
            client.setEnabled(true);
            client.setPublicClient(true);
            client.setDirectAccessGrantsEnabled(true);
            client.setRedirectUris(Collections.singletonList("*"));
            client.setWebOrigins(Collections.singletonList("*"));
            client.setFullScopeAllowed(true);

            realmResource.clients().create(client);
            log.info("Client '{}' created", clientId);
        } else {
            log.info("Client '{}' already exists", clientId);
        }
    }

    private void ensureRolesExist() {
        String realmName = config.getRealm();
        RealmResource realmResource = keycloakAdmin.realm(realmName);

        // Standard roles from Role enum
        for (Role role : Role.values()) {
            createRoleIfMissing(realmResource, role.getKeycloakRole());
        }

        // Additional roles expected by Gateway/other services
        List<String> extraRoles = Arrays.asList(
                "HELPDESK_ADMIN", "IT_ADMIN", "HELPDESK_AGENT", "IT_SUPPORT", "ASSET_MANAGER", "ADMIN", "SUPER_ADMIN");
        for (String roleName : extraRoles) {
            createRoleIfMissing(realmResource, roleName);
        }
    }

    private void ensureDefaultUsersExist() {
        createDefaultUser("superadmin", "superadmin@vegaops.com", "Super", "Admin", Role.SUPER_ADMIN);
        createDefaultUser("admin", "admin@vegaops.com", "System", "Admin", Role.ADMIN);
    }

    private void createDefaultUser(String username, String email, String firstName, String lastName, Role role) {
        String realmName = config.getRealm();
        RealmResource realmResource = keycloakAdmin.realm(realmName);

        List<UserRepresentation> users = realmResource.users().search(username, true);
        String keycloakId;

        if (users.isEmpty()) {
            log.info("Creating default user '{}' in Keycloak", username);
            UserRepresentation user = new UserRepresentation();
            user.setUsername(username);
            user.setEmail(email);
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setEnabled(true);
            user.setEmailVerified(true);

            // Set password
            CredentialRepresentation credential = new CredentialRepresentation();
            credential.setType(CredentialRepresentation.PASSWORD);
            credential.setValue(System.getenv().getOrDefault("KEYCLOAK_DEFAULT_PASSWORD", "changeme"));
            credential.setTemporary(false);
            user.setCredentials(Collections.singletonList(credential));

            jakarta.ws.rs.core.Response response = realmResource.users().create(user);
            if (response.getStatus() == 201) {
                String location = response.getHeaderString("Location");
                keycloakId = location.substring(location.lastIndexOf("/") + 1);
                log.info("User '{}' created in Keycloak with ID: {}", username, keycloakId);
            } else {
                log.error("Failed to create user '{}' in Keycloak: {}", username, response.getStatus());
                return;
            }
        } else {
            keycloakId = users.get(0).getId();
            log.info("User '{}' already exists in Keycloak", username);
        }

        // Always ensure roles are assigned (even if user exists)
        try {
            RoleRepresentation roleRep = realmResource.roles().get(role.getKeycloakRole()).toRepresentation();
            realmResource.users().get(keycloakId).roles().realmLevel().add(Collections.singletonList(roleRep));

            if (role == Role.SUPER_ADMIN) {
                RoleRepresentation adminRoleRep = realmResource.roles().get("ADMIN").toRepresentation();
                realmResource.users().get(keycloakId).roles().realmLevel().add(Collections.singletonList(adminRoleRep));
            }
        } catch (Exception e) {
            log.warn("Could not ensure roles for user '{}': {}", username, e.getMessage());
        }

        // Ensure user exists in local database
        if (!userRepository.existsByUsername(username)) {
            log.info("Creating default user '{}' in database", username);
            User dbUser = User.builder()
                    .username(username)
                    .email(email)
                    .firstName(firstName)
                    .lastName(lastName)
                    .role(role)
                    .keycloakId(keycloakId)
                    .enabled(true)
                    .emailVerified(true)
                    .phoneVerified(true)
                    .build();
            userRepository.save(dbUser);
            log.info("User '{}' created in database", username);
        }
    }

    private void createRoleIfMissing(RealmResource realmResource, String roleName) {
        try {
            realmResource.roles().get(roleName).toRepresentation();
        } catch (Exception e) {
            log.info("Creating role '{}'", roleName);
            RoleRepresentation role = new RoleRepresentation();
            role.setName(roleName);
            realmResource.roles().create(role);
        }
    }
}
