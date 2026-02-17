package com.vegaops.vegaopsidentityservice.integration.superops.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserStatusResult {
    private String username;
    private String displayName;
    private String email;
    private boolean found;
    private boolean enabled;
    private boolean locked;
    private boolean passwordExpired;
    private String department;
    private String title;
    private String objectGuid;
    private String lockoutTime;
    private String lastLogon;
    private String passwordLastSet;
    private String error;
    private String activityId;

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

