-- SuperOps technicians cache (MSP staff / IT support users)
CREATE TABLE IF NOT EXISTS superops_technicians (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         VARCHAR(100) NOT NULL UNIQUE,
    first_name      VARCHAR(255),
    last_name       VARCHAR(255),
    email           VARCHAR(255),
    synced_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_so_technicians_email ON superops_technicians(email);
