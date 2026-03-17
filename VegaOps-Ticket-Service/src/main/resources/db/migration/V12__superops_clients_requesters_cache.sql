-- SuperOps clients cache (companies / MSP accounts)
CREATE TABLE IF NOT EXISTS superops_clients (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id      VARCHAR(100) NOT NULL UNIQUE,
    name            VARCHAR(255) NOT NULL,
    status          VARCHAR(50),
    synced_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_so_clients_name ON superops_clients(name);

-- SuperOps requesters cache (end-users belonging to a client company)
CREATE TABLE IF NOT EXISTS superops_requesters (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         VARCHAR(100) NOT NULL UNIQUE,
    client_id       VARCHAR(100) NOT NULL,
    first_name      VARCHAR(255),
    last_name       VARCHAR(255),
    email           VARCHAR(255),
    synced_at       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_so_requesters_client ON superops_requesters(client_id);
CREATE INDEX IF NOT EXISTS idx_so_requesters_email  ON superops_requesters(email);
