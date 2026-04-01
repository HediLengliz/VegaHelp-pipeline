ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_technician_name VARCHAR(255);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_sla_name VARCHAR(255);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_first_response_due VARCHAR(50);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_first_response_time VARCHAR(50);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_first_response_violated BOOLEAN;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_resolution_due VARCHAR(50);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_resolution_time VARCHAR(50);
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS superops_resolution_violated BOOLEAN;
