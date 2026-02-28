package com.vegaops.vegaopsidentityservice.integration.userservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class UserServiceUserDto {
    private UUID id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String keycloakId;
    private Boolean enabled;
    private Boolean mfaEnabled;
    private LocalDateTime lastLogin;
    private String adUsername;
    private String adObjectGuid;
    private String adDisplayName;
    private String adDepartment;
    private String adJobTitle;
}

