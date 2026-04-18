import { storage } from "../storage";
import { io, log } from "../index";
import type { Market, InsertDailySummary } from "@shared/schema";
import { computeDailySummaryAggregates } from "./dailySummaryAggregator";

const AUTO_SUBMIT_LABEL = "Auto-submitted (midnight)";

function getUkOffsetMs(d: Date): number {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(d);
  const obj: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") obj[p.type] = parseInt(p.value, 10);
  }
  const hour = obj.hour === 24 ? 0 : obj.hour;
  const asUtc = Date.UTC(obj.year, obj.month - 1, obj.day, hour, obj.minute, obj.second);
  return asUtc - d.getTime();
}

function formatUkDateString(ukWallMs: number): string {
  const d = new Date(ukWallMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getYesterdayUkDateString(now: Date = new Date()): string {
  const offset = getUkOffsetMs(now);
  const ukNowMs = now.getTime() + offset;
  return formatUkDateString(ukNowMs - 24 * 60 * 60 * 1000);
}

function msUntilNextUkTime(hour: number, minute: number, now: Date = new Date()): number {
  const offset = getUkOffsetMs(now);
  const ukNowMs = now.getTime() + offset;
  const ukNow = new Date(ukNowMs);
  const y = ukNow.getUTCFullYear();
  const m = ukNow.getUTCMonth();
  const d = ukNow.getUTCDate();
  let targetUkMs = Date.UTC(y, m, d, hour, minute, 0);
  if (targetUkMs <= ukNowMs) {
    targetUkMs = Date.UTC(y, m, d + 1, hour, minute, 0);
  }
  let targetUtc = targetUkMs - offset;
  const targetOffset = getUkOffsetMs(new Date(targetUtc));
  targetUtc = targetUkMs - targetOffset;
  return Math.max(targetUtc - now.getTime(), 1000);
}

function isMarketActiveOnDate(market: Market, dateStr: string): boolean {
  if (market.status === "cancelled") return false;
  const start = market.date;
  const end = market.endDate || market.date;
  return start <= dateStr && dateStr <= end;
}

interface ProcessResult {
  status: "created" | "updated" | "skipped" | "error";
  reason?: string;
}

async function processMarket(market: Market, dateStr: string): Promise<ProcessResult> {
  const existing = await storage.getDailySummaryByMarketId(market.id, dateStr);

  // Submission state contract:
  //   - existing with submittedAt set AND submittedBy is not the auto-submit
  //     label  → manager-submitted, leave untouched.
  //   - existing with submittedBy === AUTO_SUBMIT_LABEL → already
  //     auto-submitted today, skip to stay idempotent.
  //   - existing with no submittedAt → draft; fill in aggregates and submit,
  //     preserving manager-entered qualitative fields.
  //   - no existing record → create and submit.
  if (existing && existing.submittedAt && existing.submittedBy !== AUTO_SUBMIT_LABEL) {
    return {
      status: "skipped",
      reason: `already submitted by ${existing.submittedBy ?? "manager"}`,
    };
  }

  if (existing && existing.submittedBy === AUTO_SUBMIT_LABEL) {
    return { status: "skipped", reason: "already auto-submitted" };
  }

  const aggregates = await computeDailySummaryAggregates(market, dateStr);
  const submittedAt = new Date();

  if (existing) {
    // Preserve qualitative fields the manager may have entered
    // (highlights, issues, managerNotes, weatherConditions, temperature)
    // by not including them in the update payload.
    await storage.updateDailySummary(existing.id, {
      ...aggregates,
      submittedBy: AUTO_SUBMIT_LABEL,
      submittedAt,
    });
    io.to(`market_${market.id}`).to("staff").emit("daily-summary:updated", { marketId: market.id });
    return { status: "updated" };
  }

  const createPayload: InsertDailySummary = {
    marketId: market.id,
    summaryDate: dateStr,
    ...aggregates,
    highlights: JSON.stringify([]),
    issues: JSON.stringify([]),
    managerNotes: null,
    weatherConditions: null,
    temperature: null,
    submittedBy: AUTO_SUBMIT_LABEL,
  };
  await storage.createDailySummary(createPayload);
  io.to(`market_${market.id}`).to("staff").emit("daily-summary:created", { marketId: market.id });
  return { status: "created" };
}

export async function runDailySummaryAutoSubmit(now: Date = new Date()): Promise<void> {
  const dateStr = getYesterdayUkDateString(now);
  log(`Running daily summary auto-submit for ${dateStr} (UK)`, "scheduler");

  let markets: Market[] = [];
  try {
    markets = await storage.getAllMarkets();
  } catch (err) {
    log(`Failed to load markets for auto-submit: ${err}`, "scheduler");
    return;
  }

  const candidates = markets.filter((m) => isMarketActiveOnDate(m, dateStr));
  log(`Auto-submit: ${candidates.length} market(s) active on ${dateStr}`, "scheduler");

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const market of candidates) {
    try {
      const result = await processMarket(market, dateStr);
      if (result.status === "created") {
        created++;
        log(`Auto-submit created summary for "${market.name}" (${market.id}) on ${dateStr}`, "scheduler");
      } else if (result.status === "updated") {
        updated++;
        log(`Auto-submit updated draft summary for "${market.name}" (${market.id}) on ${dateStr}`, "scheduler");
      } else if (result.status === "skipped") {
        skipped++;
        log(`Auto-submit skipped "${market.name}" (${market.id}) on ${dateStr}: ${result.reason}`, "scheduler");
      }
    } catch (err) {
      errors++;
      log(`Auto-submit error for "${market.name}" (${market.id}) on ${dateStr}: ${err}`, "scheduler");
    }
  }

  log(
    `Auto-submit complete for ${dateStr}: ${created} created, ${updated} updated, ${skipped} skipped, ${errors} error(s)`,
    "scheduler",
  );
}

let schedulerTimeout: NodeJS.Timeout | null = null;
let stopped = false;

function scheduleNextRun(): void {
  if (stopped) return;
  const delayMs = msUntilNextUkTime(0, 5);
  const minutes = Math.round(delayMs / 60000);
  log(`Next daily summary auto-submit scheduled in ~${minutes} minute(s) (00:05 Europe/London)`, "scheduler");
  schedulerTimeout = setTimeout(async () => {
    try {
      await runDailySummaryAutoSubmit();
    } catch (err) {
      log(`Daily summary auto-submit run failed: ${err}`, "scheduler");
    } finally {
      scheduleNextRun();
    }
  }, delayMs);
}

export function startDailySummaryAutoSubmitScheduler(): void {
  stopped = false;
  scheduleNextRun();
  log("Daily summary auto-submit scheduler started (runs daily at 00:05 Europe/London)", "scheduler");
}

export function stopDailySummaryAutoSubmitScheduler(): void {
  stopped = true;
  if (schedulerTimeout) {
    clearTimeout(schedulerTimeout);
    schedulerTimeout = null;
    log("Daily summary auto-submit scheduler stopped", "scheduler");
  }
}
