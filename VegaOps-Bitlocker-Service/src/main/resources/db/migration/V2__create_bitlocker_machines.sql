-- Create bitlocker_machines table
CREATE TABLE bitlocker_machines (
    id UUID PRIMARY KEY,
    computer_name VARCHAR(255) NOT NULL UNIQUE,
    user_id VARCHAR(100),
    user_name VARCHAR(255),
    user_email VARCHAR(255),
    ad_username VARCHAR(100),
    status VARCHAR(20),
    last_checked TIMESTAMP,
    enabled_at TIMESTAMP,
    disabled_at TIMESTAMP,
    encryption_method VARCHAR(50),
    encryption_percentage INTEGER,
    protected_volume VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(100),
    updated_by VARCHAR(100)
);

-- Indexes
CREATE INDEX idx_computer_name ON bitlocker_machines(computer_name);
CREATE INDEX idx_user_id ON bitlocker_machines(user_id);
CREATE INDEX idx_status ON bitlocker_machines(status);
