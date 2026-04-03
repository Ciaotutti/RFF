import {
  scorecardFeedback, scorecardNotes, traderChecks, traderCheckIssues,
  type ScorecardFeedback, type InsertScorecardFeedback,
  type ScorecardNote, type InsertScorecardNote,
  type TraderCheck, type InsertTraderCheck,
  type TraderCheckIssue, type InsertTraderCheckIssue,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, lt, desc } from "drizzle-orm";

function db() { return getDb(); }

export async function getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]> {
  return await db().select().from(scorecardFeedback).where(eq(scorecardFeedback.traderId, traderId)).orderBy(desc(scorecardFeedback.createdAt));
}

export async function getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]> {
  return await db().select().from(scorecardFeedback).where(eq(scorecardFeedback.marketId, marketId)).orderBy(desc(scorecardFeedback.createdAt));
}

export async function createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback> {
  const [created] = await db().insert(scorecardFeedback).values(feedback).returning();
  return created;
}

export async function getAllScorecardFeedback(limit?: number, offset?: number): Promise<ScorecardFeedback[]> {
  const base = db().select().from(scorecardFeedback).orderBy(desc(scorecardFeedback.createdAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getScorecardNotesByTraderId(traderId: string): Promise<ScorecardNote[]> {
  return await db().select().from(scorecardNotes).where(eq(scorecardNotes.traderId, traderId)).orderBy(desc(scorecardNotes.createdAt));
}

export async function createScorecardNote(note: InsertScorecardNote): Promise<ScorecardNote> {
  const [created] = await db().insert(scorecardNotes).values(note).returning();
  return created;
}

export async function deleteScorecardNote(id: string): Promise<boolean> {
  const result = await db().delete(scorecardNotes).where(eq(scorecardNotes.id, id)).returning();
  return result.length > 0;
}

export async function getTraderChecksByMarketId(marketId: string): Promise<TraderCheck[]> {
  return await db().select().from(traderChecks).where(eq(traderChecks.marketId, marketId)).orderBy(desc(traderChecks.submittedAt));
}

export async function getTraderCheck(marketId: string, traderId: string, checkDate: string): Promise<TraderCheck | undefined> {
  const [check] = await db().select().from(traderChecks)
    .where(and(
      eq(traderChecks.marketId, marketId),
      eq(traderChecks.traderId, traderId),
      eq(traderChecks.checkDate, checkDate)
    ));
  return check || undefined;
}

export async function upsertTraderCheck(data: InsertTraderCheck): Promise<TraderCheck> {
  const [result] = await db().insert(traderChecks)
    .values(data)
    .onConflictDoUpdate({
      target: [traderChecks.marketId, traderChecks.traderId, traderChecks.checkDate],
      set: {
        checkItems: data.checkItems,
        checkType: data.checkType,
        visualCheckNotes: data.visualCheckNotes,
        status: data.status,
        submittedAt: data.submittedAt,
        submittedBy: data.submittedBy,
      },
    })
    .returning();
  return result;
}

export async function hasSubmittedFullCheck(marketId: string, traderId: string, beforeDate: string): Promise<boolean> {
  const [check] = await db().select({ id: traderChecks.id })
    .from(traderChecks)
    .where(and(
      eq(traderChecks.marketId, marketId),
      eq(traderChecks.traderId, traderId),
      eq(traderChecks.checkType, "full"),
      eq(traderChecks.status, "submitted"),
      lt(traderChecks.checkDate, beforeDate),
    ))
    .limit(1);
  return !!check;
}

export async function getIssuesByMarket(marketId: string): Promise<TraderCheckIssue[]> {
  return await db().select().from(traderCheckIssues)
    .where(eq(traderCheckIssues.marketId, marketId))
    .orderBy(desc(traderCheckIssues.createdAt));
}

export async function getIssuesByMarketAndTrader(marketId: string, traderId: string): Promise<TraderCheckIssue[]> {
  return await db().select().from(traderCheckIssues)
    .where(and(
      eq(traderCheckIssues.marketId, marketId),
      eq(traderCheckIssues.traderId, traderId)
    ))
    .orderBy(desc(traderCheckIssues.createdAt));
}

export async function createIssue(data: InsertTraderCheckIssue): Promise<TraderCheckIssue> {
  const [result] = await db().insert(traderCheckIssues).values(data).returning();
  return result;
}

export async function getTraderCheckIssueById(id: string): Promise<TraderCheckIssue | undefined> {
  const [result] = await db().select().from(traderCheckIssues).where(eq(traderCheckIssues.id, id));
  return result || undefined;
}

export async function updateIssueStatus(id: string, status: string, resolvedBy?: string, notes?: string): Promise<TraderCheckIssue | undefined> {
  const updates: Record<string, any> = {
    status,
    updatedAt: new Date(),
  };
  if (status === "resolved") {
    updates.resolvedDate = new Date().toISOString().split("T")[0];
    updates.resolvedBy = resolvedBy || null;
    updates.resolutionNotes = notes || null;
  } else if (status === "escalated") {
    updates.escalationNotes = notes || null;
  } else if (status === "open") {
    updates.resolvedDate = null;
    updates.resolvedBy = null;
    updates.resolutionNotes = null;
  }
  const [result] = await db().update(traderCheckIssues)
    .set(updates)
    .where(eq(traderCheckIssues.id, id))
    .returning();
  return result || undefined;
}

export async function getOpenIssueCountsByMarket(marketId: string): Promise<{ traderId: string; open: number; escalated: number; resolved: number }[]> {
  const issues = await db().select().from(traderCheckIssues)
    .where(eq(traderCheckIssues.marketId, marketId));
  const counts = new Map<string, { traderId: string; open: number; escalated: number; resolved: number }>();
  for (const issue of issues) {
    if (!counts.has(issue.traderId)) {
      counts.set(issue.traderId, { traderId: issue.traderId, open: 0, escalated: 0, resolved: 0 });
    }
    const entry = counts.get(issue.traderId)!;
    if (issue.status === "open") entry.open++;
    else if (issue.status === "escalated") entry.escalated++;
    else if (issue.status === "resolved") entry.resolved++;
  }
  return Array.from(counts.values());
}
