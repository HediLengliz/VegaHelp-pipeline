ALTER TABLE users
    ADD COLUMN IF NOT EXISTS keycloak_id VARCHAR(100) UNIQUE;

CREATE INDEX IF NOT EXISTS idx_users_keycloak_id ON users(keycloak_id);

