import {
  markets, marketCategories, stalls, traderMarketInvitations, marketDocuments,
  type Market, type InsertMarket,
  type MarketCategory, type InsertMarketCategory,
  type Stall, type InsertStall,
  type TraderMarketInvitation, type InsertTraderMarketInvitation,
  type MarketDocument, type InsertMarketDocument,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc } from "drizzle-orm";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";
import { encryptWifiPassword, decryptWifiPassword } from "../utils/wifiEncryption";

function decryptMarketWifi(market: Market): Market {
  if (market.wifiPassword) {
    const decrypted = decryptWifiPassword(market.wifiPassword);
    return { ...market, wifiPassword: decrypted };
  }
  return market;
}

function decryptMarketWifiList(marketsList: Market[]): Market[] {
  return marketsList.map(decryptMarketWifi);
}

function decryptCategoryWifi(category: MarketCategory): MarketCategory {
  if (category.wifiPassword) {
    const decrypted = decryptWifiPassword(category.wifiPassword);
    return { ...category, wifiPassword: decrypted };
  }
  return category;
}

function db() { return getDb(); }

export async function getAllMarketCategories(): Promise<MarketCategory[]> {
  const cached = cache.get<MarketCategory[]>(CACHE_KEYS.ALL_MARKET_CATEGORIES);
  if (cached) return cached;
  const result = await db().select().from(marketCategories).orderBy(marketCategories.name);
  const decrypted = result.map(decryptCategoryWifi);
  cache.set(CACHE_KEYS.ALL_MARKET_CATEGORIES, decrypted, CACHE_TTL.ALL_MARKET_CATEGORIES);
  return decrypted;
}

export async function getMarketCategoryById(id: string): Promise<MarketCategory | undefined> {
  const [category] = await db().select().from(marketCategories).where(eq(marketCategories.id, id));
  return category ? decryptCategoryWifi(category) : undefined;
}

export async function createMarketCategory(category: InsertMarketCategory): Promise<MarketCategory> {
  const data: InsertMarketCategory = { ...category };
  if (typeof data.wifiPassword === "string" && data.wifiPassword.length > 0) {
    data.wifiPassword = encryptWifiPassword(data.wifiPassword);
  }
  const [newCategory] = await db().insert(marketCategories).values(data).returning();
  cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
  return decryptCategoryWifi(newCategory);
}

export async function updateMarketCategory(id: string, category: Partial<InsertMarketCategory>): Promise<MarketCategory | undefined> {
  const data: Partial<InsertMarketCategory> = { ...category };
  if (typeof data.wifiPassword === "string" && data.wifiPassword.length > 0) {
    data.wifiPassword = encryptWifiPassword(data.wifiPassword);
  }
  const [updated] = await db()
    .update(marketCategories)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(marketCategories.id, id))
    .returning();
  cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
  return updated ? decryptCategoryWifi(updated) : undefined;
}

// Series helpers
export async function getMarketsBySeriesId(seriesId: string): Promise<Market[]> {
  const result = await db().select().from(markets).where(eq(markets.seriesId, seriesId)).orderBy(markets.date);
  return decryptMarketWifiList(result);
}

export async function bulkUpdateMarketsInSeries(
  seriesId: string,
  marketIds: string[],
  data: Partial<InsertMarket>
): Promise<Market[]> {
  if (marketIds.length === 0) return [];
  const update: Partial<InsertMarket> = { ...data };
  if (typeof update.wifiPassword === "string" && update.wifiPassword.length > 0) {
    update.wifiPassword = encryptWifiPassword(update.wifiPassword);
  }
  const result = await db()
    .update(markets)
    .set({ ...update, updatedAt: new Date() })
    .where(sql`${markets.seriesId} = ${seriesId} AND ${markets.id} = ANY(${marketIds}::varchar[])`)
    .returning();
  return decryptMarketWifiList(result);
}

export async function clearVenueFieldsOnMarkets(
  categoryId: string,
  marketIds: string[],
  fields: ("wifiName" | "wifiPassword" | "wasteFacilities" | "waterFacilities" | "loadingBays")[]
): Promise<Market[]> {
  if (marketIds.length === 0 || fields.length === 0) return [];
  const update: Record<string, null> = {};
  for (const f of fields) update[f] = null;
  const result = await db()
    .update(markets)
    .set({ ...update, updatedAt: new Date() })
    .where(sql`${markets.categoryId} = ${categoryId} AND ${markets.id} = ANY(${marketIds}::varchar[])`)
    .returning();
  return decryptMarketWifiList(result);
}

export async function deleteMarketCategory(id: string): Promise<boolean> {
  const result = await db().delete(marketCategories).where(eq(marketCategories.id, id)).returning();
  cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
  return result.length > 0;
}

export async function getAllMarkets(limit?: number, offset?: number): Promise<Market[]> {
  const base = db().select().from(markets).orderBy(markets.date);
  let result: Market[];
  if (limit !== undefined && offset !== undefined) result = await base.limit(limit).offset(offset);
  else if (limit !== undefined) result = await base.limit(limit);
  else if (offset !== undefined) result = await base.offset(offset);
  else result = await base;
  return decryptMarketWifiList(result);
}

