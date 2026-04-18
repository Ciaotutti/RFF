export type Disposition = "create" | "create_review" | "match_existing" | "cannot_process";

export interface ParsedTrader {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  stallSize?: string;
  powerRequirements?: string;
  description?: string;
  extraEmails: string[];
  extraPhones: string[];
  extras: Record<string, string>;
  needsReviewFields?: Record<string, string>;
  disposition?: Disposition;
  reasons?: string[];
  matchedTraderId?: string;
  matchedTraderName?: string;
}

export interface ImportSummary {
  created: number;
  createdReview: number;
  matchedExisting: number;
  cannotProcess: number;
  errors: number;
  createdTraders: { id: string; name: string; needsReview: boolean }[];
  matchedTraders: { id: string; name: string; grantedCategoryIds: string[] }[];
  cannotProcessRows: { name: string; reasons: string[] }[];
  errorNames: string[];
}

export interface InviteSummary {
  sent: number;
  failed: number;
  alreadyAccepted: number;
  sentNames: string[];
}

export function csvEscape(value: string): string {
  const s = value ?? "";
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
