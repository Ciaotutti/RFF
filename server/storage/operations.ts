import {
  traderCheckIns, siteDiaryEntries, marketPhotos, marketChecklists, dailySummaries,
  markets, bombChecks, shiftSignIns, equipment, gearRequests, staffMembers,
  traderMarketInvitations, traders, traderChecks,
  type TraderCheckIn, type InsertTraderCheckIn,
  type SiteDiaryEntry, type InsertSiteDiaryEntry,
  type MarketPhoto, type InsertMarketPhoto,
  type MarketChecklist, type InsertMarketChecklist,
  type DailySummary, type InsertDailySummary,
  type BombCheck, type InsertBombCheck,
  type ShiftSignIn, type InsertShiftSignIn,
  type Equipment as EquipmentType, type InsertEquipment,
  type GearRequest, type InsertGearRequest,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc, gte, lte, inArray, isNull, or, isNotNull } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

function db() { return getDb(); }

export async function getCheckInsByMarketId(marketId: string, date?: string): Promise<TraderCheckIn[]> {
  if (date) {
    return await db().select().from(traderCheckIns).where(
      and(eq(traderCheckIns.marketId, marketId), eq(traderCheckIns.checkInDate, date))
    );
  }
  return await db().select().from(traderCheckIns).where(eq(traderCheckIns.marketId, marketId));
}

export async function getCheckInsByTraderId(traderId: string): Promise<(TraderCheckIn & { categoryId: string | null })[]> {
  const rows = await db()
    .select({
      id: traderCheckIns.id,
      marketId: traderCheckIns.marketId,
      traderId: traderCheckIns.traderId,
      stallNumber: traderCheckIns.stallNumber,
      checkedInAt: traderCheckIns.checkedInAt,
      status: traderCheckIns.status,
      notes: traderCheckIns.notes,
      checkInDate: traderCheckIns.checkInDate,
      categoryId: markets.categoryId,
    })
    .from(traderCheckIns)
    .leftJoin(markets, eq(traderCheckIns.marketId, markets.id))
    .where(eq(traderCheckIns.traderId, traderId));
  return rows;
}

export async function getCheckInById(id: string): Promise<TraderCheckIn | undefined> {
  const [checkIn] = await db().select().from(traderCheckIns).where(eq(traderCheckIns.id, id));
  return checkIn || undefined;
}

export async function createCheckIn(checkIn: InsertTraderCheckIn): Promise<TraderCheckIn> {
  const [created] = await db().insert(traderCheckIns).values(checkIn)
    .onConflictDoUpdate({
      target: [traderCheckIns.marketId, traderCheckIns.traderId, traderCheckIns.checkInDate],
      set: {
        status: checkIn.status ?? "expected",
        stallNumber: checkIn.stallNumber,
        checkedInAt: checkIn.checkedInAt,
        notes: checkIn.notes,
      },
    })
    .returning();
  return created;
}

export async function updateCheckIn(id: string, checkIn: Partial<InsertTraderCheckIn>): Promise<TraderCheckIn | undefined> {
  const [updated] = await db().update(traderCheckIns).set(checkIn).where(eq(traderCheckIns.id, id)).returning();
  return updated || undefined;
}

