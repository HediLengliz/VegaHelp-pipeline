CREATE TABLE IF NOT EXISTS superops_company_mappings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vegaops_company_id   VARCHAR(100),
    vegaops_company_name VARCHAR(255) NOT NULL,
    superops_client_id   VARCHAR(100),
    superops_client_name VARCHAR(255),
    synced_at            TIMESTAMP,
    created_at           TIMESTAMP DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_so_mapping_company
    ON superops_company_mappings(vegaops_company_id)
    WHERE vegaops_company_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_so_mapping_client
    ON superops_company_mappings(superops_client_id)
    WHERE superops_client_id IS NOT NULL;
