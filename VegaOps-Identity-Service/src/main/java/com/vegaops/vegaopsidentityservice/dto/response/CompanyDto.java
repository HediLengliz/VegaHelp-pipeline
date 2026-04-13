package com.vegaops.vegaopsidentityservice.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
public class CompanyDto {
    private UUID id;
    private String name;
    private String displayName;
    private String domain;
    private String description;
    private String status;
    private String adGroupId;
    private String superOpsClientId;
    private String source;
    private boolean hasAzureCredentials;
    private long userCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
