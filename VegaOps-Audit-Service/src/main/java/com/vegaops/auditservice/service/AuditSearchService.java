package com.vegaops.auditservice.service;

import co.elastic.clients.elasticsearch.ElasticsearchClient;
import co.elastic.clients.elasticsearch._types.SortOrder;
import co.elastic.clients.elasticsearch._types.aggregations.Aggregation;
import co.elastic.clients.elasticsearch._types.query_dsl.BoolQuery;
import co.elastic.clients.elasticsearch._types.query_dsl.Query;
import co.elastic.clients.elasticsearch.core.SearchRequest;
import co.elastic.clients.elasticsearch.core.SearchResponse;
import co.elastic.clients.json.JsonData;

import com.vegaops.auditservice.document.AuditLog;
import com.vegaops.auditservice.dto.request.AuditSearchRequest;
import com.vegaops.auditservice.dto.response.AuditResponse;
import com.vegaops.auditservice.dto.response.AuditSearchResponse;
import com.vegaops.auditservice.entity.enums.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
@Service
@RequiredArgsConstructor
@Slf4j
public class AuditSearchService {
    private final ElasticsearchClient elasticsearchClient;
    private static final String INDEX_NAME = "vegaops-audit-logs";
    private static final DateTimeFormatter ES_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS");

