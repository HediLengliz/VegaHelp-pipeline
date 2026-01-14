package com.vegaops.asset.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AssignAssetRequest {

    @NotBlank(message = "User ID is required")
    private String userId;

    @NotBlank(message = "User name is required")
    private String userName;

    private String userEmail;
    private String department;
    private String location;
    private String building;
    private String floor;
    private String room;
    private String notes;
}