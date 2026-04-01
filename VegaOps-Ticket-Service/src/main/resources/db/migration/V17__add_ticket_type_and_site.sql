-- Add ticket type and site (location) columns synced from SuperOps
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_ticket_type VARCHAR(30);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_site_name   VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_ticket_type ON tickets(superops_ticket_type);
