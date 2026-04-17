-- Add company_id and superops_asset_id to bitlocker_machines for company-scoped operations
ALTER TABLE bitlocker_machines ADD COLUMN company_id VARCHAR(100);
ALTER TABLE bitlocker_machines ADD COLUMN superops_asset_id VARCHAR(100);

CREATE INDEX idx_company_id ON bitlocker_machines(company_id);
CREATE INDEX idx_superops_asset_id ON bitlocker_machines(superops_asset_id);
