import type pg from "pg";

export async function ensurePlannerTables(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS market_planner_settings (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
        guest_column_count INTEGER NOT NULL DEFAULT 1,
        custom_columns JSONB DEFAULT '[]'::jsonb
      );
      CREATE UNIQUE INDEX IF NOT EXISTS market_planner_settings_category_idx ON market_planner_settings(category_id);
    `);

    await client.query(`DROP TABLE IF EXISTS market_planner_weeks`);

    const settingsColCheck = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'market_planner_settings' AND column_name = 'custom_columns'
    `);
    if (settingsColCheck.rows.length === 0) {
      await client.query(`ALTER TABLE market_planner_settings ADD COLUMN IF NOT EXISTS custom_columns JSONB DEFAULT '[]'::jsonb`);
    }
    await client.query(`
      CREATE TABLE IF NOT EXISTS market_planner_days (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
        year INTEGER NOT NULL,
        date TEXT NOT NULL,
        external_events TEXT DEFAULT '',
        market_events TEXT DEFAULT '',
        notes1 TEXT DEFAULT '',
        notes2 TEXT DEFAULT '',
        not_trading TEXT DEFAULT '',
        ll1 TEXT DEFAULT '',
        ll2 TEXT DEFAULT '',
        custom_column_data JSONB DEFAULT '{}'::jsonb
      );
      CREATE INDEX IF NOT EXISTS market_planner_days_category_year_idx ON market_planner_days(category_id, year);
      CREATE UNIQUE INDEX IF NOT EXISTS market_planner_days_category_date_idx ON market_planner_days(category_id, date);
      ALTER TABLE market_planner_days ADD COLUMN IF NOT EXISTS ll1 TEXT DEFAULT '';
      ALTER TABLE market_planner_days ADD COLUMN IF NOT EXISTS ll2 TEXT DEFAULT '';
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS market_planner_notes (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
        year INTEGER NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL DEFAULT '',
        created_by TEXT,
        updated_by TEXT,
        created_at TIMESTAMP NOT NULL DEFAULT now(),
        updated_at TIMESTAMP NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS market_planner_notes_category_year_idx ON market_planner_notes(category_id, year);
    `);
  } finally {
    client.release();
  }
}
