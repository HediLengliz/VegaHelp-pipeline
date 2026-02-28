-- V3__Add_missing_asset_columns.sql
-- Adds columns that exist in the Asset entity but were absent from V1 migration.
-- All statements use IF NOT EXISTS so they are safe to run against any DB state.

-- Active Directory / Azure AD integration fields
ALTER TABLE assets ADD COLUMN IF NOT EXISTS ad_object_guid VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS distinguished_name VARCHAR(500);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS canonical_name VARCHAR(500);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS last_ad_sync TIMESTAMP;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS ad_sync_status VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS last_logon_date TIMESTAMP;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS is_ad_enabled BOOLEAN;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS ad_location VARCHAR(200);

-- Platform / OS extended fields
ALTER TABLE assets ADD COLUMN IF NOT EXISTS platform VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS platform_version VARCHAR(50);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS public_ip VARCHAR(45);
