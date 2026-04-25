import { storage } from "../storage";
import { isWithinUkDay } from "./ukDay";
import type {
  Market,
  TraderCheckIn,
  SiteDiaryEntry,
  MarketChecklist,
  BombCheck,
  MarketPhoto,
  TraderMarketInvitation,
} from "@shared/schema";

export interface DailySummaryAggregates {
  totalTraders: number;
  tradersCheckedIn: number;
  tradersNoShow: number;
  openingChecklistComplete: boolean;
  closingChecklistComplete: boolean;
  packdownChecklistComplete: boolean;
  openingTime: string | null;
  closingTime: string | null;
  incidentCount: number;
  photoCount: number;
  diaryEntryCount: number;
  bombCheckCount: number;
}

function formatChecklistTime(date: Date | string | null | undefined): string | null {
  if (!date) return null;
  return new Date(date).toLocaleTimeString("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Compute the same aggregated fields the Daily Summary form computes
 * client-side from the `/api/markets/:marketId/summary-data` payload.
 *
 * Mirrors the logic in:
 *   - server/routes/market-manager.ts (summary-data endpoint)
 *   - client/src/pages/market-manager/DailySummary.tsx (handleSaveSummary)
 *
 * Notes on parity with the manager form:
 *   - `incidentCount` is taken from incidents whose `createdAt` OR
 *     `resolvedAt` falls on the report date (Europe/London day boundary),
 *     matching the form which uses `summaryData.incidents.length`.
 *   - `photoCount` is hardcoded to 0, matching the form's payload.
 *   - `diaryEntryCount` is date-filtered, matching `summaryData.diaryEntries.length`.
 */
export async function computeDailySummaryAggregates(
  market: Market,
  dateStr: string,
): Promise<DailySummaryAggregates> {
  const invitations: TraderMarketInvitation[] = await storage.getInvitationsByMarketId(market.id);
  const acceptedInvitations = invitations.filter((inv) => inv.status === "accepted");

  const [checkIns, diaryEntries, allDiaryEntries, checklists, bombChecksList] = await Promise.all([
    storage.getCheckInsByMarketId(market.id, dateStr) as Promise<TraderCheckIn[]>,
    storage.getDiaryEntriesByMarketId(market.id, dateStr) as Promise<SiteDiaryEntry[]>,
    storage.getDiaryEntriesByMarketId(market.id) as Promise<SiteDiaryEntry[]>,
    storage.getChecklistsByMarketId(market.id, dateStr) as Promise<MarketChecklist[]>,
    storage.getBombChecksByMarketId(market.id, dateStr) as Promise<BombCheck[]>,
  ]);

  const attendanceList = acceptedInvitations.map((inv) => {
    const ci = checkIns.find((c) => c.traderId === inv.traderId);
    return { status: ci?.status || "expected" };
  });

  const totalTraders = attendanceList.length;
  const tradersCheckedIn = attendanceList.filter((a) => a.status === "checked-in").length;
  const tradersNoShow = attendanceList.filter((a) => a.status === "no-show").length;

  const opening = checklists.find((c) => c.type === "opening");
  const closing = checklists.find((c) => c.type === "closing");
  const packdown = checklists.find((c) => c.type === "packdown");

  const incidents = allDiaryEntries.filter((e) => {
    if (e.category !== "incident") return false;
    return isWithinUkDay(e.createdAt, dateStr)
      || isWithinUkDay(e.resolvedAt, dateStr);
  });

  return {
    totalTraders,
    tradersCheckedIn,
    tradersNoShow,
    openingChecklistComplete: !!opening?.completedAt,
    closingChecklistComplete: !!closing?.completedAt,
    packdownChecklistComplete: !!packdown?.completedAt,
    openingTime: formatChecklistTime(opening?.completedAt ?? null),
    closingTime: formatChecklistTime(closing?.completedAt ?? null),
    incidentCount: incidents.length,
    photoCount: 0,
    diaryEntryCount: diaryEntries.length,
    bombCheckCount: bombChecksList.length,
  };
}
