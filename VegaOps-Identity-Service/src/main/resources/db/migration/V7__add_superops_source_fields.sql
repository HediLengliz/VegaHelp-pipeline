-- V7__add_superops_source_fields.sql
-- Track which companies and users were imported from the SuperOps portal

ALTER TABLE companies ADD COLUMN IF NOT EXISTS superops_client_id VARCHAR(100);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS source            VARCHAR(20) DEFAULT 'MANUAL';

ALTER TABLE users ADD COLUMN IF NOT EXISTS superops_user_id VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS source            VARCHAR(20) DEFAULT 'MANUAL';

CREATE INDEX IF NOT EXISTS idx_companies_superops_client_id ON companies(superops_client_id);
CREATE INDEX IF NOT EXISTS idx_users_superops_user_id       ON users(superops_user_id);
