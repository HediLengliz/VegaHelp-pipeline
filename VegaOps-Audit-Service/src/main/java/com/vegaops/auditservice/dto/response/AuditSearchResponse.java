package com.vegaops.auditservice.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class AuditSearchResponse {

    private List<AuditResponse> audits;
    private long totalElements;
    private int totalPages;
    private int currentPage;
    private int pageSize;
    private boolean hasNext;
    private boolean hasPrevious;

    private SearchMetadata metadata;

    @Data
    @Builder
    public static class SearchMetadata {
        private long searchTimeMs;
        private String query;
        private List<FacetCount> actionFacets;
        private List<FacetCount> entityTypeFacets;
        private List<FacetCount> severityFacets;
        private List<FacetCount> serviceFacets;
    }

    @Data
    @Builder
    public static class FacetCount {
        private String value;
        private long count;
    }
}