-- Alter chat_sessions table: change id from SERIAL to BIGSERIAL
-- Note: SERIAL is actually INTEGER with auto-increment, BIGSERIAL is BIGINT with auto-increment
-- We need to alter the column type while preserving data

-- Alter chat_sessions id column
ALTER TABLE chat_sessions ALTER COLUMN id TYPE BIGINT;

-- Alter chat_messages id column  
ALTER TABLE chat_messages ALTER COLUMN id TYPE BIGINT;

-- Ensure sequences are using BIGINT
ALTER SEQUENCE IF EXISTS chat_sessions_id_seq AS BIGINT MAXVALUE 9223372036854775807;
ALTER SEQUENCE IF EXISTS chat_messages_id_seq AS BIGINT MAXVALUE 9223372036854775807;
