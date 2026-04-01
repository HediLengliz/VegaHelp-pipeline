package com.vegaops.vegaopsidentityservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateAzureAdUserRequest {

    public enum EnvironmentType {
        AZURE_AD, ON_PREMISES, HYBRID
    }

    private EnvironmentType environmentType = EnvironmentType.AZURE_AD;

    @NotBlank
    private String displayName;

    @NotBlank
    private String userPrincipalName;

    private String mailNickname;

    private String firstName;
    private String lastName;

    @NotBlank
    private String password;

    private boolean forceChangePasswordNextSignIn = true;

    private String department;
    private String jobTitle;

    // App role: "IT_SUPPORT", "ADMIN", or "SUPER_ADMIN"
    private String appRole = "IT_SUPPORT";

    private boolean accountEnabled = true;

    // On-premises specific fields
    private String samAccountName;
    private String ouPath;

    // Optional: link the created user to a VegaOps company
    private java.util.UUID companyId;
}
