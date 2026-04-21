import type pg from "pg";

export async function ensurePlannerTables(pool: pg.Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS market_planner_weeks (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
        year INTEGER NOT NULL,
        week_start TEXT NOT NULL,
        week_end TEXT NOT NULL,
        external_events TEXT DEFAULT '',
        market_events TEXT DEFAULT '',
        notes1 TEXT DEFAULT '',
        notes2 TEXT DEFAULT '',
        not_trading TEXT DEFAULT '',
        custom_column_data JSONB DEFAULT '{}'::jsonb
      );
      CREATE INDEX IF NOT EXISTS market_planner_weeks_category_year_idx ON market_planner_weeks(category_id, year);
      CREATE UNIQUE INDEX IF NOT EXISTS market_planner_weeks_category_week_idx ON market_planner_weeks(category_id, week_start);

      CREATE TABLE IF NOT EXISTS market_planner_settings (
        id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
        category_id VARCHAR NOT NULL REFERENCES market_categories(id) ON DELETE CASCADE,
        guest_column_count INTEGER NOT NULL DEFAULT 1,
        custom_columns JSONB DEFAULT '[]'::jsonb
      );
      CREATE UNIQUE INDEX IF NOT EXISTS market_planner_settings_category_idx ON market_planner_settings(category_id);
    `);

    const colCheck = await client.query(`
      SELECT column_name, data_type FROM information_schema.columns
      WHERE table_name = 'market_planner_weeks'
      AND column_name IN ('not_trading', 'guest_spots', 'custom_column_data')
    `);
    const cols = colCheck.rows.reduce((acc: Record<string, string>, r: { column_name: string; data_type: string }) => {
      acc[r.column_name] = r.data_type;
      return acc;
    }, {});

    if (cols['not_trading'] === 'boolean') {
      await client.query(`ALTER TABLE market_planner_weeks ALTER COLUMN not_trading TYPE TEXT USING CASE WHEN not_trading THEN 'Not trading' ELSE '' END`);
      await client.query(`ALTER TABLE market_planner_weeks ALTER COLUMN not_trading SET DEFAULT ''`);
    }

    if (!cols['custom_column_data']) {
      await client.query(`ALTER TABLE market_planner_weeks ADD COLUMN IF NOT EXISTS custom_column_data JSONB DEFAULT '{}'::jsonb`);
    }

    if (cols['guest_spots']) {
      await client.query(`ALTER TABLE market_planner_weeks DROP COLUMN IF EXISTS guest_spots`);
    }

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
