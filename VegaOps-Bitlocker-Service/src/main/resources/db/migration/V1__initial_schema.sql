-- BitLocker audit logs table
CREATE TABLE bitlocker_audit_logs (
    id UUID PRIMARY KEY,
    audit_action VARCHAR(50) NOT NULL,
    computer_name VARCHAR(100) NOT NULL,
    performed_by VARCHAR(100) NOT NULL,
    performed_by_name VARCHAR(255),
    ip_address VARCHAR(50),
    success BOOLEAN NOT NULL,
    keys_found INTEGER DEFAULT 0,
    error_message TEXT,
    details TEXT,
    superops_activity_id VARCHAR(100),
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_bl_audit_computer ON bitlocker_audit_logs(computer_name);
CREATE INDEX idx_bl_audit_performed_by ON bitlocker_audit_logs(performed_by);
CREATE INDEX idx_bl_audit_timestamp ON bitlocker_audit_logs(timestamp);
CREATE INDEX idx_bl_audit_action ON bitlocker_audit_logs(audit_action);
