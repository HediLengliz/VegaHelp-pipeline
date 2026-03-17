-- Per-ticket SuperOps sync state — visible in UI and API responses.
ALTER TABLE tickets
    ADD COLUMN superops_sync_status VARCHAR(20),   -- PENDING_PUSH | SYNCED | PUSH_FAILED
    ADD COLUMN superops_sync_error  TEXT;          -- last error message if PUSH_FAILED

-- Existing tickets linked to SuperOps are already synced
UPDATE tickets SET superops_sync_status = 'SYNCED'
WHERE super_ops_ticket_id IS NOT NULL;
