-- V2__Create_bitlocker_keys_table.sql
-- BitLocker Recovery Keys Storage

CREATE TABLE IF NOT EXISTS bitlocker_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL,
    asset_tag VARCHAR(50),
    hostname VARCHAR(255),
    recovery_key_id VARCHAR(100) UNIQUE NOT NULL,
    recovery_key VARCHAR(100) NOT NULL,
    volume_id VARCHAR(100),
    volume_letter VARCHAR(10),
    encryption_method VARCHAR(50),
    key_created_date TIMESTAMP,
    key_backup_date TIMESTAMP,
    backed_up_by VARCHAR(255),
    backup_source VARCHAR(50),

    -- Access tracking
    access_count INTEGER NOT NULL DEFAULT 0,
    last_accessed_at TIMESTAMP,
    last_accessed_by VARCHAR(255),
    last_access_reason VARCHAR(500),

    -- Audit
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    version BIGINT DEFAULT 0
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bitlocker_asset ON bitlocker_keys(asset_id);
CREATE INDEX IF NOT EXISTS idx_bitlocker_asset_tag ON bitlocker_keys(asset_tag);
CREATE INDEX IF NOT EXISTS idx_bitlocker_recovery_key_id ON bitlocker_keys(recovery_key_id);
CREATE INDEX IF NOT EXISTS idx_bitlocker_hostname ON bitlocker_keys(hostname);

