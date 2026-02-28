-- V5__companies_and_seed.sql
-- Creates the companies table, links users to companies, seeds mock data.

CREATE TABLE companies (
    id           UUID         PRIMARY KEY,
    name         VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(200) NOT NULL,
    domain       VARCHAR(255),
    description  TEXT,
    status       VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add company FK to users (nullable — existing users have no company until assigned)
ALTER TABLE users ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_users_company_id ON users(company_id);

-- Seed: 3 mock companies
INSERT INTO companies (id, name, display_name, domain, description, status) VALUES
  ('a1b2c3d4-0001-0000-0000-000000000001', 'veganext',     'VegaNext Technologies', 'veganext.com',     'Internal IT & ops team',     'ACTIVE'),
  ('a1b2c3d4-0002-0000-0000-000000000002', 'techcorp',     'TechCorp Solutions',    'techcorp.io',      'Enterprise software client',  'ACTIVE'),
  ('a1b2c3d4-0003-0000-0000-000000000003', 'cloudsystems', 'CloudSystems Inc',      'cloudsystems.net', 'Cloud infrastructure client', 'ACTIVE');

-- Seed: 6 mock users (no ad_object_id — link to real Azure AD via "Link AD Account" later)
INSERT INTO users (id, username, email, display_name, department, job_title, status, mfa_enabled, company_id)
VALUES
  ('b0000001-0000-0000-0000-000000000001', 'alice.johnson', 'alice.johnson@veganext.com',   'Alice Johnson', 'Engineering', 'Software Engineer',  'ACTIVE', true,  'a1b2c3d4-0001-0000-0000-000000000001'),
  ('b0000001-0000-0000-0000-000000000002', 'bob.smith',     'bob.smith@veganext.com',       'Bob Smith',     'IT Support',  'IT Specialist',      'ACTIVE', true,  'a1b2c3d4-0001-0000-0000-000000000001'),
  ('b0000001-0000-0000-0000-000000000003', 'carol.white',   'carol.white@veganext.com',     'Carol White',   'Management',  'Operations Manager', 'LOCKED', false, 'a1b2c3d4-0001-0000-0000-000000000001'),
  ('b0000002-0000-0000-0000-000000000001', 'dan.lee',       'dan.lee@techcorp.io',          'Dan Lee',       'DevOps',      'DevOps Engineer',    'ACTIVE', true,  'a1b2c3d4-0002-0000-0000-000000000002'),
  ('b0000002-0000-0000-0000-000000000002', 'eva.martin',    'eva.martin@techcorp.io',       'Eva Martin',    'Security',    'Security Analyst',   'ACTIVE', false, 'a1b2c3d4-0002-0000-0000-000000000002'),
  ('b0000003-0000-0000-0000-000000000001', 'frank.nguyen',  'frank.nguyen@cloudsystems.net','Frank Nguyen',  'Cloud',       'Cloud Architect',    'ACTIVE', true,  'a1b2c3d4-0003-0000-0000-000000000003')
ON CONFLICT DO NOTHING;
