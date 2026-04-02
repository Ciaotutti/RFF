-- Add check_date column as nullable first
ALTER TABLE "market_checklists" ADD COLUMN "check_date" text;

-- Backfill existing rows with the market's start date (or current date as fallback)
UPDATE "market_checklists"
SET "check_date" = COALESCE(
  (SELECT "date" FROM "markets" WHERE "markets"."id" = "market_checklists"."market_id"),
  to_char(CURRENT_DATE, 'YYYY-MM-DD')
);

-- Set column to NOT NULL
ALTER TABLE "market_checklists" ALTER COLUMN "check_date" SET NOT NULL;

-- Remove duplicate rows that would violate the unique constraint
-- Keep the most recently completed row for each (market_id, type, check_date)
DELETE FROM "market_checklists"
WHERE "id" IN (
  SELECT "id" FROM (
    SELECT "id",
      ROW_NUMBER() OVER (
        PARTITION BY "market_id", "type", "check_date"
        ORDER BY "completed_at" DESC NULLS LAST, "id" ASC
      ) AS rn
    FROM "market_checklists"
  ) ranked
  WHERE rn > 1
);

-- Create the unique index
CREATE UNIQUE INDEX "market_checklists_market_type_date_idx" ON "market_checklists" ("market_id", "type", "check_date");
