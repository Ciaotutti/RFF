import type { PoolClient } from "pg";
import { pool } from "../db";
import { encryptWifiPassword, decryptWifiPassword } from "../utils/wifiEncryption";

const ENCRYPTION_PREFIX = "enc:v1:";

/**
 * Adds the new columns required by Task #226:
 *   - market_categories: wifi_name, wifi_password, waste_facilities, water_facilities, loading_bays
 *   - markets: series_id (+ index)
 *
 * Also runs an idempotent backfill:
 *   - series_id is stamped on events that were clearly created together. Heuristic:
 *     same category_id + same name + same start_time + same end_time + same capacity, with
 *     created_at within 60 seconds of one another. This corresponds to events created in a
 *     single "Repeat" / "Create Series" call. Older isolated events get no series_id.
 *   - For each venue-level field (wifi_name, wifi_password, waste_facilities, water_facilities,
 *     loading_bays): per category, if every event has the same non-null value (or all null),
 *     promote that single value to the category and clear it on every event under the category.
 *     Otherwise the value stays on the events as a per-event override and the category default
 *     is left null. No information is lost.
 */
export async function migrateSeriesAndVenueFields(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`ALTER TABLE market_categories ADD COLUMN IF NOT EXISTS wifi_name text`);
    await client.query(`ALTER TABLE market_categories ADD COLUMN IF NOT EXISTS wifi_password text`);
    await client.query(`ALTER TABLE market_categories ADD COLUMN IF NOT EXISTS waste_facilities text`);
    await client.query(`ALTER TABLE market_categories ADD COLUMN IF NOT EXISTS water_facilities text`);
    await client.query(`ALTER TABLE market_categories ADD COLUMN IF NOT EXISTS loading_bays text`);
    await client.query(`ALTER TABLE markets ADD COLUMN IF NOT EXISTS series_id varchar`);
    await client.query(`CREATE INDEX IF NOT EXISTS markets_series_id_idx ON markets (series_id)`);

    await backfillSeriesIds(client);
    await backfillVenueFields(client);
    await encryptCategoryWifiPasswords(client);
  } finally {
    client.release();
  }
}

async function backfillSeriesIds(client: PoolClient): Promise<void> {
  // Group events by (category_id, name, start_time, end_time, capacity) and bucket
  // events whose created_at is within 60s of each other into the same series.
  const result = await client.query(
    `SELECT id, category_id, name, start_time, end_time, capacity, created_at
       FROM markets
      WHERE series_id IS NULL
        AND category_id IS NOT NULL
      ORDER BY category_id, name, start_time, end_time, capacity, created_at`
  );
  if (result.rows.length === 0) return;

  type Row = {
    id: string;
    category_id: string;
    name: string;
    start_time: string;
    end_time: string;
    capacity: string;
    created_at: Date;
  };
  const rows: Row[] = result.rows;

  let stamped = 0;
  let i = 0;
  while (i < rows.length) {
    const head = rows[i];
    const bucket: Row[] = [head];
    let j = i + 1;
    while (j < rows.length) {
      const next = rows[j];
      if (
        next.category_id !== head.category_id ||
        next.name !== head.name ||
        next.start_time !== head.start_time ||
        next.end_time !== head.end_time ||
        next.capacity !== head.capacity
      ) break;
      const last = bucket[bucket.length - 1];
      if (Math.abs(next.created_at.getTime() - last.created_at.getTime()) > 60_000) break;
      bucket.push(next);
      j++;
    }
    if (bucket.length > 1) {
      // Generate one shared id for the bucket
      const idResult = await client.query(`SELECT gen_random_uuid()::text AS id`);
      const seriesId = idResult.rows[0].id;
      const ids = bucket.map(b => b.id);
      await client.query(
        `UPDATE markets SET series_id = $1 WHERE id = ANY($2::varchar[])`,
        [seriesId, ids]
      );
      stamped += bucket.length;
    }
    i = j;
  }
  if (stamped > 0) {
    console.log(`[migration] Stamped series_id on ${stamped} existing event(s)`);
  }
}

const VENUE_FIELDS = [
  "wifi_name",
  "wifi_password",
  "waste_facilities",
  "water_facilities",
  "loading_bays",
] as const;

/**
 * Promote a venue-level field from events to the category only when EVERY event
 * in the category has the same non-null, non-empty value. If any event is null,
 * empty, or differs, leave the field as-is (per-event overrides; category null).
 * This guarantees no event silently inherits a value it didn't previously have.
 *
 * For wifi_password specifically, ciphertexts differ even when plaintexts match
 * (random IV in aes-256-gcm), so we decrypt before comparing and re-encrypt the
 * promoted value once at the category level.
 */
async function backfillVenueFields(client: PoolClient): Promise<void> {
  const cats = await client.query<{ id: string }>(`SELECT id FROM market_categories`);
  for (const cat of cats.rows) {
    const catId = cat.id;
    for (const field of VENUE_FIELDS) {
      // Skip if the category already has a value (already migrated).
      const catRow = await client.query<{ v: string | null }>(
        `SELECT ${field} AS v FROM market_categories WHERE id = $1`,
        [catId]
      );
      const existing = catRow.rows[0]?.v;
      if (existing !== null && existing !== undefined && existing !== "") continue;

      // Pull every event's raw value. We intentionally include nulls so we can
      // refuse to promote when any event lacks a value.
      const eventRows = await client.query<{ id: string; v: string | null }>(
        `SELECT id, ${field} AS v FROM markets WHERE category_id = $1`,
        [catId]
      );
      if (eventRows.rows.length === 0) continue;

      // Normalise each event value for equality comparison. For wifi_password,
      // decrypt to plaintext; everything else compares directly.
      const normalised: (string | null)[] = eventRows.rows.map(r => {
        const raw = r.v;
        if (raw === null || raw === "") return null;
        if (field === "wifi_password") {
          try { return decryptWifiPassword(raw); } catch { return null; }
        }
        return raw;
      });

      // Refuse to promote if any event is missing a value.
      if (normalised.some(v => v === null)) continue;
      // Refuse to promote if events disagree.
      const first = normalised[0]!;
      if (!normalised.every(v => v === first)) continue;

      const promotedValue = field === "wifi_password" ? encryptWifiPassword(first) : first;
      await client.query(
        `UPDATE market_categories SET ${field} = $1 WHERE id = $2`,
        [promotedValue, catId]
      );
      await client.query(
        `UPDATE markets SET ${field} = NULL WHERE category_id = $1`,
        [catId]
      );
    }
  }
}

async function encryptCategoryWifiPasswords(client: PoolClient): Promise<void> {
  const result = await client.query(
    `SELECT id, wifi_password FROM market_categories WHERE wifi_password IS NOT NULL AND wifi_password != ''`
  );
  let encrypted = 0;
  for (const row of result.rows) {
    if (row.wifi_password.startsWith(ENCRYPTION_PREFIX)) continue;
    const enc = encryptWifiPassword(row.wifi_password);
    await client.query(
      `UPDATE market_categories SET wifi_password = $1 WHERE id = $2`,
      [enc, row.id]
    );
    encrypted++;
  }
  if (encrypted > 0) {
    console.log(`[migration] Encrypted ${encrypted} category WiFi password(s)`);
  }
}
