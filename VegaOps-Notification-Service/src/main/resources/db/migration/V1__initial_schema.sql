-- Notification Service Initial Schema

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    type VARCHAR(20) NOT NULL CHECK (type IN ('EMAIL', 'SMS', 'PUSH', 'IN_APP')),
    recipient VARCHAR(255) NOT NULL,
    subject VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'RETRYING', 'CANCELLED', 'SCHEDULED')),

    -- Event metadata
    event_type VARCHAR(100),
    event_source VARCHAR(100),
    user_id VARCHAR(100),
    reference_id VARCHAR(100),
    reference_type VARCHAR(50),

    -- Retry logic
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    error_message TEXT,

    -- Timestamps
    sent_at TIMESTAMP,
    scheduled_for TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Template data
    template_name VARCHAR(100),
    template_data TEXT
);

-- Create indexes for better query performance
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_recipient ON notifications(recipient);
CREATE INDEX idx_notifications_event_type ON notifications(event_type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_scheduled_for ON notifications(scheduled_for);
CREATE INDEX idx_notifications_reference ON notifications(reference_type, reference_id);

-- Create composite index for retry logic
CREATE INDEX idx_notifications_retry ON notifications(status, retry_count) WHERE status = 'RETRYING';

-- Create composite index for user notifications
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER notifications_updated_at_trigger
BEFORE UPDATE ON notifications
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Comments
COMMENT ON TABLE notifications IS 'Centralized notification storage for all notification types';
COMMENT ON COLUMN notifications.type IS 'Notification delivery method: EMAIL, SMS, PUSH, IN_APP';
COMMENT ON COLUMN notifications.status IS 'Current status of the notification';
COMMENT ON COLUMN notifications.event_type IS 'Type of event that triggered this notification';
COMMENT ON COLUMN notifications.event_source IS 'Source service or Kafka topic';
COMMENT ON COLUMN notifications.reference_id IS 'ID of the related entity (ticket ID, user ID, etc.)';
COMMENT ON COLUMN notifications.reference_type IS 'Type of reference (TICKET, USER, ASSET, etc.)';
COMMENT ON COLUMN notifications.template_name IS 'Thymeleaf template name for email rendering';
COMMENT ON COLUMN notifications.template_data IS 'JSON data for template rendering';
