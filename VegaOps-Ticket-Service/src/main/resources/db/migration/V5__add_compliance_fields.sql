-- Add compliance tracking fields to tickets table
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS compliance_violation BOOLEAN DEFAULT FALSE;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS compliance_violation_reason TEXT;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS compliance_filed_at TIMESTAMP;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS compliance_filed_by VARCHAR(100);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS compliance_filed_by_name VARCHAR(255);