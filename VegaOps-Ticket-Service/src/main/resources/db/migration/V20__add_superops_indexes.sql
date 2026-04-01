-- Performance indexes for 80k+ ticket sync
CREATE INDEX IF NOT EXISTS idx_tickets_superops_client_id ON tickets(superops_client_id);
CREATE INDEX IF NOT EXISTS idx_tickets_superops_client_name ON tickets(superops_client_name);
