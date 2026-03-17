-- V5__Add_superops_hardware_columns.sql
-- Adds additional SuperOps fields discovered via API introspection.

ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_uptime VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_asset_class VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_device_category VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_last_communicated_time TIMESTAMP;
