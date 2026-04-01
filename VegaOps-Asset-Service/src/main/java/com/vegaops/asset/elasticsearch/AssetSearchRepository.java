package com.vegaops.asset.elasticsearch;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.elasticsearch.annotations.Query;
import org.springframework.data.elasticsearch.repository.ElasticsearchRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AssetSearchRepository extends ElasticsearchRepository<AssetDocument, String> {

    /**
     * Multi-field search using ES query_string — matches across all key fields.
     * Wildcards are appended so partial matches work (e.g., "Dell" matches "Dell Inc").
     */
    @Query("""
        {
          "bool": {
            "should": [
              { "multi_match": {
                  "query": "?0",
                  "fields": ["hostname^3", "assetTag^3", "serialNumber^3", "manufacturer^2", "model^2",
                             "assignedUserName^2", "assignedUserEmail", "department", "location",
                             "osName", "ipAddress", "superOpsClientName", "cpuName", "gpuName", "notes"],
                  "type": "best_fields",
                  "fuzziness": "AUTO"
              }},
              { "wildcard": { "hostname": { "value": "*?0*", "boost": 2.0 }}},
              { "wildcard": { "assetTag": { "value": "*?0*", "boost": 2.0 }}},
              { "wildcard": { "serialNumber": { "value": "*?0*", "boost": 2.0 }}},
              { "wildcard": { "manufacturer": { "value": "*?0*" }}},
              { "wildcard": { "model": { "value": "*?0*" }}}
            ],
            "minimum_should_match": 1
          }
        }
    """)
    Page<AssetDocument> searchByQuery(String query, Pageable pageable);
}
