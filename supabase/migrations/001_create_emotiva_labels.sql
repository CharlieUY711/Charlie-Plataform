-- Create emotiva_labels table
CREATE TABLE IF NOT EXISTS emotiva_labels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(8) UNIQUE NOT NULL,
  sender_name VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255) NOT NULL,
  recipient_phone_hash VARCHAR(64), -- SHA256 hash
  message_encrypted TEXT NOT NULL,
  tier VARCHAR(20) NOT NULL CHECK (tier IN ('basic', 'plus', 'premium')),
  status VARCHAR(20) NOT NULL DEFAULT 'in_transit' CHECK (status IN ('in_transit', 'delivered', 'opened', 'expired')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  delivered_at TIMESTAMP WITH TIME ZONE,
  opened_at TIMESTAMP WITH TIME ZONE,
  city VARCHAR(255),
  scan_attempts JSONB DEFAULT '[]'::jsonb,
  sender_email VARCHAR(255)
);

-- Create index on token for fast lookups
CREATE INDEX IF NOT EXISTS idx_emotiva_labels_token ON emotiva_labels(token);

-- Create index on status for filtering
CREATE INDEX IF NOT EXISTS idx_emotiva_labels_status ON emotiva_labels(status);

-- Create index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_emotiva_labels_created_at ON emotiva_labels(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE emotiva_labels ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access by token (for scanning)
CREATE POLICY "Public read by token" ON emotiva_labels
  FOR SELECT
  USING (true);

-- Policy: Allow authenticated users to insert (create labels)
-- Note: Adjust this based on your auth setup
CREATE POLICY "Authenticated users can create labels" ON emotiva_labels
  FOR INSERT
  WITH CHECK (true); -- Change to auth.uid() IS NOT NULL if using Supabase Auth

-- Policy: Allow updates (for status changes, scan attempts)
CREATE POLICY "Allow status updates" ON emotiva_labels
  FOR UPDATE
  USING (true); -- In production, you might want to restrict this

COMMENT ON TABLE emotiva_labels IS 'Stores Emotiva QR labels with encrypted messages';
COMMENT ON COLUMN emotiva_labels.token IS 'Unique 8-character token for public access';
COMMENT ON COLUMN emotiva_labels.recipient_phone_hash IS 'SHA256 hash of recipient phone number for verification';
COMMENT ON COLUMN emotiva_labels.message_encrypted IS 'AES encrypted private message';
COMMENT ON COLUMN emotiva_labels.scan_attempts IS 'JSON array of scan attempts with timestamps and metadata';
