import {
  marketPlannerWeeks, marketPlannerDays, marketPlannerSettings, marketPlannerNotes,
  type MarketPlannerWeek, type InsertMarketPlannerWeek,
  type MarketPlannerDay, type InsertMarketPlannerDay,
  type MarketPlannerSettings, type PlannerCustomColumn,
  type MarketPlannerNote, type InsertMarketPlannerNote,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, desc } from "drizzle-orm";

function db() { return getDb(); }

export async function getPlannerWeeks(categoryId: string, year: number): Promise<MarketPlannerWeek[]> {
  return db()
    .select()
    .from(marketPlannerWeeks)
    .where(and(eq(marketPlannerWeeks.categoryId, categoryId), eq(marketPlannerWeeks.year, year)))
    .orderBy(marketPlannerWeeks.weekStart);
}

export async function upsertPlannerWeek(data: InsertMarketPlannerWeek): Promise<MarketPlannerWeek> {
  const [result] = await db()
    .insert(marketPlannerWeeks)
    .values(data)
    .onConflictDoUpdate({
      target: [marketPlannerWeeks.categoryId, marketPlannerWeeks.weekStart],
      set: {
        externalEvents: data.externalEvents,
        marketEvents: data.marketEvents,
        notes1: data.notes1,
        notes2: data.notes2,
        notTrading: data.notTrading,
        customColumnData: data.customColumnData,
      },
    })
    .returning();
  return result;
}

export async function bulkUpsertPlannerWeeks(weeks: InsertMarketPlannerWeek[]): Promise<MarketPlannerWeek[]> {
  const results: MarketPlannerWeek[] = [];
  for (const week of weeks) {
    results.push(await upsertPlannerWeek(week));
  }
  return results;
}

export async function getPlannerDays(categoryId: string, year: number): Promise<MarketPlannerDay[]> {
  return db()
    .select()
    .from(marketPlannerDays)
    .where(and(eq(marketPlannerDays.categoryId, categoryId), eq(marketPlannerDays.year, year)))
    .orderBy(marketPlannerDays.date);
}

export async function upsertPlannerDay(data: InsertMarketPlannerDay): Promise<MarketPlannerDay> {
  const [result] = await db()
    .insert(marketPlannerDays)
    .values(data)
    .onConflictDoUpdate({
      target: [marketPlannerDays.categoryId, marketPlannerDays.date],
      set: {
        externalEvents: data.externalEvents,
        marketEvents: data.marketEvents,
        notes1: data.notes1,
        notes2: data.notes2,
        notTrading: data.notTrading,
        ll1: data.ll1,
        ll2: data.ll2,
        customColumnData: data.customColumnData,
      },
    })
    .returning();
  return result;
}

export async function bulkInsertPlannerDays(days: InsertMarketPlannerDay[]): Promise<MarketPlannerDay[]> {
  if (days.length === 0) return [];
  const inserted = await db()
    .insert(marketPlannerDays)
    .values(days)
    .onConflictDoNothing()
    .returning();
  return inserted;
}

export async function getPlannerSettings(categoryId: string): Promise<MarketPlannerSettings | undefined> {
  const [settings] = await db()
    .select()
    .from(marketPlannerSettings)
    .where(eq(marketPlannerSettings.categoryId, categoryId));
  return settings || undefined;
}

export async function upsertPlannerSettings(categoryId: string, guestColumnCount: number, customColumns?: PlannerCustomColumn[]): Promise<MarketPlannerSettings> {
  const values: Record<string, unknown> = { categoryId, guestColumnCount };
  const setValues: Record<string, unknown> = { guestColumnCount };
  if (customColumns !== undefined) {
    values.customColumns = customColumns;
    setValues.customColumns = customColumns;
  }
  const [result] = await db()
    .insert(marketPlannerSettings)
    .values(values as any)
    .onConflictDoUpdate({
      target: [marketPlannerSettings.categoryId],
      set: setValues as any,
    })
    .returning();
  return result;
}

export async function getPlannerNotes(categoryId: string, year: number): Promise<MarketPlannerNote[]> {
  return db()
    .select()
    .from(marketPlannerNotes)
    .where(and(eq(marketPlannerNotes.categoryId, categoryId), eq(marketPlannerNotes.year, year)))
    .orderBy(desc(marketPlannerNotes.createdAt));
}

export async function createPlannerNote(data: InsertMarketPlannerNote): Promise<MarketPlannerNote> {
  const [result] = await db()
    .insert(marketPlannerNotes)
    .values(data)
    .returning();
  return result;
}

export async function updatePlannerNote(id: string, subject: string, body: string, updatedBy?: string): Promise<MarketPlannerNote | undefined> {
  const [result] = await db()
    .update(marketPlannerNotes)
    .set({ subject, body, updatedBy, updatedAt: new Date() })
    .where(eq(marketPlannerNotes.id, id))
    .returning();
  return result || undefined;
}

export async function getPlannerNoteById(id: string): Promise<MarketPlannerNote | undefined> {
  const [result] = await db()
    .select()
    .from(marketPlannerNotes)
    .where(eq(marketPlannerNotes.id, id));
  return result || undefined;
}

export async function deletePlannerNote(id: string): Promise<boolean> {
  const result = await db()
    .delete(marketPlannerNotes)
    .where(eq(marketPlannerNotes.id, id))
    .returning();
  return result.length > 0;
}
