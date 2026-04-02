CREATE TABLE IF NOT EXISTS equipment (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'yes',
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS equipment_market_id_idx ON equipment(market_id);
