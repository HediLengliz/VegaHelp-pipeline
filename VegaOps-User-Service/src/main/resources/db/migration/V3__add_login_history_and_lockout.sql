-- V3__add_login_history_and_lockout.sql
-- Add login history tracking and account lockout fields

-- Add account lockout fields to users table
ALTER TABLE users 
    ADD COLUMN IF NOT EXISTS failed_login_attempts INT DEFAULT 0,
    ADD COLUMN IF NOT EXISTS account_locked_until TIMESTAMP,
    ADD COLUMN IF NOT EXISTS last_password_change TIMESTAMP;

-- Create login_history table for tracking all login attempts
CREATE TABLE IF NOT EXISTS login_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    username VARCHAR(50) NOT NULL,
    login_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    user_agent TEXT,
    login_successful BOOLEAN NOT NULL DEFAULT TRUE,
    failure_reason VARCHAR(255),
    geolocation VARCHAR(255),
    device_type VARCHAR(50),
    browser VARCHAR(50),
    operating_system VARCHAR(50),
    session_id VARCHAR(255),
    
    CONSTRAINT fk_login_history_user 
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for login_history
CREATE INDEX idx_login_history_user ON login_history(user_id);
CREATE INDEX idx_login_history_time ON login_history(login_time);
CREATE INDEX idx_login_history_success ON login_history(login_successful);
CREATE INDEX idx_login_history_ip ON login_history(ip_address);

-- Add comment on columns for documentation
COMMENT ON COLUMN users.failed_login_attempts IS 'Number of consecutive failed login attempts';
COMMENT ON COLUMN users.account_locked_until IS 'Account is locked until this timestamp';
COMMENT ON COLUMN users.last_password_change IS 'Timestamp of last password change';
COMMENT ON TABLE login_history IS 'Tracks all login attempts (successful and failed) for audit and security';
