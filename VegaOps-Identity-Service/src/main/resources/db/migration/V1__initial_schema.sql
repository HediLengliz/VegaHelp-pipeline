-- Users table (cache of AD users)
CREATE TABLE users (
                       id UUID PRIMARY KEY,
                       username VARCHAR(100) NOT NULL UNIQUE,
                       email VARCHAR(255) NOT NULL UNIQUE,
                       display_name VARCHAR(255),
                       ad_object_id VARCHAR(100) UNIQUE,
                       upn VARCHAR(255),
                       department VARCHAR(100),
                       job_title VARCHAR(100),
                       status VARCHAR(50) NOT NULL,
                       mfa_enabled BOOLEAN DEFAULT false,
                       last_password_reset TIMESTAMP,
                       last_login TIMESTAMP,
                       lockout_time TIMESTAMP,
                       created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                       updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Audit logs table
CREATE TABLE audit_logs (
                            id UUID PRIMARY KEY,
                            audit_action VARCHAR(50) NOT NULL,
                            target_user_id VARCHAR(100),
                            target_username VARCHAR(100),
                            performed_by VARCHAR(100) NOT NULL,
                            performed_by_name VARCHAR(255),
                            ip_address VARCHAR(50),
                            success BOOLEAN NOT NULL,
                            error_message TEXT,
                            details TEXT,
                            timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_audit_logs_target ON audit_logs(target_user_id);
CREATE INDEX idx_audit_logs_performed_by ON audit_logs(performed_by);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);