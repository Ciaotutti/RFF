CREATE TABLE IF NOT EXISTS gear_requests (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_by VARCHAR REFERENCES staff_members(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  fulfilled_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS gear_requests_market_id_idx ON gear_requests(market_id);
