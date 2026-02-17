package com.vegaops.vegaopsidentityservice.integration.ldap;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * User status from Active Directory
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserStatusResult {
    private boolean found;
    private String username;
    private String displayName;
    private String email;
    private String department;
    private String title;
    private String distinguishedName;
    private String userAccountControl;
    private String lockoutTime;
    private String passwordLastSet;
    private String lastLogon;
    private String errorMessage;
    private String error;
    private boolean enabled;
    private boolean locked;
    private boolean passwordExpired;
    private String objectGuid;
    private String activityId;

    public static UserStatusResult notFound(String username) {
        return UserStatusResult.builder()
                .found(false)
                .username(username)
                .errorMessage("User not found in Active Directory")
                .error("User not found in Active Directory")
                .build();
    }

    public static UserStatusResult error(String username, String error) {
        return UserStatusResult.builder()
                .found(false)
                .username(username)
                .errorMessage(error)
                .error(error)
                .build();
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isLocked() {
        return locked;
    }

    public boolean isFound() {
        return found;
    }
}

