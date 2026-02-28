package com.vegaops.auditservice.dto.request;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class ComplianceReportRequest {

    private String standard; // COBIT, ISO27001, SOC2
    private List<String> categories;
    private List<String> ruleCodes;

    private LocalDateTime startDate;
    private LocalDateTime endDate;

    private String reportFormat = "JSON"; // JSON, PDF, CSV
    private boolean includeDetails = true;
}
