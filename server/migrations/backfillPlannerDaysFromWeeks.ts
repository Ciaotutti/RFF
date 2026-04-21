/**
 * One-time production backfill: copy any organiser-entered content from the
 * legacy `market_planner_weeks` table into the new `market_planner_days`
 * table before the weeks table is dropped by the pending deployment.
 *
 * Original Task #251 backfill rule (replicated here):
 *   - For each weeks row that has any non-empty content field, expand its
 *     text values across every date in [week_start, week_end] inclusive,
 *     constrained to the row's `year`.
 *   - Merge into existing day rows using " | " concatenation so that
 *     organiser-entered day data is never overwritten — only appended to
 *     when the legacy week value is not already a substring of the day value.
 *   - L&L columns (ll1, ll2) did not exist in the legacy weeks table and are
 *     left untouched.
 *
 * Safety:
 *   - Idempotent: re-running with the same source/target produces no further
 *     changes (the substring guard prevents duplicate concatenation).
 *   - Defaults to dry-run. Pass `--commit` to actually write.
 *   - Must be explicitly opted into production by setting
 *     `BACKFILL_PLANNER_ALLOW_PROD=1`. Otherwise the script refuses to run
 *     when DATABASE_URL points anywhere that looks like a production host.
 *
 * Usage:
 *   tsx server/migrations/backfillPlannerDaysFromWeeks.ts            # dry-run
 *   tsx server/migrations/backfillPlannerDaysFromWeeks.ts --commit   # write
 */
import pg from "pg";

type WeekRow = {
  id: string;
  category_id: string;
  year: number;
  week_start: string;
  week_end: string;
  external_events: string | null;
  market_events: string | null;
  notes1: string | null;
  notes2: string | null;
  not_trading: string | null;
  custom_column_data: Record<string, string> | null;
};

type DayRow = {
  id: string;
  external_events: string | null;
  market_events: string | null;
  notes1: string | null;
  notes2: string | null;
  not_trading: string | null;
  custom_column_data: Record<string, string> | null;
};

const TEXT_FIELDS = [
  "external_events",
  "market_events",
  "notes1",
  "notes2",
  "not_trading",
] as const;
type TextField = typeof TEXT_FIELDS[number];

