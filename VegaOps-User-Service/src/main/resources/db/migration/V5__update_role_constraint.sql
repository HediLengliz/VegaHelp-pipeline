-- V5__update_role_constraint.sql
-- Update role check constraint to include new roles and use underscores

ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_user_role;

ALTER TABLE users ADD CONSTRAINT chk_user_role 
    CHECK (role IN (
        'SUPER_ADMIN', 
        'ADMIN', 
        'MANAGER', 
        'IT_SUPPORT', 
        'ASSET_MANAGER', 
        'HELPDESK_ADMIN', 
        'HELPDESK_AGENT', 
        'USER'
    ));
