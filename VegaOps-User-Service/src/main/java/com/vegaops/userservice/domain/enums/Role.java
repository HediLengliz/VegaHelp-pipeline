package com.vegaops.userservice.domain.enums;

public enum Role {
    SUPER_ADMIN("SUPER_ADMIN"),
    ADMIN("ADMIN"),
    MANAGER("MANAGER"),
    IT_SUPPORT("IT_SUPPORT"),
    ASSET_MANAGER("ASSET_MANAGER"),
    HELPDESK_ADMIN("HELPDESK_ADMIN"),
    HELPDESK_AGENT("HELPDESK_AGENT"),
    USER("USER");

    private final String keycloakRole;

    Role(String keycloakRole) {
        this.keycloakRole = keycloakRole;
    }

    public String getKeycloakRole() {
        return keycloakRole;
    }

    public static Role fromKeycloakRole(String keycloakRole) {
        if (keycloakRole == null)
            return USER;
        for (Role role : values()) {
            if (role.keycloakRole.equalsIgnoreCase(keycloakRole) || role.name().equalsIgnoreCase(keycloakRole)) {
                return role;
            }
        }
        return USER;
    }
}