export async function ensureExpectedCheckInsForTraders(traderIds: string[]): Promise<void> {
  if (traderIds.length === 0) return;

  const invitations = await db()
    .select()
    .from(traderMarketInvitations)
    .where(
      and(
        inArray(traderMarketInvitations.traderId, traderIds),
        eq(traderMarketInvitations.status, "accepted")
      )
    );

  if (invitations.length === 0) return;

  const marketIds = [...new Set(invitations.map(inv => inv.marketId))];
  const traderMarketsList = await db()
    .select()
    .from(markets)
    .where(
      and(
        inArray(markets.id, marketIds),
        inArray(markets.status, ["upcoming", "live"])
      )
    );

  const invitationMap = new Map<string, Set<string>>();
  for (const inv of invitations) {
    if (!invitationMap.has(inv.traderId)) {
      invitationMap.set(inv.traderId, new Set());
    }
    invitationMap.get(inv.traderId)!.add(inv.marketId);
  }

  const marketMap = new Map(traderMarketsList.map(m => [m.id, m]));

  const allValues: { marketId: string; traderId: string; status: string; checkInDate: string }[] = [];
  for (const traderId of traderIds) {
    const traderMarketIds = invitationMap.get(traderId);
    if (!traderMarketIds) continue;

    for (const mId of traderMarketIds) {
      const market = marketMap.get(mId);
      if (!market) continue;
      const startDate = market.date;
      const endDate = market.endDate || market.date;
      const tradingDates = getDatesBetween(startDate, endDate);

      for (const date of tradingDates) {
        allValues.push({
          marketId: market.id,
          traderId,
          status: "expected",
          checkInDate: date,
        });
      }
    }
  }

  if (allValues.length > 0) {
    const BATCH_SIZE = 500;
    for (let i = 0; i < allValues.length; i += BATCH_SIZE) {
      const batch = allValues.slice(i, i + BATCH_SIZE);
      await db()
        .insert(traderCheckIns)
        .values(batch)
        .onConflictDoNothing({
          target: [traderCheckIns.marketId, traderCheckIns.traderId, traderCheckIns.checkInDate],
        });
    }
  }
}

export async function getCheckInAggregatesByTraderIds(traderIds: string[]): Promise<Record<string, { total: number; onTime: number; late: number; noShow: number }>> {
  if (traderIds.length === 0) return {};
  const rows = await db().select({
    traderId: traderCheckIns.traderId,
    total: sql<number>`count(*)::int`,
    onTime: sql<number>`count(*) FILTER (WHERE ${traderCheckIns.status} = 'checked-in')::int`,
    late: sql<number>`count(*) FILTER (WHERE ${traderCheckIns.status} = 'late')::int`,
    noShow: sql<number>`count(*) FILTER (WHERE ${traderCheckIns.status} = 'no-show')::int`,
  }).from(traderCheckIns)
    .where(inArray(traderCheckIns.traderId, traderIds))
    .groupBy(traderCheckIns.traderId);

  const map: Record<string, { total: number; onTime: number; late: number; noShow: number }> = {};
  for (const row of rows) {
    map[row.traderId] = { total: row.total, onTime: row.onTime, late: row.late, noShow: row.noShow };
  }
  return map;
}

