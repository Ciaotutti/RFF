import {
  traders, traderStaff, staffInductions, traderNotes, traderIssuePhotos,
  traderCategoryAccess, marketCategories, markets, traderMarketInvitations, traderInterestRequests,
  type Trader, type InsertTrader, type TraderListItem,
  type TraderStaff as TraderStaffType, type InsertTraderStaff,
  type StaffInduction, type InsertStaffInduction,
  type TraderNote, type InsertTraderNote,
  type TraderIssuePhoto, type InsertTraderIssuePhoto,
  type TraderCategoryAccess, type InsertTraderCategoryAccess,
  type MarketCategory, type Market,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, or, ilike, sql, inArray, and, not, exists, desc } from "drizzle-orm";
import { hashToken } from "../utils/tokenHash";
import { decryptWifiPassword } from "../utils/wifiEncryption";

function decryptMarketWifi(market: Market): Market {
  if (market.wifiPassword) {
    const decrypted = decryptWifiPassword(market.wifiPassword);
    return { ...market, wifiPassword: decrypted };
  }
  return market;
}

function db() { return getDb(); }

export async function getAllTraders(limit?: number, offset?: number): Promise<Trader[]> {
  const base = db().select().from(traders).orderBy(traders.businessName);
  if (limit !== undefined && offset !== undefined) {
    return await base.limit(limit).offset(offset);
  } else if (limit !== undefined) {
    return await base.limit(limit);
  } else if (offset !== undefined) {
    return await base.offset(offset);
  }
  return await base;
}

export async function getAllTradersForList(limit?: number, offset?: number): Promise<TraderListItem[]> {
  const base = db().select({
    id: traders.id,
    businessName: traders.businessName,
    contactName: traders.contactName,
    email: traders.email,
    status: traders.status,
    category: traders.category,
    primaryTag: traders.primaryTag,
    dietaryOptions: traders.dietaryOptions,
    powerRequirements: traders.powerRequirements,
    stallSize: traders.stallSize,
    qualityStandards: traders.qualityStandards,
    waterRequired: traders.waterRequired,
    gasUsage: traders.gasUsage,
    needsReviewFields: traders.needsReviewFields,
  }).from(traders).orderBy(traders.businessName);
  if (limit !== undefined && offset !== undefined) {
    return await base.limit(limit).offset(offset);
  } else if (limit !== undefined) {
    return await base.limit(limit);
  } else if (offset !== undefined) {
    return await base.offset(offset);
  }
  return await base;
}

export async function getTraderById(id: string): Promise<Trader | undefined> {
  const [trader] = await db().select().from(traders).where(eq(traders.id, id));
  return trader || undefined;
}

export async function getTradersByIds(ids: string[]): Promise<Trader[]> {
  if (ids.length === 0) return [];
  return await db().select().from(traders).where(inArray(traders.id, ids));
}

export async function getTraderByEmail(email: string): Promise<Trader | undefined> {
  const [trader] = await db().select().from(traders).where(eq(traders.email, email.toLowerCase()));
  return trader || undefined;
}

export async function getTradersByEmails(emails: string[]): Promise<Trader[]> {
  if (emails.length === 0) return [];
  const normalised = Array.from(new Set(emails.map(e => e.toLowerCase())));
  return await db().select().from(traders).where(inArray(traders.email, normalised));
}

export async function getTraderByAuth0UserId(auth0UserId: string): Promise<Trader | undefined> {
  const [trader] = await db().select().from(traders).where(eq(traders.auth0UserId, auth0UserId));
  return trader || undefined;
}

export async function getTraderByInviteToken(token: string): Promise<Trader | undefined> {
  const hashed = hashToken(token);
  const [trader] = await db().select().from(traders).where(eq(traders.inviteToken, hashed));
  return trader || undefined;
}

export async function createTrader(trader: InsertTrader): Promise<Trader> {
  const [newTrader] = await db().insert(traders).values({ ...trader, email: trader.email.toLowerCase() }).returning();
  return newTrader;
}

export async function bulkCreateTraders(traderList: InsertTrader[]): Promise<Trader[]> {
  if (traderList.length === 0) return [];
  const { db: rawDb } = await import("../db");
  return await rawDb.transaction(async (tx) => {
    const values = traderList.map(t => ({ ...t, email: t.email.toLowerCase() }));
    const BATCH_SIZE = 100;
    const results: Trader[] = [];
    for (let i = 0; i < values.length; i += BATCH_SIZE) {
      const batch = values.slice(i, i + BATCH_SIZE);
      const created = await tx.insert(traders).values(batch).returning();
      results.push(...created);
    }
    return results;
  });
}

