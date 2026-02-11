-- Add MFA fields to users table
ALTER TABLE users
    ADD COLUMN mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN mfa_secret VARCHAR(255),
    ADD COLUMN mfa_backup_codes TEXT,
    ADD COLUMN mfa_verified_at TIMESTAMP;

-- Create index for MFA enabled users lookup
CREATE INDEX idx_users_mfa_enabled ON users(mfa_enabled);

-- Create MFA audit log table for tracking MFA events
CREATE TABLE mfa_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'ENABLED', 'DISABLED', 'VERIFIED', 'BACKUP_CODE_USED', 'FAILED_ATTEMPT'
    ip_address VARCHAR(45),
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_mfa_audit_user_id ON mfa_audit_log(user_id);
CREATE INDEX idx_mfa_audit_created_at ON mfa_audit_log(created_at);
