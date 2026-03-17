-- Transactional outbox for reliable SuperOps push sync.
-- Every push operation (create/update/delete) is written here in the same
-- transaction as the ticket save. OutboxProcessor picks up PENDING entries
-- and retries with exponential backoff — no silent failures.

CREATE TABLE superops_sync_outbox (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID         NOT NULL,
    ticket_number   VARCHAR(20),
    operation       VARCHAR(30)  NOT NULL,  -- CREATE | UPDATE_STATUS | UPDATE_FIELDS | DELETE | COMMENT
    payload         TEXT,                   -- JSON: operation-specific data
    status          VARCHAR(20)  NOT NULL DEFAULT 'PENDING', -- PENDING | PROCESSING | DONE | FAILED
    attempts        INT          NOT NULL DEFAULT 0,
    max_attempts    INT          NOT NULL DEFAULT 5,
    next_retry_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    last_error      TEXT,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    processed_at    TIMESTAMP
);

-- OutboxProcessor queries: status=PENDING AND next_retry_at <= NOW()
CREATE INDEX idx_outbox_pending ON superops_sync_outbox (status, next_retry_at)
    WHERE status IN ('PENDING', 'PROCESSING');

CREATE INDEX idx_outbox_ticket ON superops_sync_outbox (ticket_id);