export async function getMarketById(id: string): Promise<Market | undefined> {
  const [market] = await db().select().from(markets).where(eq(markets.id, id));
  return market ? decryptMarketWifi(market) : undefined;
}

export async function getMarketsByOrganiserId(organiserId: string): Promise<Market[]> {
  const result = await db().select().from(markets).where(eq(markets.organiserId, organiserId)).orderBy(markets.date);
  return decryptMarketWifiList(result);
}

export async function getMarketsByCategoryId(categoryId: string): Promise<Market[]> {
  const result = await db().select().from(markets).where(eq(markets.categoryId, categoryId)).orderBy(markets.date);
  return decryptMarketWifiList(result);
}

export async function createMarket(market: InsertMarket): Promise<Market> {
  const data = { ...market };
  if (data.wifiPassword) {
    data.wifiPassword = encryptWifiPassword(data.wifiPassword);
  }
  const [newMarket] = await db().insert(markets).values(data).returning();
  return decryptMarketWifi(newMarket);
}

export async function updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined> {
  const data = { ...market };
  if (data.wifiPassword) {
    data.wifiPassword = encryptWifiPassword(data.wifiPassword);
  }
  const [updated] = await db()
    .update(markets)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(markets.id, id))
    .returning();
  return updated ? decryptMarketWifi(updated) : undefined;
}

export async function deleteMarket(id: string): Promise<boolean> {
  const result = await db().delete(markets).where(eq(markets.id, id)).returning();
  return result.length > 0;
}

export async function getStallsByCategoryId(categoryId: string): Promise<Stall[]> {
  return await db().select().from(stalls).where(eq(stalls.categoryId, categoryId)).orderBy(stalls.number);
}

export async function getStallById(id: string): Promise<Stall | undefined> {
  const [stall] = await db().select().from(stalls).where(eq(stalls.id, id));
  return stall || undefined;
}

export async function createStall(stall: InsertStall): Promise<Stall> {
  const [created] = await db().insert(stalls).values(stall).returning();
  return created;
}

export async function updateStall(id: string, stall: Partial<InsertStall>): Promise<Stall | undefined> {
  const [updated] = await db()
    .update(stalls)
    .set({ ...stall, updatedAt: new Date() })
    .where(eq(stalls.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteStall(id: string): Promise<boolean> {
  const result = await db().delete(stalls).where(eq(stalls.id, id)).returning();
  return result.length > 0;
}

export async function getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]> {
  return await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.traderId, traderId));
}

export async function getInvitationById(id: string): Promise<TraderMarketInvitation | undefined> {
  const [inv] = await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.id, id));
  return inv || undefined;
}

export async function getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]> {
  return await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.marketId, marketId));
}

export async function getAllInvitations(): Promise<TraderMarketInvitation[]> {
  return await db().select().from(traderMarketInvitations);
}

export async function createInvitation(invitation: InsertTraderMarketInvitation & { status?: 'pending' | 'accepted' | 'declined'; respondedAt?: Date }): Promise<TraderMarketInvitation> {
  const [newInvitation] = await db().insert(traderMarketInvitations).values(invitation).returning();
  return newInvitation;
}

export async function updateInvitation(id: string, invitation: Partial<InsertTraderMarketInvitation>): Promise<TraderMarketInvitation | undefined> {
  const [updated] = await db()
    .update(traderMarketInvitations)
    .set({ ...invitation, respondedAt: new Date() })
    .where(eq(traderMarketInvitations.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteInvitation(id: string): Promise<boolean> {
  const result = await db().delete(traderMarketInvitations).where(eq(traderMarketInvitations.id, id)).returning();
  return result.length > 0;
}

export async function deleteInvitationByTraderAndMarket(traderId: string, marketId: string): Promise<boolean> {
  const result = await db().delete(traderMarketInvitations)
    .where(sql`${traderMarketInvitations.traderId} = ${traderId} AND ${traderMarketInvitations.marketId} = ${marketId}`)
    .returning();
  return result.length > 0;
}

export async function getMarketDocuments(marketId: string): Promise<MarketDocument[]> {
  return await db().select().from(marketDocuments).where(eq(marketDocuments.marketId, marketId)).orderBy(marketDocuments.uploadedAt);
}

export async function getMarketDocumentsByType(marketId: string, documentType: string): Promise<MarketDocument[]> {
  return await db().select().from(marketDocuments)
    .where(and(eq(marketDocuments.marketId, marketId), eq(marketDocuments.documentType, documentType)))
    .orderBy(marketDocuments.uploadedAt);
}

export async function createMarketDocument(doc: InsertMarketDocument): Promise<MarketDocument> {
  const [created] = await db().insert(marketDocuments).values(doc).returning();
  return created;
}

export async function deleteMarketDocument(id: string): Promise<boolean> {
  const result = await db().delete(marketDocuments).where(eq(marketDocuments.id, id)).returning();
  return result.length > 0;
}
