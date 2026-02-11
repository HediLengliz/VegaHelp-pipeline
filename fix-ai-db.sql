-- Fix AI Service Database Schema
-- Run this against the vegaops_ai database to fix the SERIAL vs BIGSERIAL issue

-- Alter chat_sessions table: change id from INTEGER to BIGINT
ALTER TABLE IF EXISTS chat_sessions ALTER COLUMN id TYPE BIGINT;

-- Alter chat_messages table: change id from INTEGER to BIGINT  
ALTER TABLE IF EXISTS chat_messages ALTER COLUMN id TYPE BIGINT;

-- Update Flyway schema history to reflect the new migration
-- This prevents Flyway from failing on checksum mismatch if V1 was changed
UPDATE flyway_schema_history 
SET checksum = NULL 
WHERE version = '1' AND description = 'Create Chat Tables';

-- Ensure sequences use BIGINT
DO $$
BEGIN
    -- Alter chat_sessions sequence if it exists
    IF EXISTS (SELECT 1 FROM pg_sequences WHERE sequencename = 'chat_sessions_id_seq') THEN
        ALTER SEQUENCE chat_sessions_id_seq AS BIGINT MAXVALUE 9223372036854775807;
    END IF;
    
    -- Alter chat_messages sequence if it exists
    IF EXISTS (SELECT 1 FROM pg_sequences WHERE sequencename = 'chat_messages_id_seq') THEN
        ALTER SEQUENCE chat_messages_id_seq AS BIGINT MAXVALUE 9223372036854775807;
    END IF;
END $$;
