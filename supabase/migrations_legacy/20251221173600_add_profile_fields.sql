-- Add profile fields for identity
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Update RLS policies just in case (optional, but good practice)
-- Usually "users can update own profile" covers this, but we ensure columns are accessible.
