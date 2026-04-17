package com.vegaops.bitlockerservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegisterMachineRequest {

    @NotBlank(message = "Computer name is required")
    private String computerName;

    @NotBlank(message = "User ID is required")
    private String userId;

    @NotBlank(message = "User name is required")
    private String userName;

    private String userEmail;

    private String adUsername;

    private String notes;

    /** VegaOps company ID for linking machine to a company's Azure AD tenant */
    private String companyId;

    /** SuperOps asset ID for RMM portal API calls */
    private String superOpsAssetId;
}
