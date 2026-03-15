-- Add Overall Quality and Produce rating columns to scorecard_feedback
-- Applied via drizzle-kit push --force
ALTER TABLE scorecard_feedback ADD COLUMN IF NOT EXISTS overall_quality_rating integer;
ALTER TABLE scorecard_feedback ADD COLUMN IF NOT EXISTS produce_rating integer;
