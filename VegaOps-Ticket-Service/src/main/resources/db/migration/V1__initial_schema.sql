-- ═══════════════════════════════════════════════════════════════════
-- TICKETS TABLE
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE tickets (
                         id UUID PRIMARY KEY,
                         ticket_number VARCHAR(20) UNIQUE NOT NULL,
                         subject VARCHAR(500) NOT NULL,
                         description TEXT,
                         status VARCHAR(30) NOT NULL,
                         priority VARCHAR(20) NOT NULL,
                         category VARCHAR(30) NOT NULL,
                         source VARCHAR(30) NOT NULL,

    -- Requester
                         requester_id VARCHAR(100) NOT NULL,
                         requester_name VARCHAR(255) NOT NULL,
                         requester_email VARCHAR(255),
                         requester_department VARCHAR(100),
                         requester_phone VARCHAR(50),
                         requester_location VARCHAR(255),

    -- Assignment
                         assignee_id VARCHAR(100),
                         assignee_name VARCHAR(255),
                         assignee_email VARCHAR(255),
                         team_id VARCHAR(100),
                         team_name VARCHAR(255),

    -- SLA
                         sla_response_deadline TIMESTAMP,
                         sla_resolution_deadline TIMESTAMP,
                         sla_response_breached BOOLEAN DEFAULT FALSE,
                         sla_resolution_breached BOOLEAN DEFAULT FALSE,
                         first_response_at TIMESTAMP,
                         resolved_at TIMESTAMP,
                         closed_at TIMESTAMP,

    -- Resolution
                         resolution TEXT,
                         resolution_code VARCHAR(100),
                         root_cause VARCHAR(255),

    -- Related
                         asset_id VARCHAR(100),
                         asset_name VARCHAR(255),
                         related_ticket_id VARCHAR(100),
                         parent_ticket_id VARCHAR(100),

    -- Escalation
                         escalation_level INTEGER DEFAULT 0,
                         last_escalated_at TIMESTAMP,
                         escalated_to VARCHAR(255),

    -- Custom
                         custom_fields TEXT,

    -- Audit
                         created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                         created_by VARCHAR(100),
                         updated_by VARCHAR(100)
);

-- Indexes
CREATE INDEX idx_ticket_number ON tickets(ticket_number);
CREATE INDEX idx_ticket_status ON tickets(status);
CREATE INDEX idx_ticket_priority ON tickets(priority);
CREATE INDEX idx_ticket_category ON tickets(category);
CREATE INDEX idx_ticket_assignee ON tickets(assignee_id);
CREATE INDEX idx_ticket_requester ON tickets(requester_id);
CREATE INDEX idx_ticket_team ON tickets(team_id);
CREATE INDEX idx_ticket_created ON tickets(created_at);
CREATE INDEX idx_ticket_sla_response ON tickets(sla_response_deadline) WHERE sla_response_breached = FALSE;
CREATE INDEX idx_ticket_sla_resolution ON tickets(sla_resolution_deadline) WHERE sla_resolution_breached = FALSE;

-- Full text search
CREATE INDEX idx_ticket_search ON tickets USING gin(to_tsvector('english', subject || ' ' || COALESCE(description, '')));

-- ═══════════════════════════════════════════════════════════════════
-- TICKET TAGS
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE ticket_tags (
                             ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
                             tag VARCHAR(50) NOT NULL,
                             PRIMARY KEY (ticket_id, tag)
);

CREATE INDEX idx_ticket_tags_tag ON ticket_tags(tag);

-- ═══════════════════════════════════════════════════════════════════
-- TICKET COMMENTS
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE ticket_comments (
                                 id UUID PRIMARY KEY,
                                 ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
                                 content TEXT NOT NULL,
                                 author_id VARCHAR(100) NOT NULL,
                                 author_name VARCHAR(255) NOT NULL,
                                 author_email VARCHAR(255),
                                 author_role VARCHAR(50),
                                 is_public BOOLEAN DEFAULT TRUE,
                                 email_message_id VARCHAR(255),
                                 in_reply_to VARCHAR(255),
                                 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                 edited_at TIMESTAMP
);

CREATE INDEX idx_comment_ticket ON ticket_comments(ticket_id);
CREATE INDEX idx_comment_author ON ticket_comments(author_id);
CREATE INDEX idx_comment_created ON ticket_comments(created_at);

-- ═══════════════════════════════════════════════════════════════════
-- TICKET ATTACHMENTS
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE ticket_attachments (
                                    id UUID PRIMARY KEY,
                                    ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
                                    file_name VARCHAR(255) NOT NULL,
                                    original_file_name VARCHAR(255) NOT NULL,
                                    content_type VARCHAR(100) NOT NULL,
                                    file_size BIGINT NOT NULL,
                                    storage_path VARCHAR(500) NOT NULL,
                                    storage_type VARCHAR(100),
                                    checksum VARCHAR(64),
                                    uploaded_by_id VARCHAR(100),
                                    uploaded_by_name VARCHAR(255),
                                    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_attachment_ticket ON ticket_attachments(ticket_id);

-- ═══════════════════════════════════════════════════════════════════
-- TICKET HISTORY
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE ticket_history (
                                id UUID PRIMARY KEY,
                                ticket_id UUID NOT NULL,
                                ticket_number VARCHAR(20) NOT NULL,
                                action VARCHAR(50) NOT NULL,
                                field VARCHAR(100) NOT NULL,
                                old_value TEXT,
                                new_value TEXT,
                                performed_by_id VARCHAR(100) NOT NULL,
                                performed_by_name VARCHAR(255) NOT NULL,
                                performed_by_role VARCHAR(50),
                                ip_address VARCHAR(45),
                                description TEXT,
                                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_history_ticket ON ticket_history(ticket_id);
CREATE INDEX idx_history_created ON ticket_history(created_at);
CREATE INDEX idx_history_action ON ticket_history(action);

-- ═══════════════════════════════════════════════════════════════════
-- SLA POLICIES
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE sla_policies (
                              id UUID PRIMARY KEY,
                              name VARCHAR(100) UNIQUE NOT NULL,
                              description VARCHAR(500),
                              priority VARCHAR(20) NOT NULL,
                              response_time_minutes INTEGER NOT NULL,
                              resolution_time_minutes INTEGER NOT NULL,
                              escalation_time_minutes INTEGER,
                              business_hours_only BOOLEAN DEFAULT TRUE,
                              enabled BOOLEAN DEFAULT TRUE,
                              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              created_by VARCHAR(100)
);

CREATE INDEX idx_sla_priority ON sla_policies(priority);
CREATE INDEX idx_sla_enabled ON sla_policies(enabled);