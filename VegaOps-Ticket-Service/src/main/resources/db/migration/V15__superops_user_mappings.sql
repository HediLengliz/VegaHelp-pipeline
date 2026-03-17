-- SuperOps ↔ VegaOps user mappings
-- Stores links between SuperOps technicians/requesters and VegaOps users
CREATE TABLE IF NOT EXISTS superops_user_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- VegaOps side
    vegaops_user_id   VARCHAR(255) NOT NULL,
    vegaops_username  VARCHAR(255),
    vegaops_email     VARCHAR(255),

    -- SuperOps side
    superops_user_id   VARCHAR(255) NOT NULL UNIQUE,
    superops_first_name VARCHAR(255),
    superops_last_name  VARCHAR(255),
    superops_email      VARCHAR(255),

    -- TECHNICIAN or REQUESTER
    mapping_type VARCHAR(50) NOT NULL,

    -- For requesters: which SuperOps client they belong to
    superops_client_id VARCHAR(255),

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_so_user_mapping_vegaops_id  ON superops_user_mappings(vegaops_user_id);
CREATE INDEX IF NOT EXISTS idx_so_user_mapping_type        ON superops_user_mappings(mapping_type);
CREATE INDEX IF NOT EXISTS idx_so_user_mapping_client      ON superops_user_mappings(superops_client_id);
