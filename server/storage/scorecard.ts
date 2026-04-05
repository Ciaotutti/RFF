import {
  scorecardFeedback, scorecardNotes, traderChecks, traderCheckIssues,
  traders, traderCheckIns, complianceDocuments,
  type ScorecardFeedback, type InsertScorecardFeedback,
  type ScorecardNote, type InsertScorecardNote,
  type TraderCheck, type InsertTraderCheck,
  type TraderCheckIssue, type InsertTraderCheckIssue,
  type Trader,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, lt, desc, sql, count } from "drizzle-orm";
import { ensureExpectedCheckInsForTrader } from "./operations";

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

export interface ScorecardSummaryRow {
  traderId: string;
  trader: Trader;
  attendance: { total: number; onTime: number; late: number; noShow: number; rate: number };
  compliance: { total: number; approved: number; expired: number; rate: number };
  feedback: {
    count: number;
    avgAttitude: number;
    avgPresentation: number;
    avgRules: number;
    avgOverallQuality: number;
    avgProduce: number;
  };
  overallScore: number;
}

export async function getScorecardSummaries(): Promise<ScorecardSummaryRow[]> {
  const activeTraders = await db().select().from(traders).where(eq(traders.status, 'active'));
  if (activeTraders.length === 0) return [];

  const traderIds = activeTraders.map(t => t.id);

  const ENSURE_BATCH_SIZE = 20;
  for (let i = 0; i < traderIds.length; i += ENSURE_BATCH_SIZE) {
    const batch = traderIds.slice(i, i + ENSURE_BATCH_SIZE);
    await Promise.all(batch.map(id => ensureExpectedCheckInsForTrader(id)));
  }

  const attendanceRows = await db()
    .select({
      traderId: traderCheckIns.traderId,
      total: sql<number>`count(*)::int`,
      onTime: sql<number>`count(*) filter (where ${traderCheckIns.status} = 'checked-in')::int`,
      late: sql<number>`count(*) filter (where ${traderCheckIns.status} = 'late')::int`,
      noShow: sql<number>`count(*) filter (where ${traderCheckIns.status} = 'no-show')::int`,
    })
    .from(traderCheckIns)
    .where(sql`${traderCheckIns.traderId} = ANY(${traderIds})`)
    .groupBy(traderCheckIns.traderId);

  const complianceRows = await db()
    .select({
      traderId: complianceDocuments.traderId,
      total: sql<number>`count(*)::int`,
      approved: sql<number>`count(*) filter (where ${complianceDocuments.status} = 'approved')::int`,
      expired: sql<number>`count(*) filter (where ${complianceDocuments.expiryDate} is not null and ${complianceDocuments.expiryDate}::date < current_date)::int`,
    })
    .from(complianceDocuments)
    .where(sql`${complianceDocuments.traderId} = ANY(${traderIds})`)
    .groupBy(complianceDocuments.traderId);

  const feedbackRows = await db()
    .select({
      traderId: scorecardFeedback.traderId,
      count: sql<number>`count(*)::int`,
      avgAttitude: sql<number>`coalesce(avg(${scorecardFeedback.attitudeRating}) filter (where ${scorecardFeedback.attitudeRating} is not null), 0)::float`,
      avgPresentation: sql<number>`coalesce(avg(${scorecardFeedback.presentationRating}) filter (where ${scorecardFeedback.presentationRating} is not null), 0)::float`,
      avgRules: sql<number>`coalesce(avg(${scorecardFeedback.rulesRating}) filter (where ${scorecardFeedback.rulesRating} is not null), 0)::float`,
      avgOverallQuality: sql<number>`coalesce(avg(${scorecardFeedback.overallQualityRating}) filter (where ${scorecardFeedback.overallQualityRating} is not null), 0)::float`,
      avgProduce: sql<number>`coalesce(avg(${scorecardFeedback.produceRating}) filter (where ${scorecardFeedback.produceRating} is not null), 0)::float`,
      hasAttitude: sql<number>`count(*) filter (where ${scorecardFeedback.attitudeRating} is not null)::int`,
      hasPresentation: sql<number>`count(*) filter (where ${scorecardFeedback.presentationRating} is not null)::int`,
      hasRules: sql<number>`count(*) filter (where ${scorecardFeedback.rulesRating} is not null)::int`,
      hasOverallQuality: sql<number>`count(*) filter (where ${scorecardFeedback.overallQualityRating} is not null)::int`,
      hasProduce: sql<number>`count(*) filter (where ${scorecardFeedback.produceRating} is not null)::int`,
    })
    .from(scorecardFeedback)
    .where(sql`${scorecardFeedback.traderId} = ANY(${traderIds})`)
    .groupBy(scorecardFeedback.traderId);

  const attendanceMap = new Map(attendanceRows.map(r => [r.traderId, r]));
  const complianceMap = new Map(complianceRows.map(r => [r.traderId, r]));
  const feedbackMap = new Map(feedbackRows.map(r => [r.traderId, r]));

  return activeTraders.map(trader => {
    const att = attendanceMap.get(trader.id);
    const comp = complianceMap.get(trader.id);
    const fb = feedbackMap.get(trader.id);

    const totalDays = att?.total ?? 0;
    const onTime = att?.onTime ?? 0;
    const late = att?.late ?? 0;
    const noShow = att?.noShow ?? 0;
    const attendanceRate = totalDays > 0 ? ((onTime + late * 0.5) / totalDays) * 100 : 0;

    const totalDocsCount = comp?.total ?? 0;
    const approvedDocs = comp?.approved ?? 0;
    const expiredDocs = comp?.expired ?? 0;
    const complianceRate = totalDocsCount > 0 ? (approvedDocs / totalDocsCount) * 100 : 0;

    const feedbackCount = fb?.count ?? 0;
    const avgAttitude = fb?.avgAttitude ?? 0;
    const avgPresentation = fb?.avgPresentation ?? 0;
    const avgRules = fb?.avgRules ?? 0;
    const avgOverallQuality = fb?.avgOverallQuality ?? 0;
    const avgProduce = fb?.avgProduce ?? 0;

    const scores: number[] = [];
    if (totalDays > 0) scores.push(attendanceRate / 20);
    if (totalDocsCount > 0) scores.push(complianceRate / 20);
    if (fb && fb.hasAttitude > 0) scores.push(avgAttitude);
    if (fb && fb.hasPresentation > 0) scores.push(avgPresentation);
    if (fb && fb.hasRules > 0) scores.push(avgRules);
    if (fb && fb.hasOverallQuality > 0) scores.push(avgOverallQuality);
    if (fb && fb.hasProduce > 0) scores.push(avgProduce);
    const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    return {
      traderId: trader.id,
      trader,
      attendance: { total: totalDays, onTime, late, noShow, rate: Math.round(attendanceRate) },
      compliance: { total: totalDocsCount, approved: approvedDocs, expired: expiredDocs, rate: Math.round(complianceRate) },
      feedback: {
        count: feedbackCount,
        avgAttitude: Math.round(avgAttitude * 10) / 10,
        avgPresentation: Math.round(avgPresentation * 10) / 10,
        avgRules: Math.round(avgRules * 10) / 10,
        avgOverallQuality: Math.round(avgOverallQuality * 10) / 10,
        avgProduce: Math.round(avgProduce * 10) / 10,
      },
      overallScore: Math.round(overallScore * 10) / 10,
    };
  });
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
