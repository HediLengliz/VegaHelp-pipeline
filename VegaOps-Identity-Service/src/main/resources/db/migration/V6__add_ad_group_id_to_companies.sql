-- Add Azure AD Group ID column to companies table
-- Each company can be linked to an Azure AD Security Group
ALTER TABLE companies ADD COLUMN IF NOT EXISTS ad_group_id VARCHAR(255);
