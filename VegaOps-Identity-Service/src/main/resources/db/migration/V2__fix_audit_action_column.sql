-- V2: Fix audit_logs table column name mismatch
-- Rename 'action' column to 'audit_action' to match JPA entity (if old column exists)

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'audit_logs' AND column_name = 'action'
    ) THEN
        ALTER TABLE audit_logs RENAME COLUMN action TO audit_action;
    END IF;
END $$;

