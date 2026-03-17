-- Add approval_status column to users table
-- Default to APPROVED so existing users are not affected
ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED';
