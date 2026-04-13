package com.vegaops.vegaopsidentityservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCompanyRequest {
    @NotBlank(message = "Company name (slug) is required")
    private String name;

    @NotBlank(message = "Display name is required")
    private String displayName;

    private String domain;
    private String description;

    /** Client's Azure AD tenant ID (for fetching their users) */
    private String azureTenantId;

    /** Client's Azure AD app registration client ID */
    private String azureClientId;

    /** Client's Azure AD app registration client secret */
    private String azureClientSecret;
}
