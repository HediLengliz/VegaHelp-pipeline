CREATE TABLE audit_entries (
                               id UUID PRIMARY KEY,
                               action VARCHAR(50) NOT NULL,
                               entity_type VARCHAR(30) NOT NULL,
                               entity_id VARCHAR(100),
                               entity_name VARCHAR(255),

    -- User info
                               user_id VARCHAR(100) NOT NULL,
                               user_name VARCHAR(255) NOT NULL,
                               user_email VARCHAR(255),
                               user_role VARCHAR(50),

    -- Service info
                               service_name VARCHAR(50),
                               severity VARCHAR(20) NOT NULL,

    -- Request info
                               ip_address VARCHAR(45),
                               user_agent VARCHAR(500),

    -- Details
                               description TEXT,
                               old_value TEXT,
                               new_value TEXT,
                               metadata TEXT,

    -- Result
                               success BOOLEAN NOT NULL DEFAULT TRUE,
                               error_message TEXT,

    -- Correlation
                               correlation_id VARCHAR(100),
                               request_id VARCHAR(100),
                               session_id VARCHAR(100),

    -- Timestamp
                               timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Compliance
                               compliance_rule VARCHAR(100),
                               compliance_violation BOOLEAN
);

-- Indexes for audit_entries
CREATE INDEX idx_audit_action ON audit_entries(action);
CREATE INDEX idx_audit_entity_type ON audit_entries(entity_type);
CREATE INDEX idx_audit_entity_id ON audit_entries(entity_id);
CREATE INDEX idx_audit_user_id ON audit_entries(user_id);
CREATE INDEX idx_audit_timestamp ON audit_entries(timestamp);
CREATE INDEX idx_audit_service ON audit_entries(service_name);
CREATE INDEX idx_audit_severity ON audit_entries(severity);
CREATE INDEX idx_audit_correlation ON audit_entries(correlation_id);
CREATE INDEX idx_audit_success ON audit_entries(success);
CREATE INDEX idx_audit_compliance ON audit_entries(compliance_violation) WHERE compliance_violation = TRUE;

-- compliance_rules table

CREATE TABLE compliance_rules (
                                  id UUID PRIMARY KEY,
                                  rule_code VARCHAR(50) UNIQUE NOT NULL,
                                  rule_name VARCHAR(255) NOT NULL,
                                  description TEXT,
                                  category VARCHAR(100),
                                  standard VARCHAR(100),
                                  condition TEXT,
                                  enabled BOOLEAN NOT NULL DEFAULT TRUE,
                                  alert_threshold INTEGER NOT NULL DEFAULT 1,
                                  alert_severity VARCHAR(50),
                                  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                  created_by VARCHAR(100)
);

-- Compliance rule actions (many-to-many)
CREATE TABLE compliance_rule_actions (
                                         rule_id UUID REFERENCES compliance_rules(id) ON DELETE CASCADE,
                                         action VARCHAR(50) NOT NULL,
                                         PRIMARY KEY (rule_id, action)
);

-- Index for compliance rules
CREATE INDEX idx_compliance_rule_code ON compliance_rules(rule_code);
CREATE INDEX idx_compliance_standard ON compliance_rules(standard);
CREATE INDEX idx_compliance_enabled ON compliance_rules(enabled);

-- INSERT DEFAULT COMPLIANCE RULES


INSERT INTO compliance_rules (id, rule_code, rule_name, description, category, standard, enabled, alert_threshold, alert_severity)
VALUES
    (gen_random_uuid(), 'SEC-001', 'Failed Login Attempts', 'Monitor failed login attempts for potential brute force attacks', 'Security', 'COBIT', TRUE, 5, 'HIGH'),
    (gen_random_uuid(), 'SEC-002', 'Unauthorized Access Attempts', 'Track unauthorized access attempts to sensitive resources', 'Security', 'ISO27001', TRUE, 1, 'CRITICAL'),
    (gen_random_uuid(), 'SEC-003', 'Privilege Escalation', 'Monitor role and permission changes', 'Security', 'SOC2', TRUE, 1, 'HIGH'),
    (gen_random_uuid(), 'OPS-001', 'Bulk Operations', 'Track bulk data operations for data integrity', 'Operations', 'COBIT', TRUE, 1, 'MEDIUM'),
    (gen_random_uuid(), 'OPS-002', 'Data Export', 'Monitor data export activities', 'Operations', 'GDPR', TRUE, 1, 'MEDIUM'),
    (gen_random_uuid(), 'ACC-001', 'Password Reset Frequency', 'Monitor frequent password resets', 'Account', 'COBIT', TRUE, 3, 'LOW'),
    (gen_random_uuid(), 'ACC-002', 'MFA Reset Frequency', 'Monitor frequent MFA resets', 'Account', 'COBIT', TRUE, 2, 'MEDIUM');

-- Insert monitored actions for rules
INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'USER_LOGIN_FAILED' FROM compliance_rules WHERE rule_code = 'SEC-001';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'UNAUTHORIZED_ACCESS' FROM compliance_rules WHERE rule_code = 'SEC-002';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'ROLE_ASSIGNED' FROM compliance_rules WHERE rule_code = 'SEC-003';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'ROLE_REVOKED' FROM compliance_rules WHERE rule_code = 'SEC-003';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'PERMISSION_CHANGED' FROM compliance_rules WHERE rule_code = 'SEC-003';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'BULK_OPERATION' FROM compliance_rules WHERE rule_code = 'OPS-001';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'DATA_EXPORT' FROM compliance_rules WHERE rule_code = 'OPS-002';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'PASSWORD_RESET' FROM compliance_rules WHERE rule_code = 'ACC-001';

INSERT INTO compliance_rule_actions (rule_id, action)
SELECT id, 'MFA_RESET' FROM compliance_rules WHERE rule_code = 'ACC-002';