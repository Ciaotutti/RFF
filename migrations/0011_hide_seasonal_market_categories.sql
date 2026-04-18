ALTER TABLE "market_categories" ADD COLUMN IF NOT EXISTS "hide_from_trader_matrix_by_default" boolean DEFAULT false NOT NULL;
