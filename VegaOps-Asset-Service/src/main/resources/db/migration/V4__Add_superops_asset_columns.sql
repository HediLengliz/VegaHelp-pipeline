-- V4__Add_superops_asset_columns.sql
-- Adds SuperOps RMM sync fields to the assets table.

ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_id VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_client_id VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_client_name VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_site_id VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_site_name VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_agent_version VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_patch_status VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_logged_in_user VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_requester_name VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_requester_email VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS gateway VARCHAR(45);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS platform_family VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS platform_category VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS idx_asset_superops_id ON assets (superops_id) WHERE superops_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_asset_superops_client ON assets (superops_client_id) WHERE superops_client_id IS NOT NULL;

