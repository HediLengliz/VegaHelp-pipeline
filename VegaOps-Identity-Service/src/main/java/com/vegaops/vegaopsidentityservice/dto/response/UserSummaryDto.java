package com.vegaops.vegaopsidentityservice.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class UserSummaryDto {
    private UUID id;
    private String username;
    private String email;
    private String displayName;
    private String department;
    private String jobTitle;
    private String status;
    private Boolean mfaEnabled;
    private LocalDateTime lastLogin;
    private LocalDateTime lastPasswordReset;
    private String adObjectId;
    private String userPrincipalName;
    private UUID companyId;
    private String companyName;
    /** True when the user has a valid Azure AD object ID (non-blank). */
    private boolean adLinked;
}
