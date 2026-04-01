package com.vegaops.ticketservice.elasticsearch;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.elasticsearch.annotations.Query;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TicketSearchRepository extends ElasticsearchRepository<TicketDocument, String> {

    @Query("""
        {
          "bool": {
            "should": [
              { "multi_match": {
                  "query": "?0",
                  "fields": ["ticketNumber^4", "subject^3", "description^2", "requesterName^2",
                             "requesterEmail", "assigneeName^2", "assigneeEmail", "teamName",
                             "requesterDepartment", "resolution", "assetName",
                             "superOpsDisplayId^3", "status", "priority", "category"],
                  "type": "best_fields",
                  "fuzziness": "AUTO"
              }},
              { "wildcard": { "ticketNumber": { "value": "*?0*", "boost": 3.0 }}},
              { "wildcard": { "subject":      { "value": "*?0*", "boost": 2.0 }}},
              { "wildcard": { "requesterName": { "value": "*?0*" }}},
              { "wildcard": { "assigneeName":  { "value": "*?0*" }}}
            ],
            "minimum_should_match": 1
          }
        }
    """)
    Page<TicketDocument> searchByQuery(String query, Pageable pageable);
}