export async function updateTrader(id: string, trader: Partial<InsertTrader> & { inviteToken?: string | null; encryptedInviteToken?: string | null }): Promise<Trader | undefined> {
  const [updated] = await db()
    .update(traders)
    .set({ ...trader, updatedAt: new Date() })
    .where(eq(traders.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteTrader(id: string): Promise<boolean> {
  const result = await db().delete(traders).where(eq(traders.id, id)).returning();
  return result.length > 0;
}

export async function searchTraders(query: string): Promise<Trader[]> {
  return await db()
    .select()
    .from(traders)
    .where(
      or(
        ilike(traders.businessName, `%${query}%`),
        ilike(traders.contactName, `%${query}%`),
        ilike(traders.email, `%${query}%`)
      )
    )
    .orderBy(traders.businessName);
}

export async function getCategoryAccessByTraderId(traderId: string): Promise<TraderCategoryAccess[]> {
  return await db().select().from(traderCategoryAccess).where(eq(traderCategoryAccess.traderId, traderId));
}

export async function getCategoryAccessByCategoryId(categoryId: string): Promise<TraderCategoryAccess[]> {
  return await db().select().from(traderCategoryAccess).where(eq(traderCategoryAccess.categoryId, categoryId));
}

export async function getAllCategoryAccess(): Promise<TraderCategoryAccess[]> {
  return await db().select().from(traderCategoryAccess);
}

export async function createCategoryAccess(access: InsertTraderCategoryAccess): Promise<TraderCategoryAccess> {
  const [newAccess] = await db().insert(traderCategoryAccess).values(access).returning();
  return newAccess;
}

export async function updateCategoryAccessTags(traderId: string, categoryId: string, tags: { primaryTag?: string | null; subTags?: string | null }): Promise<TraderCategoryAccess | undefined> {
  const [updated] = await db()
    .update(traderCategoryAccess)
    .set(tags)
    .where(and(
      eq(traderCategoryAccess.traderId, traderId),
      eq(traderCategoryAccess.categoryId, categoryId)
    ))
    .returning();
  return updated || undefined;
}

export async function deleteCategoryAccess(traderId: string, categoryId: string): Promise<boolean> {
  const result = await db().delete(traderCategoryAccess)
    .where(and(
      eq(traderCategoryAccess.traderId, traderId),
      eq(traderCategoryAccess.categoryId, categoryId)
    ))
    .returning();
  return result.length > 0;
}

export async function getCategoriesForTrader(traderId: string): Promise<MarketCategory[]> {
  const results = await db().select({
    id: marketCategories.id,
    name: marketCategories.name,
    description: marketCategories.description,
    location: marketCategories.location,
    siteContacts: marketCategories.siteContacts,
    locked: marketCategories.locked,
    marketManualUrl: marketCategories.marketManualUrl,
    marketManualFileName: marketCategories.marketManualFileName,
    codeOfConductUrl: marketCategories.codeOfConductUrl,
    codeOfConductFileName: marketCategories.codeOfConductFileName,
    floorplanUrl: marketCategories.floorplanUrl,
    floorplanFileName: marketCategories.floorplanFileName,
    emergencyContacts: marketCategories.emergencyContacts,
    keyLocations: marketCategories.keyLocations,
    quickReference: marketCategories.quickReference,
    wifiName: marketCategories.wifiName,
    wifiPassword: marketCategories.wifiPassword,
    wasteFacilities: marketCategories.wasteFacilities,
    waterFacilities: marketCategories.waterFacilities,
    loadingBays: marketCategories.loadingBays,
    createdAt: marketCategories.createdAt,
    updatedAt: marketCategories.updatedAt,
  })
    .from(traderCategoryAccess)
    .innerJoin(marketCategories, eq(traderCategoryAccess.categoryId, marketCategories.id))
    .where(eq(traderCategoryAccess.traderId, traderId))
    .orderBy(marketCategories.name);
  return results;
}

export async function getMarketsForTrader(traderId: string): Promise<Market[]> {
  const results = await db().selectDistinctOn([markets.id], {
    id: markets.id,
    organiserId: markets.organiserId,
    categoryId: markets.categoryId,
    name: markets.name,
    description: markets.description,
    location: markets.location,
    date: markets.date,
    endDate: markets.endDate,
    startTime: markets.startTime,
    endTime: markets.endTime,
    capacity: markets.capacity,
    status: markets.status,
    cancellationReason: markets.cancellationReason,
    wasteFacilities: markets.wasteFacilities,
    waterFacilities: markets.waterFacilities,
    loadingBays: markets.loadingBays,
    keyContactDetails: markets.keyContactDetails,
    wifiName: markets.wifiName,
    wifiPassword: markets.wifiPassword,
    seriesId: markets.seriesId,
    createdAt: markets.createdAt,
    updatedAt: markets.updatedAt,
  })
    .from(traderCategoryAccess)
    .innerJoin(marketCategories, eq(traderCategoryAccess.categoryId, marketCategories.id))
    .innerJoin(markets, eq(markets.categoryId, marketCategories.id))
    .where(eq(traderCategoryAccess.traderId, traderId))
    .orderBy(markets.id, markets.date);
  return results.map(decryptMarketWifi);
}

export async function getAcceptedMarketsForTrader(traderId: string): Promise<Market[]> {
  const result = await db().select({
    id: markets.id,
    organiserId: markets.organiserId,
    categoryId: markets.categoryId,
    name: markets.name,
    description: markets.description,
    location: markets.location,
    date: markets.date,
    endDate: markets.endDate,
    startTime: markets.startTime,
    endTime: markets.endTime,
    capacity: markets.capacity,
    status: markets.status,
    cancellationReason: markets.cancellationReason,
    wasteFacilities: markets.wasteFacilities,
    waterFacilities: markets.waterFacilities,
    loadingBays: markets.loadingBays,
    keyContactDetails: markets.keyContactDetails,
    wifiName: markets.wifiName,
    wifiPassword: markets.wifiPassword,
    seriesId: markets.seriesId,
    createdAt: markets.createdAt,
    updatedAt: markets.updatedAt,
  })
    .from(traderMarketInvitations)
    .innerJoin(markets, eq(traderMarketInvitations.marketId, markets.id))
    .where(and(
      eq(traderMarketInvitations.traderId, traderId),
      eq(traderMarketInvitations.status, 'accepted')
    ))
    .orderBy(markets.date);
  return result.map(decryptMarketWifi);
}

export async function getRelevantMarketsForTrader(traderId: string): Promise<{ market: Market; invitationStatus: string }[]> {
  const results = await db().select({
    market: markets,
    invitationStatus: traderMarketInvitations.status,
  })
    .from(traderMarketInvitations)
    .innerJoin(markets, eq(traderMarketInvitations.marketId, markets.id))
    .where(eq(traderMarketInvitations.traderId, traderId))
    .orderBy(markets.date);
  return results.map(r => ({
    market: decryptMarketWifi(r.market),
    invitationStatus: r.invitationStatus || 'pending',
  }));
}

export async function getAvailableMarketsForTrader(traderId: string): Promise<Market[]> {
  const results = await db().select({ market: markets })
    .from(traderCategoryAccess)
    .innerJoin(markets, eq(markets.categoryId, traderCategoryAccess.categoryId))
    .where(and(
      eq(traderCategoryAccess.traderId, traderId),
      not(exists(
        db().select({ one: sql`1` })
          .from(traderMarketInvitations)
          .where(and(
            eq(traderMarketInvitations.traderId, traderId),
            eq(traderMarketInvitations.marketId, markets.id)
          ))
      )),
      not(exists(
        db().select({ one: sql`1` })
          .from(traderInterestRequests)
          .where(and(
            eq(traderInterestRequests.traderId, traderId),
            eq(traderInterestRequests.marketId, markets.id),
            eq(traderInterestRequests.status, 'pending')
          ))
      ))
    ))
    .orderBy(markets.date);
  return results.map(r => decryptMarketWifi(r.market));
}

export async function getStaffByTraderId(traderId: string): Promise<TraderStaffType[]> {
  return await db().select().from(traderStaff)
    .where(eq(traderStaff.traderId, traderId))
    .orderBy(traderStaff.name);
}

export async function getStaffById(id: string): Promise<TraderStaffType | undefined> {
  const [staff] = await db().select().from(traderStaff).where(eq(traderStaff.id, id));
  return staff || undefined;
}

export async function createStaff(staff: InsertTraderStaff): Promise<TraderStaffType> {
  const [newStaff] = await db().insert(traderStaff).values(staff).returning();
  return newStaff;
}

export async function updateStaff(id: string, data: Partial<InsertTraderStaff>): Promise<TraderStaffType | undefined> {
  const [updated] = await db().update(traderStaff)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(traderStaff.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteStaff(id: string): Promise<boolean> {
  await db().delete(staffInductions).where(eq(staffInductions.staffId, id));
  const result = await db().delete(traderStaff).where(eq(traderStaff.id, id));
  return (result.rowCount ?? 0) > 0;
}

export async function getInductionsByStaffId(staffId: string): Promise<StaffInduction[]> {
  return await db().select().from(staffInductions)
    .where(eq(staffInductions.staffId, staffId));
}

export async function getInductionsByStaffIds(staffIds: string[]): Promise<StaffInduction[]> {
  if (staffIds.length === 0) return [];
  return await db().select().from(staffInductions)
    .where(inArray(staffInductions.staffId, staffIds));
}

export async function getInductionsByTraderId(traderId: string): Promise<StaffInduction[]> {
  return await db().select({
    id: staffInductions.id,
    staffId: staffInductions.staffId,
    categoryId: staffInductions.categoryId,
    status: staffInductions.status,
    completedAt: staffInductions.completedAt,
    createdAt: staffInductions.createdAt,
    updatedAt: staffInductions.updatedAt,
  })
    .from(staffInductions)
    .innerJoin(traderStaff, eq(staffInductions.staffId, traderStaff.id))
    .where(eq(traderStaff.traderId, traderId));
}

export async function createInduction(induction: InsertStaffInduction): Promise<StaffInduction> {
  const [newInduction] = await db().insert(staffInductions).values(induction).returning();
  return newInduction;
}

export async function getInductionById(id: string): Promise<StaffInduction | undefined> {
  const [induction] = await db().select().from(staffInductions).where(eq(staffInductions.id, id));
  return induction || undefined;
}

export async function updateInduction(id: string, data: Partial<InsertStaffInduction>): Promise<StaffInduction | undefined> {
  const completedAt = (data.status === 'completed' && !data.completedAt) ? new Date() : data.completedAt;
  const [updated] = await db().update(staffInductions)
    .set({ ...data, updatedAt: new Date(), ...(completedAt !== undefined ? { completedAt } : {}) })
    .where(eq(staffInductions.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteInduction(id: string): Promise<boolean> {
  const result = await db().delete(staffInductions).where(eq(staffInductions.id, id));
  return (result.rowCount ?? 0) > 0;
}

export async function getTraderNotes(traderId: string): Promise<TraderNote[]> {
  return await db().select().from(traderNotes)
    .where(eq(traderNotes.traderId, traderId))
    .orderBy(desc(traderNotes.createdAt));
}

export async function createTraderNote(note: InsertTraderNote): Promise<TraderNote> {
  const [newNote] = await db().insert(traderNotes).values(note).returning();
  return newNote;
}

export async function getIssuePhotosByTraderId(traderId: string): Promise<TraderIssuePhoto[]> {
  return await db().select().from(traderIssuePhotos)
    .where(eq(traderIssuePhotos.traderId, traderId))
    .orderBy(desc(traderIssuePhotos.createdAt));
}

export async function getIssuePhotosByNoteId(traderNoteId: string): Promise<TraderIssuePhoto[]> {
  return await db().select().from(traderIssuePhotos)
    .where(eq(traderIssuePhotos.traderNoteId, traderNoteId))
    .orderBy(desc(traderIssuePhotos.createdAt));
}

export async function getIssuePhotosByScorecardNoteId(scorecardNoteId: string): Promise<TraderIssuePhoto[]> {
  return await db().select().from(traderIssuePhotos)
    .where(eq(traderIssuePhotos.scorecardNoteId, scorecardNoteId))
    .orderBy(desc(traderIssuePhotos.createdAt));
}

export async function getIssuePhotoById(id: string): Promise<TraderIssuePhoto | undefined> {
  const [photo] = await db().select().from(traderIssuePhotos).where(eq(traderIssuePhotos.id, id));
  return photo || undefined;
}

export async function createIssuePhoto(photo: InsertTraderIssuePhoto): Promise<TraderIssuePhoto> {
  const [created] = await db().insert(traderIssuePhotos).values(photo).returning();
  return created;
}

export async function deleteIssuePhoto(id: string): Promise<boolean> {
  const result = await db().delete(traderIssuePhotos).where(eq(traderIssuePhotos.id, id)).returning();
  return result.length > 0;
}
