/**
 * Liberal parsers for messy trader-import data.
 *
 * The Excel/Word import flow used to silently drop rows that didn't fit a
 * strict shape. This helper is intentionally permissive: it pulls out the
 * first plausible email/phone from a string that may use ":", spaces,
 * slashes, commas, semicolons, newlines, or "and" as separators, and falls
 * back to flagging the field as "needs review" when nothing usable is
 * present.
 */

const EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const PHONE_CHAR_RE = /[+0-9 ()\-]/;

/**
 * Splits a raw cell value into candidate tokens for phone extraction.
 * Handles the wide variety of separators we've seen in the wild: `;`, `,`,
 * `/`, `:`, `|`, newlines, " and ", " or ". Crucially we do NOT split on
 * plain spaces, because UK phone numbers are routinely written with internal
 * spaces (e.g. "07912 345 678", "+44 7912 345 678", "(020) 7946 0958") and
 * splitting them would leave each fragment too short to validate.
 */
function splitTokens(raw: string): string[] {
  return raw
    .split(/\s*(?:\band\b|\bor\b|[;,/|:\n\r])\s*/gi)
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * UK phone numbers commonly arrive missing their leading 0 — Excel strips
 * it when the cell is numeric, and spreadsheets exported from other systems
 * sometimes deliver the same shape as text. If the value is exactly 10
 * digits and starts with 7, 1, or 2 we restore the leading 0. The 10-digit
 * + 7/1/2 guard keeps any other format (already-prefixed numbers, +44
 * internationals, anything with spaces/punctuation, non-UK shapes) untouched.
 *
 * Exported so the Excel reader can call it column-aware on numeric cells
 * before tokenisation; the same restoration is also applied inside
 * `extractPhones` so text cells get the same treatment.
 */
export function restoreLeadingZeroForNumericPhone(value: string): string {
  if (/^\d{10}$/.test(value) && /^[712]/.test(value)) {
    return "0" + value;
  }
  return value;
}

export interface ExtractedEmails {
  primary: string;
  extras: string[];
  /** True when the raw cell was non-empty but no valid email could be found. */
  needsReview: boolean;
}

/**
 * Pulls the first plausible email out of a raw cell, plus any further valid
 * addresses for the trader's secondary-contacts list. Falls back to
 * needsReview when the cell had content but nothing matched the email shape.
 */
export function extractEmails(raw: string | null | undefined): ExtractedEmails {
  const text = (raw || "").trim();
  if (!text) return { primary: "", extras: [], needsReview: false };

  const matches = text.match(EMAIL_RE) || [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    const lower = m.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(m);
    }
  }

  if (unique.length === 0) {
    // No email at all but cell wasn't blank — flag for review so the
    // organiser can fix it later. Keep the original raw text in needsReview.
    return { primary: "", extras: [], needsReview: true };
  }

  return { primary: unique[0], extras: unique.slice(1), needsReview: false };
}

export interface ExtractedPhones {
  primary: string;
  extras: string[];
  needsReview: boolean;
}

/**
 * Pulls the first plausible phone number out of a raw cell. We split on the
 * usual separators and accept any token that contains at least 7 digits.
 */
export function extractPhones(raw: string | null | undefined): ExtractedPhones {
  const text = (raw || "").trim();
  if (!text) return { primary: "", extras: [], needsReview: false };

  const tokens = splitTokens(text);
  const valid: string[] = [];
  for (const t of tokens) {
    // Strip common prefixes like "Tel:" or "Mobile:" if they survived split
    const cleaned = t.replace(/^(?:tel|phone|mob|mobile|t)[.:]?/i, "").trim();
    const digits = cleaned.replace(/\D/g, "");
    if (digits.length >= 7 && /^[+0-9 ()\-]+$/.test(cleaned)) {
      // Restore leading 0 on UK 10-digit values regardless of whether the
      // source cell was numeric or text. The helper itself enforces the
      // strict 10-digit + 7/1/2 guard so anything else is left as-is.
      valid.push(restoreLeadingZeroForNumericPhone(cleaned));
    }
  }

  if (valid.length === 0) {
    return { primary: "", extras: [], needsReview: true };
  }
  return { primary: valid[0], extras: valid.slice(1), needsReview: false };
}

/**
 * Trader rows fall into one of these categories after parsing/dedup against
 * the existing trader pool. The frontend uses this to render the categorised
 * preview and the post-import summary screen.
 */
export type ImportRowDisposition =
  | "create"            // clean row, will create a new trader
  | "create_review"     // will create but one or more fields need review
  | "match_existing"    // email matches an existing trader; we'll grant access
  | "cannot_process";   // no usable identifying info at all

export interface PreparedRow {
  index: number;
  /** Resolved business name (falls back to the email if missing). */
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  extraEmails: string[];
  extraPhones: string[];
  needsReviewFields: Record<string, string>;
  disposition: ImportRowDisposition;
  /** Reasons surfaced to the organiser per row. */
  reasons: string[];
  /** When matching an existing trader, this holds their id + name. */
  matchedTraderId?: string;
  matchedTraderName?: string;
}
