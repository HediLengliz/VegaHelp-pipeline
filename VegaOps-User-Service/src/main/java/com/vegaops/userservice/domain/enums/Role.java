package com.vegaops.userservice.domain.enums;

public enum Role {
    SUPER_ADMIN("SUPER_ADMIN"),
    ADMIN("ADMIN"),
    IT_SUPPORT("IT_SUPPORT");

    private final String keycloakRole;

    Role(String keycloakRole) {
        this.keycloakRole = keycloakRole;
    }

    public String getKeycloakRole() {
        return keycloakRole;
    }

    public static Role fromKeycloakRole(String keycloakRole) {
        if (keycloakRole == null)
            return IT_SUPPORT;
        for (Role role : values()) {
            if (role.keycloakRole.equalsIgnoreCase(keycloakRole) || role.name().equalsIgnoreCase(keycloakRole)) {
                return role;
            }
        }
        return IT_SUPPORT;
    }
}