function pad2(n: number) { return n < 10 ? `0${n}` : `${n}`; }
function dateStr(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function parseISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function expandRange(weekStart: string, weekEnd: string, year: number): string[] {
  const start = parseISODate(weekStart);
  const end = parseISODate(weekEnd);
  const out: string[] = [];
  const cur = new Date(start);
  while (cur.getTime() <= end.getTime()) {
    if (cur.getFullYear() === year) out.push(dateStr(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

function mergeText(existing: string | null | undefined, incoming: string | null | undefined): string {
  const e = (existing ?? "").trim();
  const i = (incoming ?? "").trim();
  if (!i) return existing ?? "";
  if (!e) return i;
  // Substring guard makes the merge idempotent.
  if (e.includes(i)) return existing ?? "";
  return `${existing} | ${i}`;
}

function mergeCustom(
  existing: Record<string, string> | null | undefined,
  incoming: Record<string, string> | null | undefined,
): Record<string, string> {
  const out: Record<string, string> = { ...(existing ?? {}) };
  if (!incoming) return out;
  for (const [key, raw] of Object.entries(incoming)) {
    const inc = (raw ?? "").trim();
    if (!inc) continue;
    const cur = (out[key] ?? "").trim();
    if (!cur) { out[key] = inc; continue; }
    if (cur.includes(inc)) continue;
    out[key] = `${out[key]} | ${inc}`;
  }
  return out;
}

function hasContent(w: WeekRow): boolean {
  for (const f of TEXT_FIELDS) {
    if ((w[f] ?? "").trim() !== "") return true;
  }
  const cc = w.custom_column_data;
  if (cc && typeof cc === "object") {
    for (const v of Object.values(cc)) {
      if ((v ?? "").trim() !== "") return true;
    }
  }
  return false;
}

function looksLikeProd(url: string): boolean {
  const u = url.toLowerCase();
  return /prod|production|live/.test(u) || (!u.includes("dev") && !u.includes("localhost"));
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const commit = args.has("--commit");
  const allowProd = process.env.BACKFILL_PLANNER_ALLOW_PROD === "1";

  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL is not set");
    process.exit(1);
  }
  if (commit && !allowProd && looksLikeProd(dbUrl)) {
    console.error(
      "Refusing to --commit against what looks like a production database.\n" +
      "Set BACKFILL_PLANNER_ALLOW_PROD=1 to override (intentional opt-in).",
    );
    process.exit(2);
  }

  const pool = new pg.Pool({ connectionString: dbUrl });
  const client = await pool.connect();
  console.log(`[backfill-planner] mode=${commit ? "COMMIT" : "DRY-RUN"}`);

  try {
    const weeksTable = await client.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name='market_planner_weeks') AS exists`,
    );
    const daysTable = await client.query<{ exists: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_name='market_planner_days') AS exists`,
    );
    if (!weeksTable.rows[0]?.exists) {
      console.log("[backfill-planner] market_planner_weeks does not exist — nothing to do.");
      return;
    }
    if (!daysTable.rows[0]?.exists) {
      console.error(
        "[backfill-planner] market_planner_days does not exist. Run the planner-tables migration first.",
      );
      process.exit(3);
    }

    const { rows: weekRows } = await client.query<WeekRow>(
      `SELECT id, category_id, year, week_start, week_end,
              external_events, market_events, notes1, notes2, not_trading,
              custom_column_data
         FROM market_planner_weeks`,
    );

    const totalWeeks = weekRows.length;
    const weeksWithContent = weekRows.filter(hasContent);
    console.log(
      `[backfill-planner] weeks total=${totalWeeks} withContent=${weeksWithContent.length}`,
    );

    if (weeksWithContent.length === 0) {
      console.log("[backfill-planner] Nothing to backfill. Done.");
      return;
    }

    const pairSummary = new Map<string, { weeks: number; daysWritten: number }>();
    let totalDayWrites = 0;

    if (commit) await client.query("BEGIN");

    for (const w of weeksWithContent) {
      const pairKey = `${w.category_id}|${w.year}`;
      const summary = pairSummary.get(pairKey) ?? { weeks: 0, daysWritten: 0 };
      summary.weeks += 1;

      const dates = expandRange(w.week_start, w.week_end, w.year);

      for (const date of dates) {
        const { rows: existingRows } = await client.query<DayRow>(
          `SELECT id, external_events, market_events, notes1, notes2, not_trading, custom_column_data
             FROM market_planner_days
            WHERE category_id = $1 AND date = $2`,
          [w.category_id, date],
        );
        const existing: DayRow | null = existingRows[0] ?? null;

        const merged = {
          external_events: mergeText(existing?.external_events, w.external_events),
          market_events: mergeText(existing?.market_events, w.market_events),
          notes1: mergeText(existing?.notes1, w.notes1),
          notes2: mergeText(existing?.notes2, w.notes2),
          not_trading: mergeText(existing?.not_trading, w.not_trading),
          custom_column_data: mergeCustom(existing?.custom_column_data, w.custom_column_data),
        };

        const changed =
          merged.external_events !== (existing?.external_events ?? "") ||
          merged.market_events !== (existing?.market_events ?? "") ||
          merged.notes1 !== (existing?.notes1 ?? "") ||
          merged.notes2 !== (existing?.notes2 ?? "") ||
          merged.not_trading !== (existing?.not_trading ?? "") ||
          JSON.stringify(merged.custom_column_data) !== JSON.stringify(existing?.custom_column_data ?? {});

        if (!changed) continue;

        summary.daysWritten += 1;
        totalDayWrites += 1;

        if (!commit) continue;

        if (existing) {
          await client.query(
            `UPDATE market_planner_days
                SET external_events=$1, market_events=$2, notes1=$3, notes2=$4,
                    not_trading=$5, custom_column_data=$6
              WHERE id=$7`,
            [
              merged.external_events, merged.market_events, merged.notes1,
              merged.notes2, merged.not_trading, merged.custom_column_data,
              existing.id,
            ],
          );
        } else {
          await client.query(
            `INSERT INTO market_planner_days
              (category_id, year, date, external_events, market_events,
               notes1, notes2, not_trading, ll1, ll2, custom_column_data)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'','',$9)`,
            [
              w.category_id, w.year, date,
              merged.external_events, merged.market_events,
              merged.notes1, merged.notes2, merged.not_trading,
              merged.custom_column_data,
            ],
          );
        }
      }

      pairSummary.set(pairKey, summary);
    }

    if (commit) await client.query("COMMIT");

    console.log("[backfill-planner] per-pair summary:");
    for (const [key, s] of pairSummary.entries()) {
      console.log(`  ${key}  weeks=${s.weeks}  dayWrites=${s.daysWritten}`);
    }
    console.log(`[backfill-planner] total day writes: ${totalDayWrites}`);
    console.log(`[backfill-planner] mode=${commit ? "COMMIT" : "DRY-RUN"} — done.`);
  } catch (err) {
    if (commit) {
      try { await client.query("ROLLBACK"); } catch { /* noop */ }
    }
    console.error("[backfill-planner] ERROR:", err);
    process.exitCode = 4;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
