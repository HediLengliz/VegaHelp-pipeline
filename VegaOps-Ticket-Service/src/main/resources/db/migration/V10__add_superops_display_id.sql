ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_display_id VARCHAR(50);
CREATE INDEX IF NOT EXISTS idx_ticket_superops_display_id ON tickets(superops_display_id);
