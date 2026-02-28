package com.vegaops.vegaopsidentityservice.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AzureAdUserDto {
    private String id;
    private String displayName;
    private String mail;
    private String userPrincipalName;
    private Boolean accountEnabled;
    private String department;
    private String jobTitle;
    private Boolean onPremisesSyncEnabled;
    private String onPremisesSamAccountName;

    // Enriched from VegaOps app users
    private String appUserId;
    private String appRole;
}