    //Advanced search with Elasticsearch
    public AuditSearchResponse search(AuditSearchRequest request) {
        long startTime = System.currentTimeMillis();

        try {
            // Build query
            BoolQuery.Builder boolQuery = new BoolQuery.Builder();

            // Full-text search
            if (request.getQuery() != null && !request.getQuery().isEmpty()) {
                boolQuery.must(Query.of(q -> q
                        .multiMatch(m -> m
                                .query(request.getQuery())
                                .fields("description", "entityName", "userName", "errorMessage")
                        )
                ));
            }

            // Action filter
            if (request.getActions() != null && !request.getActions().isEmpty()) {
                List<String> actions = request.getActions().stream()
                        .map(AuditAction::name)
                        .toList();
                boolQuery.filter(Query.of(q -> q
                        .terms(t -> t
                                .field("action")
                                .terms(tv -> tv.value(actions.stream().map(a -> co.elastic.clients.elasticsearch._types.FieldValue.of(a)).toList()))
                        )
                ));
            }

            // Entity type filter
            if (request.getEntityTypes() != null && !request.getEntityTypes().isEmpty()) {
                List<String> types = request.getEntityTypes().stream()
                        .map(EntityType::name)
                        .toList();
                boolQuery.filter(Query.of(q -> q
                        .terms(t -> t
                                .field("entityType")
                                .terms(tv -> tv.value(types.stream().map(a -> co.elastic.clients.elasticsearch._types.FieldValue.of(a)).toList()))
                        )
                ));
            }

            // Severity filter
            if (request.getSeverities() != null && !request.getSeverities().isEmpty()) {
                List<String> severities = request.getSeverities().stream()
                        .map(AuditSeverity::name)
                        .toList();
                boolQuery.filter(Query.of(q -> q
                        .terms(t -> t
                                .field("severity")
                                .terms(tv -> tv.value(severities.stream().map(a -> co.elastic.clients.elasticsearch._types.FieldValue.of(a)).toList()))
                        )
                ));
            }

            // User filter
            if (request.getUserId() != null && !request.getUserId().isEmpty()) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("userId").value(request.getUserId()))
                ));
            }

            // Entity ID filter
            if (request.getEntityId() != null && !request.getEntityId().isEmpty()) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("entityId").value(request.getEntityId()))
                ));
            }

            // Correlation ID filter
            if (request.getCorrelationId() != null && !request.getCorrelationId().isEmpty()) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("correlationId").value(request.getCorrelationId()))
                ));
            }

            // Success filter
            if (request.getSuccess() != null) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("success").value(request.getSuccess()))
                ));
            }

            // Compliance violation filter
            if (request.getComplianceViolation() != null) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("complianceViolation").value(request.getComplianceViolation()))
                ));
            }


            // Date range filter
            if (request.getStartDate() != null || request.getEndDate() != null) {
                boolQuery.filter(Query.of(q -> q
                        .range(r -> r
                                .untyped(u -> {
                                    u.field("timestamp");
                                    if (request.getStartDate() != null) {
                                        u.from(JsonData.of(request.getStartDate().format(ES_DATE_FORMAT)));
                                    }
                                    if (request.getEndDate() != null) {
                                        u.to(JsonData.of(request.getEndDate().format(ES_DATE_FORMAT)));
                                    }
                                    return u;
                                })
                        )
                ));
            }

            // IP address filter
            if (request.getIpAddress() != null && !request.getIpAddress().isEmpty()) {
                boolQuery.filter(Query.of(q -> q
                        .term(t -> t.field("ipAddress").value(request.getIpAddress()))
                ));
            }

            // Build search request
            SearchRequest searchRequest = SearchRequest.of(s -> s
                    .index(INDEX_NAME)
                    .query(Query.of(q -> q.bool(boolQuery.build())))
                    .from(request.getPage() * request.getSize())
                    .size(request.getSize())
                    .sort(sort -> sort
                            .field(f -> f
                                    .field(request.getSortBy())
                                    .order("DESC".equalsIgnoreCase(request.getSortDirection()) ? SortOrder.Desc : SortOrder.Asc)
                            )
                    )
                    // Aggregations for facets
                    .aggregations("actions", Aggregation.of(a -> a.terms(t -> t.field("action").size(20))))
                    .aggregations("entityTypes", Aggregation.of(a -> a.terms(t -> t.field("entityType").size(20))))
                    .aggregations("severities", Aggregation.of(a -> a.terms(t -> t.field("severity").size(10))))
                    .aggregations("services", Aggregation.of(a -> a.terms(t -> t.field("serviceName").size(20))))
            );

            // Execute search
            SearchResponse<AuditLog> response = elasticsearchClient.search(searchRequest, AuditLog.class);

            // Map results
            List<AuditResponse> audits = response.hits().hits().stream()
                    .map(hit -> mapToResponse(hit.source()))
                    .toList();

            long totalHits = response.hits().total() != null ? response.hits().total().value() : 0;
            int totalPages = (int) Math.ceil((double) totalHits / request.getSize());

            // Extract facets
            List<AuditSearchResponse.FacetCount> actionFacets = extractFacets(response, "actions");
            List<AuditSearchResponse.FacetCount> entityTypeFacets = extractFacets(response, "entityTypes");
            List<AuditSearchResponse.FacetCount> severityFacets = extractFacets(response, "severities");
            List<AuditSearchResponse.FacetCount> serviceFacets = extractFacets(response, "services");

            long searchTime = System.currentTimeMillis() - startTime;

            return AuditSearchResponse.builder()
                    .audits(audits)
                    .totalElements(totalHits)
                    .totalPages(totalPages)
                    .currentPage(request.getPage())
                    .pageSize(request.getSize())
                    .hasNext(request.getPage() < totalPages - 1)
                    .hasPrevious(request.getPage() > 0)
                    .metadata(AuditSearchResponse.SearchMetadata.builder()
                            .searchTimeMs(searchTime)
                            .query(request.getQuery())
                            .actionFacets(actionFacets)
                            .entityTypeFacets(entityTypeFacets)
                            .severityFacets(severityFacets)
                            .serviceFacets(serviceFacets)
                            .build())
                    .build();

        } catch (Exception e) {
            log.error("Elasticsearch search failed: {}", e.getMessage(), e);
            return AuditSearchResponse.builder()
                    .audits(new ArrayList<>())
                    .totalElements(0)
                    .totalPages(0)
                    .currentPage(0)
                    .pageSize(request.getSize())
                    .hasNext(false)
                    .hasPrevious(false)
                    .build();
        }
    }

    private List<AuditSearchResponse.FacetCount> extractFacets(SearchResponse<AuditLog> response, String aggName) {
        try {
            return response.aggregations().get(aggName).sterms().buckets().array().stream()
                    .map(bucket -> AuditSearchResponse.FacetCount.builder()
                            .value(bucket.key().stringValue())
                            .count(bucket.docCount())
                            .build())
                    .toList();
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    private AuditResponse mapToResponse(AuditLog log) {
        if (log == null) return null;

        return AuditResponse.builder()
                .id(log.getId())
                .action(AuditAction.valueOf(log.getAction()))
                .entityType(EntityType.valueOf(log.getEntityType()))
                .entityId(log.getEntityId())
                .entityName(log.getEntityName())
                .userId(log.getUserId())
                .userName(log.getUserName())
                .userEmail(log.getUserEmail())
                .userRole(log.getUserRole())
                .serviceName(log.getServiceName())
                .severity(AuditSeverity.valueOf(log.getSeverity()))
                .ipAddress(log.getIpAddress())
                .userAgent(log.getUserAgent())
                .description(log.getDescription())
                .oldValue(log.getOldValue())
                .newValue(log.getNewValue())
                .success(log.isSuccess())
                .errorMessage(log.getErrorMessage())
                .correlationId(log.getCorrelationId())
                .requestId(log.getRequestId())
                .sessionId(log.getSessionId())
                .timestamp(log.getTimestamp())
                .complianceRule(log.getComplianceRule())
                .complianceViolation(log.getComplianceViolation())
                .build();
    }
}
