ALTER TABLE trader_checks ADD COLUMN IF NOT EXISTS check_type text NOT NULL DEFAULT 'full';
ALTER TABLE trader_checks ADD COLUMN IF NOT EXISTS visual_check_notes text;
