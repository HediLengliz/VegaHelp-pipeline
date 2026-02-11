-- Add Active Directory linking fields to users table
ALTER TABLE users ADD COLUMN ad_username VARCHAR(100);
ALTER TABLE users ADD COLUMN ad_object_guid VARCHAR(100) UNIQUE;
ALTER TABLE users ADD COLUMN ad_display_name VARCHAR(255);
ALTER TABLE users ADD COLUMN ad_department VARCHAR(100);
ALTER TABLE users ADD COLUMN ad_job_title VARCHAR(100);
ALTER TABLE users ADD COLUMN ad_linked BOOLEAN DEFAULT false;
ALTER TABLE users ADD COLUMN ad_linked_at TIMESTAMP;

CREATE INDEX idx_users_ad_username ON users(ad_username);
CREATE INDEX idx_users_ad_object_guid ON users(ad_object_guid);
CREATE INDEX idx_users_ad_linked ON users(ad_linked);
