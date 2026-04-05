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
import { eq, and, lt, desc, sql } from "drizzle-orm";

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

export type ScorecardSummaryRow = {
  traderId: string;
  attTotal: number;
  attOnTime: number;
  attLate: number;
  attNoShow: number;
  compTotal: number;
  compApproved: number;
  compExpired: number;
  fbCount: number;
  fbAvgAttitude: number;
  fbAvgPresentation: number;
  fbAvgRules: number;
  fbAvgOverallQuality: number;
  fbAvgProduce: number;
  fbAttitudeCount: number;
  fbPresentationCount: number;
  fbRulesCount: number;
  fbOverallQualityCount: number;
  fbProduceCount: number;
};

export async function getScorecardSummaryData(): Promise<{ trader: Trader; data: ScorecardSummaryRow }[]> {
  const now = new Date().toISOString().split('T')[0];
  const { pool } = await import("../db");
  const result = await pool.query(`
    WITH active AS (
      SELECT id FROM traders WHERE status = 'active'
    ),
    att AS (
      SELECT
        trader_id,
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'checked-in')::int AS on_time,
        count(*) FILTER (WHERE status = 'late')::int AS late,
        count(*) FILTER (WHERE status = 'no-show')::int AS no_show
      FROM trader_check_ins
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    ),
    comp AS (
      SELECT
        trader_id,
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'approved')::int AS approved,
        count(*) FILTER (WHERE expiry_date IS NOT NULL AND expiry_date < $1)::int AS expired
      FROM compliance_documents
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    ),
    fb AS (
      SELECT
        trader_id,
        count(*)::int AS cnt,
        coalesce(avg(attitude_rating) FILTER (WHERE attitude_rating IS NOT NULL), 0)::float AS avg_attitude,
        coalesce(avg(presentation_rating) FILTER (WHERE presentation_rating IS NOT NULL), 0)::float AS avg_presentation,
        coalesce(avg(rules_rating) FILTER (WHERE rules_rating IS NOT NULL), 0)::float AS avg_rules,
        coalesce(avg(overall_quality_rating) FILTER (WHERE overall_quality_rating IS NOT NULL), 0)::float AS avg_overall_quality,
        coalesce(avg(produce_rating) FILTER (WHERE produce_rating IS NOT NULL), 0)::float AS avg_produce,
        count(attitude_rating)::int AS attitude_count,
        count(presentation_rating)::int AS presentation_count,
        count(rules_rating)::int AS rules_count,
        count(overall_quality_rating)::int AS overall_quality_count,
        count(produce_rating)::int AS produce_count
      FROM scorecard_feedback
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    )
    SELECT
      a.id AS trader_id,
      coalesce(att.total, 0) AS att_total,
      coalesce(att.on_time, 0) AS att_on_time,
      coalesce(att.late, 0) AS att_late,
      coalesce(att.no_show, 0) AS att_no_show,
      coalesce(comp.total, 0) AS comp_total,
      coalesce(comp.approved, 0) AS comp_approved,
      coalesce(comp.expired, 0) AS comp_expired,
      coalesce(fb.cnt, 0) AS fb_count,
      coalesce(fb.avg_attitude, 0) AS fb_avg_attitude,
      coalesce(fb.avg_presentation, 0) AS fb_avg_presentation,
      coalesce(fb.avg_rules, 0) AS fb_avg_rules,
      coalesce(fb.avg_overall_quality, 0) AS fb_avg_overall_quality,
      coalesce(fb.avg_produce, 0) AS fb_avg_produce,
      coalesce(fb.attitude_count, 0) AS fb_attitude_count,
      coalesce(fb.presentation_count, 0) AS fb_presentation_count,
      coalesce(fb.rules_count, 0) AS fb_rules_count,
      coalesce(fb.overall_quality_count, 0) AS fb_overall_quality_count,
      coalesce(fb.produce_count, 0) AS fb_produce_count
    FROM active a
    LEFT JOIN att ON att.trader_id = a.id
    LEFT JOIN comp ON comp.trader_id = a.id
    LEFT JOIN fb ON fb.trader_id = a.id
  `, [now]);

  const traderIds = result.rows.map((r: Record<string, string>) => r.trader_id);
  if (traderIds.length === 0) return [];

  const { inArray } = await import("drizzle-orm");
  const traderRecords = await db().select().from(traders).where(inArray(traders.id, traderIds));
  const traderMap = new Map(traderRecords.map(t => [t.id, t]));

  return result.rows
    .filter((r: Record<string, string>) => traderMap.has(r.trader_id))
    .map((r: Record<string, string>) => ({
      trader: traderMap.get(r.trader_id)!,
      data: {
        traderId: r.trader_id,
        attTotal: Number(r.att_total),
        attOnTime: Number(r.att_on_time),
        attLate: Number(r.att_late),
        attNoShow: Number(r.att_no_show),
        compTotal: Number(r.comp_total),
        compApproved: Number(r.comp_approved),
        compExpired: Number(r.comp_expired),
        fbCount: Number(r.fb_count),
        fbAvgAttitude: Number(r.fb_avg_attitude),
        fbAvgPresentation: Number(r.fb_avg_presentation),
        fbAvgRules: Number(r.fb_avg_rules),
        fbAvgOverallQuality: Number(r.fb_avg_overall_quality),
        fbAvgProduce: Number(r.fb_avg_produce),
        fbAttitudeCount: Number(r.fb_attitude_count),
        fbPresentationCount: Number(r.fb_presentation_count),
        fbRulesCount: Number(r.fb_rules_count),
        fbOverallQualityCount: Number(r.fb_overall_quality_count),
        fbProduceCount: Number(r.fb_produce_count),
      },
    }));
}

