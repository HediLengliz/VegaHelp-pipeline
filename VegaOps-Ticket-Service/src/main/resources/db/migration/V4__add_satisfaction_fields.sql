-- Add satisfaction survey fields to tickets table
ALTER TABLE tickets ADD COLUMN satisfaction_rating INTEGER;
ALTER TABLE tickets ADD COLUMN satisfaction_comment TEXT;
ALTER TABLE tickets ADD COLUMN satisfaction_survey_sent BOOLEAN DEFAULT FALSE;
