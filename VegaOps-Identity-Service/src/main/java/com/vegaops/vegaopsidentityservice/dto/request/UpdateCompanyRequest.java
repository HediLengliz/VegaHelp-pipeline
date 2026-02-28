package com.vegaops.vegaopsidentityservice.dto.request;

import lombok.Data;

@Data
public class UpdateCompanyRequest {
    private String displayName;
    private String domain;
    private String description;
    /** "ACTIVE" or "INACTIVE" */
    private String status;
}