export async function getFeedbackAggregatesByTraderIds(traderIds: string[]): Promise<Record<string, {
  count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number;
  attitudeCount: number; presentationCount: number; rulesCount: number; overallQualityCount: number; produceCount: number;
}>> {
  if (traderIds.length === 0) return {};
  const { inArray } = await import("drizzle-orm");
  const rows = await db().select({
    traderId: scorecardFeedback.traderId,
    count: sql<number>`count(*)::int`,
    avgAttitude: sql<number>`coalesce(avg(${scorecardFeedback.attitudeRating}) FILTER (WHERE ${scorecardFeedback.attitudeRating} IS NOT NULL), 0)::float`,
    avgPresentation: sql<number>`coalesce(avg(${scorecardFeedback.presentationRating}) FILTER (WHERE ${scorecardFeedback.presentationRating} IS NOT NULL), 0)::float`,
    avgRules: sql<number>`coalesce(avg(${scorecardFeedback.rulesRating}) FILTER (WHERE ${scorecardFeedback.rulesRating} IS NOT NULL), 0)::float`,
    avgOverallQuality: sql<number>`coalesce(avg(${scorecardFeedback.overallQualityRating}) FILTER (WHERE ${scorecardFeedback.overallQualityRating} IS NOT NULL), 0)::float`,
    avgProduce: sql<number>`coalesce(avg(${scorecardFeedback.produceRating}) FILTER (WHERE ${scorecardFeedback.produceRating} IS NOT NULL), 0)::float`,
    attitudeCount: sql<number>`count(${scorecardFeedback.attitudeRating})::int`,
    presentationCount: sql<number>`count(${scorecardFeedback.presentationRating})::int`,
    rulesCount: sql<number>`count(${scorecardFeedback.rulesRating})::int`,
    overallQualityCount: sql<number>`count(${scorecardFeedback.overallQualityRating})::int`,
    produceCount: sql<number>`count(${scorecardFeedback.produceRating})::int`,
  }).from(scorecardFeedback)
    .where(inArray(scorecardFeedback.traderId, traderIds))
    .groupBy(scorecardFeedback.traderId);

  const map: Record<string, {
    count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number;
    attitudeCount: number; presentationCount: number; rulesCount: number; overallQualityCount: number; produceCount: number;
  }> = {};
  for (const row of rows) {
    map[row.traderId] = {
      count: row.count,
      avgAttitude: row.avgAttitude,
      avgPresentation: row.avgPresentation,
      avgRules: row.avgRules,
      avgOverallQuality: row.avgOverallQuality,
      avgProduce: row.avgProduce,
      attitudeCount: row.attitudeCount,
      presentationCount: row.presentationCount,
      rulesCount: row.rulesCount,
      overallQualityCount: row.overallQualityCount,
      produceCount: row.produceCount,
    };
  }
  return map;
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
  const now = new Date().toISOString().split('T')[0];
  const { pool } = await import("../db");
  const result = await pool.query(`
    WITH active AS (
      SELECT id FROM traders WHERE status = 'active'
    ),
    att AS (
      SELECT
        trader_id,
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'checked-in')::int AS on_time,
        count(*) FILTER (WHERE status = 'late')::int AS late,
        count(*) FILTER (WHERE status = 'no-show')::int AS no_show
      FROM trader_check_ins
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    ),
    comp AS (
      SELECT
        trader_id,
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'approved')::int AS approved,
        count(*) FILTER (WHERE expiry_date IS NOT NULL AND expiry_date < $1)::int AS expired
      FROM compliance_documents
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    ),
    fb AS (
      SELECT
        trader_id,
        count(*)::int AS cnt,
        coalesce(avg(attitude_rating) FILTER (WHERE attitude_rating IS NOT NULL), 0)::float AS avg_attitude,
        coalesce(avg(presentation_rating) FILTER (WHERE presentation_rating IS NOT NULL), 0)::float AS avg_presentation,
        coalesce(avg(rules_rating) FILTER (WHERE rules_rating IS NOT NULL), 0)::float AS avg_rules,
        coalesce(avg(overall_quality_rating) FILTER (WHERE overall_quality_rating IS NOT NULL), 0)::float AS avg_overall_quality,
        coalesce(avg(produce_rating) FILTER (WHERE produce_rating IS NOT NULL), 0)::float AS avg_produce,
        count(attitude_rating)::int AS has_attitude,
        count(presentation_rating)::int AS has_presentation,
        count(rules_rating)::int AS has_rules,
        count(overall_quality_rating)::int AS has_overall_quality,
        count(produce_rating)::int AS has_produce
      FROM scorecard_feedback
      WHERE trader_id IN (SELECT id FROM active)
      GROUP BY trader_id
    )
    SELECT
      a.id AS trader_id,
      coalesce(att.total, 0) AS att_total,
      coalesce(att.on_time, 0) AS att_on_time,
      coalesce(att.late, 0) AS att_late,
      coalesce(att.no_show, 0) AS att_no_show,
      coalesce(comp.total, 0) AS comp_total,
      coalesce(comp.approved, 0) AS comp_approved,
      coalesce(comp.expired, 0) AS comp_expired,
      coalesce(fb.cnt, 0) AS fb_count,
      coalesce(fb.avg_attitude, 0) AS fb_avg_attitude,
      coalesce(fb.avg_presentation, 0) AS fb_avg_presentation,
      coalesce(fb.avg_rules, 0) AS fb_avg_rules,
      coalesce(fb.avg_overall_quality, 0) AS fb_avg_overall_quality,
      coalesce(fb.avg_produce, 0) AS fb_avg_produce,
      coalesce(fb.has_attitude, 0) AS fb_has_attitude,
      coalesce(fb.has_presentation, 0) AS fb_has_presentation,
      coalesce(fb.has_rules, 0) AS fb_has_rules,
      coalesce(fb.has_overall_quality, 0) AS fb_has_overall_quality,
      coalesce(fb.has_produce, 0) AS fb_has_produce
    FROM active a
    LEFT JOIN att ON att.trader_id = a.id
    LEFT JOIN comp ON comp.trader_id = a.id
    LEFT JOIN fb ON fb.trader_id = a.id
  `, [now]);

  const traderIds = result.rows.map((r: Record<string, string>) => r.trader_id);
  if (traderIds.length === 0) return [];

  const { inArray } = await import("drizzle-orm");
  const traderRecords = await db().select().from(traders).where(inArray(traders.id, traderIds));
  const traderMap = new Map(traderRecords.map(t => [t.id, t]));

  return result.rows
    .filter((r: Record<string, string>) => traderMap.has(r.trader_id))
    .map((r: Record<string, string>) => {
      const totalDays = Number(r.att_total);
      const onTime = Number(r.att_on_time);
      const late = Number(r.att_late);
      const noShow = Number(r.att_no_show);
      const attendanceRate = totalDays > 0 ? ((onTime + late * 0.5) / totalDays) * 100 : 0;

      const totalDocsCount = Number(r.comp_total);
      const approvedDocs = Number(r.comp_approved);
      const expiredDocs = Number(r.comp_expired);
      const complianceRate = totalDocsCount > 0 ? (approvedDocs / totalDocsCount) * 100 : 0;

      const feedbackCount = Number(r.fb_count);
      const avgAttitude = Number(r.fb_avg_attitude);
      const avgPresentation = Number(r.fb_avg_presentation);
      const avgRules = Number(r.fb_avg_rules);
      const avgOverallQuality = Number(r.fb_avg_overall_quality);
      const avgProduce = Number(r.fb_avg_produce);

      const scores: number[] = [];
      if (totalDays > 0) scores.push(attendanceRate / 20);
      if (totalDocsCount > 0) scores.push(complianceRate / 20);
      if (Number(r.fb_has_attitude) > 0) scores.push(avgAttitude);
      if (Number(r.fb_has_presentation) > 0) scores.push(avgPresentation);
      if (Number(r.fb_has_rules) > 0) scores.push(avgRules);
      if (Number(r.fb_has_overall_quality) > 0) scores.push(avgOverallQuality);
      if (Number(r.fb_has_produce) > 0) scores.push(avgProduce);
      const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

      return {
        traderId: r.trader_id,
        trader: traderMap.get(r.trader_id)!,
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
  const rows = await db().select({
    traderId: traderCheckIssues.traderId,
    open: sql<number>`count(*) FILTER (WHERE ${traderCheckIssues.status} = 'open')::int`,
    escalated: sql<number>`count(*) FILTER (WHERE ${traderCheckIssues.status} = 'escalated')::int`,
    resolved: sql<number>`count(*) FILTER (WHERE ${traderCheckIssues.status} = 'resolved')::int`,
  }).from(traderCheckIssues)
    .where(eq(traderCheckIssues.marketId, marketId))
    .groupBy(traderCheckIssues.traderId);
  return rows;
}
