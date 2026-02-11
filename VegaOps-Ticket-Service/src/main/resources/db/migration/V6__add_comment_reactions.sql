-- Migration: Add comment reactions table for emoji reactions feature
-- This table stores emoji reactions (like 👍, ❤️, etc.) on ticket comments

CREATE TABLE IF NOT EXISTS ticket_comment_reactions (
    comment_id UUID NOT NULL,
    emoji VARCHAR(50) NOT NULL,
    count INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (comment_id, emoji),
    FOREIGN KEY (comment_id) REFERENCES ticket_comments(id) ON DELETE CASCADE
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment_id ON ticket_comment_reactions(comment_id);

-- Add comment for documentation
COMMENT ON TABLE ticket_comment_reactions IS 'Stores emoji reactions on ticket comments';
COMMENT ON COLUMN ticket_comment_reactions.comment_id IS 'Reference to the ticket comment';
COMMENT ON COLUMN ticket_comment_reactions.emoji IS 'The emoji character (e.g., 👍, ❤️, 😄)';
COMMENT ON COLUMN ticket_comment_reactions.count IS 'Number of times this emoji was reacted';