export async function getAllCheckIns(limit?: number, offset?: number): Promise<TraderCheckIn[]> {
  const base = db().select().from(traderCheckIns);
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

function getDatesBetween(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const current = new Date(startDate + "T00:00:00Z");
  const end = new Date(endDate + "T00:00:00Z");
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  while (current <= end) {
    if (current <= today) {
      dates.push(current.toISOString().split("T")[0]);
    }
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

export async function ensureExpectedCheckInsForTrader(traderId: string): Promise<void> {
  const invitations = await db()
    .select()
    .from(traderMarketInvitations)
    .where(
      and(
        eq(traderMarketInvitations.traderId, traderId),
        eq(traderMarketInvitations.status, "accepted")
      )
    );

  if (invitations.length === 0) return;

  const marketIds = invitations.map(inv => inv.marketId);
  const traderMarkets = await db()
    .select()
    .from(markets)
    .where(
      and(
        inArray(markets.id, marketIds),
        inArray(markets.status, ["upcoming", "live"])
      )
    );

  const allValues: { marketId: string; traderId: string; status: string; checkInDate: string }[] = [];
  for (const market of traderMarkets) {
    const startDate = market.date;
    const endDate = market.endDate || market.date;
    const tradingDates = getDatesBetween(startDate, endDate);

    for (const date of tradingDates) {
      allValues.push({
        marketId: market.id,
        traderId,
        status: "expected",
        checkInDate: date,
      });
    }
  }

  if (allValues.length > 0) {
    const BATCH_SIZE = 500;
    for (let i = 0; i < allValues.length; i += BATCH_SIZE) {
      const batch = allValues.slice(i, i + BATCH_SIZE);
      await db()
        .insert(traderCheckIns)
        .values(batch)
        .onConflictDoNothing({
          target: [traderCheckIns.marketId, traderCheckIns.traderId, traderCheckIns.checkInDate],
        });
    }
  }
}

export async function getDiaryEntryById(id: string, marketId: string): Promise<SiteDiaryEntry | undefined> {
  const [entry] = await db().select().from(siteDiaryEntries).where(and(eq(siteDiaryEntries.id, id), eq(siteDiaryEntries.marketId, marketId)));
  return entry || undefined;
}

export async function getDiaryEntriesByMarketId(marketId: string, date?: string): Promise<SiteDiaryEntry[]> {
  const conditions = [eq(siteDiaryEntries.marketId, marketId)];
  if (date) {
    const dayStart = new Date(date + "T00:00:00");
    const dayEnd = new Date(date + "T23:59:59.999");
    conditions.push(gte(siteDiaryEntries.createdAt, dayStart));
    conditions.push(lte(siteDiaryEntries.createdAt, dayEnd));
  }
  return await db().select().from(siteDiaryEntries).where(and(...conditions)).orderBy(desc(siteDiaryEntries.createdAt));
}

export async function createDiaryEntry(entry: InsertSiteDiaryEntry): Promise<SiteDiaryEntry> {
  const values = { ...entry, resolvedAt: entry.resolved ? new Date() : undefined };
  const [created] = await db().insert(siteDiaryEntries).values(values).returning();
  return created;
}

export async function updateDiaryEntry(id: string, marketId: string, entry: Partial<InsertSiteDiaryEntry>): Promise<SiteDiaryEntry | undefined> {
  const resolvedAt = entry.resolved === true ? new Date() : (entry.resolved === false || entry.resolved === null) ? null : undefined;
  const values = resolvedAt !== undefined ? { ...entry, resolvedAt } : entry;
  const [updated] = await db().update(siteDiaryEntries).set(values).where(and(eq(siteDiaryEntries.id, id), eq(siteDiaryEntries.marketId, marketId))).returning();
  return updated || undefined;
}

export async function deleteDiaryEntry(id: string, marketId: string): Promise<boolean> {
  const result = await db().delete(siteDiaryEntries).where(and(eq(siteDiaryEntries.id, id), eq(siteDiaryEntries.marketId, marketId))).returning();
  return result.length > 0;
}

export async function getIncidentDiaryEntriesByMarketIds(marketIds: string[]): Promise<SiteDiaryEntry[]> {
  if (marketIds.length === 0) return [];
  return await db().select().from(siteDiaryEntries)
    .where(and(
      eq(siteDiaryEntries.category, 'incident'),
      inArray(siteDiaryEntries.marketId, marketIds)
    ))
    .orderBy(desc(siteDiaryEntries.createdAt));
}

export async function getPhotosByMarketId(marketId: string): Promise<MarketPhoto[]> {
  return await db().select().from(marketPhotos).where(eq(marketPhotos.marketId, marketId)).orderBy(desc(marketPhotos.takenAt));
}

export async function createPhoto(photo: InsertMarketPhoto): Promise<MarketPhoto> {
  const [created] = await db().insert(marketPhotos).values(photo).returning();
  return created;
}

export async function getChecklistsByMarketId(marketId: string, checkDate?: string): Promise<MarketChecklist[]> {
  const conditions = [eq(marketChecklists.marketId, marketId)];
  if (checkDate) {
    conditions.push(or(eq(marketChecklists.checkDate, checkDate), isNull(marketChecklists.checkDate))!);
  }
  return await db().select().from(marketChecklists).where(and(...conditions));
}

export async function getChecklistByMarketAndType(marketId: string, type: string, checkDate?: string): Promise<MarketChecklist | undefined> {
  const conditions = [eq(marketChecklists.marketId, marketId), eq(marketChecklists.type, type)];
  if (checkDate) {
    conditions.push(or(eq(marketChecklists.checkDate, checkDate), isNull(marketChecklists.checkDate))!);
  }
  const results = await db().select().from(marketChecklists)
    .where(and(...conditions));
  if (results.length <= 1) return results[0] || undefined;
  return results.find(r => r.checkDate === checkDate) || results[0] || undefined;
}

export async function getChecklistById(id: string): Promise<MarketChecklist | undefined> {
  const [checklist] = await db().select().from(marketChecklists).where(eq(marketChecklists.id, id));
  return checklist || undefined;
}

export async function createChecklist(checklist: InsertMarketChecklist): Promise<MarketChecklist> {
  const [created] = await db().insert(marketChecklists).values(checklist).returning();
  return created;
}

export async function updateChecklist(id: string, checklist: Partial<InsertMarketChecklist>): Promise<MarketChecklist | undefined> {
  const [updated] = await db().update(marketChecklists).set(checklist).where(eq(marketChecklists.id, id)).returning();
  return updated || undefined;
}

export async function getAllChecklistsWithMarketInfo(categoryId?: string): Promise<(MarketChecklist & { marketName: string; marketDate: string; marketCategoryId: string | null })[]> {
  let query = db()
    .select({
      id: marketChecklists.id,
      marketId: marketChecklists.marketId,
      type: marketChecklists.type,
      checkDate: marketChecklists.checkDate,
      items: marketChecklists.items,
      completedAt: marketChecklists.completedAt,
      completedBy: marketChecklists.completedBy,
      marketName: markets.name,
      marketDate: markets.date,
      marketCategoryId: markets.categoryId,
    })
    .from(marketChecklists)
    .innerJoin(markets, eq(marketChecklists.marketId, markets.id))
    .orderBy(desc(markets.date));

  if (categoryId) {
    return await query.where(eq(markets.categoryId, categoryId));
  }
  return await query;
}

export async function getAllDailySummaries(): Promise<(DailySummary & { marketName: string; marketDate: string })[]> {
  const results = await db()
    .select({
      summary: dailySummaries,
      marketName: markets.name,
      marketDate: markets.date,
    })
    .from(dailySummaries)
    .innerJoin(markets, eq(dailySummaries.marketId, markets.id))
    .orderBy(desc(dailySummaries.submittedAt));
  return results.map(r => ({
    ...r.summary,
    marketName: r.marketName,
    marketDate: r.marketDate,
  }));
}

export async function getDailySummaryByMarketId(marketId: string, date?: string): Promise<DailySummary | undefined> {
  if (date) {
    const [dated] = await db().select().from(dailySummaries).where(
      and(eq(dailySummaries.marketId, marketId), eq(dailySummaries.summaryDate, date))
    );
    if (dated) return dated;
    const [legacy] = await db().select().from(dailySummaries).where(
      and(eq(dailySummaries.marketId, marketId), sql`${dailySummaries.summaryDate} IS NULL`)
    );
    return legacy || undefined;
  }
  const [summary] = await db().select().from(dailySummaries).where(eq(dailySummaries.marketId, marketId));
  return summary || undefined;
}

export async function createDailySummary(summary: InsertDailySummary): Promise<DailySummary> {
  const [created] = await db().insert(dailySummaries).values(summary).returning();
  return created;
}

export async function updateDailySummary(
  id: string,
  summary: Partial<InsertDailySummary> & { submittedAt?: Date }
): Promise<DailySummary | undefined> {
  const [updated] = await db().update(dailySummaries).set(summary).where(eq(dailySummaries.id, id)).returning();
  return updated || undefined;
}

export async function getBombChecksByMarketId(marketId: string, checkDate?: string): Promise<BombCheck[]> {
  if (checkDate) {
    return await db().select().from(bombChecks)
      .where(and(eq(bombChecks.marketId, marketId), eq(bombChecks.checkDate, checkDate)))
      .orderBy(bombChecks.checkHour);
  }
  return await db().select().from(bombChecks).where(eq(bombChecks.marketId, marketId)).orderBy(bombChecks.checkHour);
}

export async function createBombCheck(data: InsertBombCheck): Promise<BombCheck> {
  const [created] = await db().insert(bombChecks).values(data).returning();
  return created;
}

export async function getShiftSignInsByMarketId(marketId: string, date?: string): Promise<ShiftSignIn[]> {
  const conditions = [eq(shiftSignIns.marketId, marketId)];
  if (date) {
    conditions.push(eq(shiftSignIns.signInDate, date));
  }
  return await db().select().from(shiftSignIns).where(and(...conditions)).orderBy(desc(shiftSignIns.createdAt));
}

export async function createShiftSignIn(data: InsertShiftSignIn): Promise<ShiftSignIn> {
  const [result] = await db().insert(shiftSignIns).values(data).returning();
  return result;
}

export async function updateShiftSignOut(id: string, signOutTime: string): Promise<ShiftSignIn | undefined> {
  const [result] = await db().update(shiftSignIns)
    .set({ signOutTime })
    .where(eq(shiftSignIns.id, id))
    .returning();
  return result || undefined;
}

export async function updateShiftSignInName(id: string, marketId: string, personName: string): Promise<ShiftSignIn | undefined> {
  const [result] = await db().update(shiftSignIns)
    .set({ personName })
    .where(and(eq(shiftSignIns.id, id), eq(shiftSignIns.marketId, marketId)))
    .returning();
  return result || undefined;
}

export async function getEquipmentByMarketId(marketId: string): Promise<EquipmentType[]> {
  return await db().select().from(equipment).where(eq(equipment.marketId, marketId)).orderBy(equipment.sortOrder);
}

export async function createEquipment(data: InsertEquipment): Promise<EquipmentType> {
  const [created] = await db().insert(equipment).values(data).returning();
  return created;
}

export async function updateEquipment(id: string, data: Partial<InsertEquipment>): Promise<EquipmentType | undefined> {
  const [updated] = await db().update(equipment).set(data).where(eq(equipment.id, id)).returning();
  return updated || undefined;
}

export async function deleteEquipment(id: string): Promise<EquipmentType | null> {
  const [deleted] = await db().delete(equipment).where(eq(equipment.id, id)).returning();
  return deleted || null;
}

export async function bulkCreateEquipment(items: InsertEquipment[]): Promise<EquipmentType[]> {
  if (items.length === 0) return [];
  return await db().insert(equipment).values(items).returning();
}

export async function getGearRequestsByMarketId(marketId: string): Promise<(GearRequest & { requesterName?: string })[]> {
  const rows = await db()
    .select({
      id: gearRequests.id,
      marketId: gearRequests.marketId,
      itemName: gearRequests.itemName,
      notes: gearRequests.notes,
      status: gearRequests.status,
      requestedBy: gearRequests.requestedBy,
      createdAt: gearRequests.createdAt,
      fulfilledAt: gearRequests.fulfilledAt,
      requesterName: staffMembers.name,
    })
    .from(gearRequests)
    .leftJoin(staffMembers, eq(gearRequests.requestedBy, staffMembers.id))
    .where(eq(gearRequests.marketId, marketId))
    .orderBy(desc(gearRequests.createdAt));
  return rows.map(r => ({ ...r, requesterName: r.requesterName ?? undefined }));
}

export async function createGearRequest(data: InsertGearRequest): Promise<GearRequest> {
  const [created] = await db().insert(gearRequests).values(data).returning();
  return created;
}

export async function updateGearRequest(id: string, marketId: string, data: Partial<InsertGearRequest>): Promise<GearRequest | undefined> {
  const setData: Record<string, unknown> = { ...data };
  if (data.status === "fulfilled") {
    setData.fulfilledAt = new Date();
  } else if (data.status === "pending") {
    setData.fulfilledAt = null;
  }
  const [updated] = await db().update(gearRequests).set(setData).where(and(eq(gearRequests.id, id), eq(gearRequests.marketId, marketId))).returning();
  return updated || undefined;
}

export async function deleteGearRequest(id: string, marketId: string): Promise<boolean> {
  const [deleted] = await db().delete(gearRequests).where(and(eq(gearRequests.id, id), eq(gearRequests.marketId, marketId))).returning();
  return !!deleted;
}

export interface ManagerActivityFilters {
  managerName?: string;
  marketId?: string;
  startDate?: string;
  endDate?: string;
  actionType?: string;
}

export interface ManagerActivityEntry {
  id: string;
  actionType: string;
  actionLabel: string;
  managerName: string;
  marketId: string | null;
  marketName: string | null;
  timestamp: string;
  description: string;
  traderId?: string | null;
  traderName?: string | null;
}

function snippet(text: string | null | undefined, max = 80): string {
  if (!text) return "";
  const s = text.replace(/\s+/g, " ").trim();
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

// Roles in shift_sign_ins that count as market managers (other roles such as
// "Security" log non-manager activity and are excluded from the manager feed).
const MANAGER_SHIFT_ROLES = ["Market Manager", "market_manager", "Manager"];

export async function getManagerActivity(
  filters: ManagerActivityFilters,
  limit: number,
  offset: number
): Promise<{ entries: ManagerActivityEntry[]; total: number; managers: string[] }> {
  const startDate = filters.startDate ? new Date(filters.startDate + "T00:00:00.000Z") : null;
  const endDate = filters.endDate ? new Date(filters.endDate + "T23:59:59.999Z") : null;
  const startStr = filters.startDate;
  const endStr = filters.endDate;

  const marketRows = await db().select({ id: markets.id, name: markets.name }).from(markets);
  const marketMap = new Map(marketRows.map(m => [m.id, m.name] as const));

  const traderRows = await db().select({ id: traders.id, businessName: traders.businessName }).from(traders);
  const traderMap = new Map(traderRows.map(t => [t.id, t.businessName] as const));

  const entries: ManagerActivityEntry[] = [];

  // Shift sign-ins (and sign-outs) — restricted to manager roles only.
  {
    const conds: SQL[] = [inArray(shiftSignIns.role, MANAGER_SHIFT_ROLES)];
    if (filters.marketId) conds.push(eq(shiftSignIns.marketId, filters.marketId));
    if (startStr) conds.push(gte(shiftSignIns.signInDate, startStr));
    if (endStr) conds.push(lte(shiftSignIns.signInDate, endStr));
    const rows = await db().select().from(shiftSignIns).where(and(...conds));
    for (const r of rows) {
      const inTs = `${r.signInDate}T${(r.signInTime || "00:00").padStart(5, "0")}:00`;
      entries.push({
        id: `shift-in-${r.id}`,
        actionType: "shift_sign_in",
        actionLabel: "Signed in",
        managerName: r.personName?.trim() || "Market Manager",
        marketId: r.marketId,
        marketName: marketMap.get(r.marketId) || null,
        timestamp: inTs,
        description: `Signed in${r.role ? ` as ${r.role}` : ""}${r.lateNotes ? ` — ${snippet(r.lateNotes, 60)}` : ""}`,
      });
      if (r.signOutTime) {
        const outTs = `${r.signInDate}T${r.signOutTime.padStart(5, "0")}:00`;
        entries.push({
          id: `shift-out-${r.id}`,
          actionType: "shift_sign_out",
          actionLabel: "Signed out",
          managerName: r.personName?.trim() || "Market Manager",
          marketId: r.marketId,
          marketName: marketMap.get(r.marketId) || null,
          timestamp: outTs,
          description: `Signed out${r.role ? ` from ${r.role} shift` : ""}`,
        });
      }
    }
  }

  // Trader checks (compliance checklist)
  {
    const conds: SQL[] = [eq(traderChecks.status, "submitted"), isNotNull(traderChecks.submittedAt)];
    if (filters.marketId) conds.push(eq(traderChecks.marketId, filters.marketId));
    if (startDate) conds.push(gte(traderChecks.submittedAt, startDate));
    if (endDate) conds.push(lte(traderChecks.submittedAt, endDate));
    const rows = await db().select().from(traderChecks).where(and(...conds));
    for (const r of rows) {
      if (!r.submittedAt) continue;
      const traderName = traderMap.get(r.traderId) || "trader";
      const isVisual = r.checkType === "visual";
      entries.push({
        id: `trader-check-${r.id}`,
        actionType: isVisual ? "visual_check" : "trader_check",
        actionLabel: isVisual ? "Visual check" : "Trader checklist",
        managerName: r.submittedBy?.trim() || "Market Manager",
        marketId: r.marketId,
        marketName: marketMap.get(r.marketId) || null,
        timestamp: r.submittedAt.toISOString(),
        description: isVisual
          ? `Logged visual check for ${traderName}${r.visualCheckNotes ? ` — ${snippet(r.visualCheckNotes, 60)}` : ""}`
          : `Completed trader checklist for ${traderName}`,
        traderId: r.traderId,
        traderName,
      });
    }
  }

  // Site diary entries
  {
    const conds: SQL[] = [];
    if (filters.marketId) conds.push(eq(siteDiaryEntries.marketId, filters.marketId));
    if (startDate) conds.push(gte(siteDiaryEntries.createdAt, startDate));
    if (endDate) conds.push(lte(siteDiaryEntries.createdAt, endDate));
    const rows = conds.length
      ? await db().select().from(siteDiaryEntries).where(and(...conds))
      : await db().select().from(siteDiaryEntries);
    for (const r of rows) {
      const isIncident = r.category === "incident";
      const titleText = r.title || snippet(r.content, 60);
      entries.push({
        id: `diary-${r.id}`,
        actionType: isIncident ? "incident" : "site_diary",
        actionLabel: isIncident ? "Incident logged" : "Site diary entry",
        managerName: r.author?.trim() || "Market Manager",
        marketId: r.marketId,
        marketName: marketMap.get(r.marketId) || null,
        timestamp: r.createdAt.toISOString(),
        description: isIncident
          ? `Logged incident: ${titleText}${r.severity ? ` [${r.severity}]` : ""}`
          : `Added site diary entry: ${titleText}`,
      });
    }
  }

  // Market checklists (opening/closing/packdown)
  {
    const conds: SQL[] = [isNotNull(marketChecklists.completedAt)];
    if (filters.marketId) conds.push(eq(marketChecklists.marketId, filters.marketId));
    if (startDate) conds.push(gte(marketChecklists.completedAt, startDate));
    if (endDate) conds.push(lte(marketChecklists.completedAt, endDate));
    const rows = await db().select().from(marketChecklists).where(and(...conds));
    for (const r of rows) {
      if (!r.completedAt) continue;
      entries.push({
        id: `checklist-${r.id}`,
        actionType: `checklist_${r.type}`,
        actionLabel: `${r.type.charAt(0).toUpperCase()}${r.type.slice(1)} checklist`,
        managerName: r.completedBy?.trim() || "Market Manager",
        marketId: r.marketId,
        marketName: marketMap.get(r.marketId) || null,
        timestamp: r.completedAt.toISOString(),
        description: `Completed ${r.type} site checklist`,
      });
    }
  }

  // Bomb checks
  {
    const conds: SQL[] = [];
    if (filters.marketId) conds.push(eq(bombChecks.marketId, filters.marketId));
    if (startDate) conds.push(gte(bombChecks.checkedAt, startDate));
    if (endDate) conds.push(lte(bombChecks.checkedAt, endDate));
    const rows = conds.length
      ? await db().select().from(bombChecks).where(and(...conds))
      : await db().select().from(bombChecks);
    for (const r of rows) {
      entries.push({
        id: `bomb-${r.id}`,
        actionType: "bomb_check",
        actionLabel: "Bomb check",
        managerName: r.checkedBy?.trim() || "Market Manager",
        marketId: r.marketId,
        marketName: marketMap.get(r.marketId) || null,
        timestamp: r.checkedAt.toISOString(),
        description: `Recorded bomb check for ${r.checkHour}${r.note ? ` — ${snippet(r.note, 60)}` : ""}`,
      });
    }
  }

  // Note: trader_check_ins are intentionally excluded — that table does not
  // record the manager who performed the check-in, so entries cannot be
  // attributed to a specific manager.
  //
  // Note: activity_logs are intentionally excluded — those rows do not carry
  // a market reference, so they cannot be attributed to a specific market.

  // Apply manager + actionType filters
  let filtered = entries;
  if (filters.managerName) {
    const target = filters.managerName.toLowerCase();
    filtered = filtered.filter(e => e.managerName.toLowerCase() === target);
  }
  if (filters.actionType) {
    filtered = filtered.filter(e => e.actionType === filters.actionType);
  }

  // Sort newest first
  filtered.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const total = filtered.length;
  const paged = filtered.slice(offset, offset + limit);

  // Distinct manager names from unfiltered entries (for filter dropdown)
  const managerSet = new Set<string>();
  for (const e of entries) {
    if (e.managerName) managerSet.add(e.managerName);
  }
  const managers = Array.from(managerSet).sort();

  return { entries: paged, total, managers };
}
