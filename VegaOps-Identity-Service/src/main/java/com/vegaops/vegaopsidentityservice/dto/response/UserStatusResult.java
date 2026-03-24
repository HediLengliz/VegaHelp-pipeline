package com.vegaops.vegaopsidentityservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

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
    private String lockoutTime;
    private String passwordLastSet;
    private String lastLogon;
    private String errorMessage;
    private String error;
    private boolean enabled;
    private boolean locked;
    private boolean passwordExpired;
    private String objectGuid;
    // Azure AD extended fields
    private String userPrincipalName;
    private String userType;
    private String createdDateTime;
    private String tenantDomain;       // extracted from UPN (e.g. veganext.onmicrosoft.com)

    public static UserStatusResult notFound(String username) {
        return UserStatusResult.builder()
                .found(false)
                // enabled=true avoids serializing as 'false' which the UI would misread as "Disabled"
                .enabled(true)
                .username(username)
                .errorMessage("User not found in Azure AD — they may not be linked yet.")
                .error("User not found in Azure AD — they may not be linked yet.")
                .build();
    }

    public static UserStatusResult error(String username, String errorMsg) {
        return UserStatusResult.builder()
                .found(false)
                .enabled(true)
                .username(username)
                .errorMessage(errorMsg)
                .error(errorMsg)
                .build();
    }
}
