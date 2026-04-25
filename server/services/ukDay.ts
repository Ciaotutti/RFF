/**
 * Helpers for working with Europe/London (UK) calendar days.
 *
 * The daily summary feature treats each report date as a UK calendar day
 * (00:00 → next-day 00:00 Europe/London), which automatically tracks
 * BST/GMT transitions. On the spring-forward day the day is only 23 h
 * long; on the autumn-back day it is 25 h long. This module computes the
 * UTC bounds for both boundaries independently so those edge cases are
 * handled correctly.
 */

const ukDateTimeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

interface WallClock {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number; // 0-23
  minute: number;
  second: number;
}

function getUkWallClock(d: Date): WallClock {
  const parts = ukDateTimeFormat.formatToParts(d);
  const obj: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== "literal") obj[p.type] = parseInt(p.value, 10);
  }
  // Intl can emit hour="24" at the day boundary in some engines; normalise.
  const hour = obj.hour === 24 ? 0 : obj.hour;
  return {
    year: obj.year,
    month: obj.month,
    day: obj.day,
    hour,
    minute: obj.minute,
    second: obj.second,
  };
}

function getUkOffsetMs(d: Date): number {
  const w = getUkWallClock(d);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
  return asUtc - d.getTime();
}

/**
 * Returns the UTC instant whose Europe/London wall-clock representation is
 * `YYYY-MM-DD 00:00:00`. Iteratively converges (≤ 2 iterations) so it
 * remains correct across DST transitions.
 */
function ukMidnightUtc(year: number, month: number, day: number): number {
  // Initial guess: pretend the offset is zero (UTC midnight on that date).
  let utc = Date.UTC(year, month - 1, day, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const offset = getUkOffsetMs(new Date(utc));
    const candidate = Date.UTC(year, month - 1, day, 0, 0, 0) - offset;
    if (candidate === utc) return utc;
    utc = candidate;
  }
  return utc;
}

/**
 * Returns the UTC instants for [00:00 of `dateStr`, 00:00 of next day) in
 * Europe/London. Both boundaries are computed independently so spring-
 * forward (23 h) and autumn-back (25 h) days are handled correctly.
 */
export function getUkDayRangeUtc(dateStr: string): { start: Date; end: Date } {
  const year = parseInt(dateStr.slice(0, 4), 10);
  const month = parseInt(dateStr.slice(5, 7), 10);
  const day = parseInt(dateStr.slice(8, 10), 10);

  const startMs = ukMidnightUtc(year, month, day);
  // Add a generous 26 h to land safely inside the next UK calendar day,
  // then snap to that day's midnight. Works for 23 h / 24 h / 25 h days.
  const probeNext = new Date(startMs + 26 * 60 * 60 * 1000);
  const nextWall = getUkWallClock(probeNext);
  const endMs = ukMidnightUtc(nextWall.year, nextWall.month, nextWall.day);

  return { start: new Date(startMs), end: new Date(endMs) };
}

/**
 * True iff `d` falls within the Europe/London calendar day `dateStr`
 * (YYYY-MM-DD). Returns false for null/undefined/invalid inputs.
 */
export function isWithinUkDay(d: Date | string | null | undefined, dateStr: string): boolean {
  if (!d) return false;
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt.getTime())) return false;
  const { start, end } = getUkDayRangeUtc(dateStr);
  return dt >= start && dt < end;
}
