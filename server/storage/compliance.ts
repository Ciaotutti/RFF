import {
  complianceDocuments, traders, documentTypeDefinitions, traderCustomDocumentCategories,
  type ComplianceDocument, type InsertComplianceDocument,
  type DocumentTypeDefinition, type InsertDocumentTypeDefinition,
  type TraderCustomDocumentCategory, type InsertTraderCustomDocumentCategory,
  type Trader,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc, isNotNull, lte, gte, asc } from "drizzle-orm";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";

function db() { return getDb(); }

// Document type definition operations
export async function getAllDocumentTypeDefinitions(): Promise<DocumentTypeDefinition[]> {
  return await db().select().from(documentTypeDefinitions)
    .orderBy(asc(documentTypeDefinitions.sortOrder), asc(documentTypeDefinitions.label));
}

export async function getActiveDocumentTypeDefinitions(): Promise<DocumentTypeDefinition[]> {
  return await db().select().from(documentTypeDefinitions)
    .where(eq(documentTypeDefinitions.active, true))
    .orderBy(asc(documentTypeDefinitions.sortOrder), asc(documentTypeDefinitions.label));
}

export async function getDocumentTypeDefinitionById(id: string): Promise<DocumentTypeDefinition | undefined> {
  const [row] = await db().select().from(documentTypeDefinitions).where(eq(documentTypeDefinitions.id, id));
  return row || undefined;
}

export async function getDocumentTypeDefinitionByKey(key: string): Promise<DocumentTypeDefinition | undefined> {
  const [row] = await db().select().from(documentTypeDefinitions).where(eq(documentTypeDefinitions.key, key));
  return row || undefined;
}

export async function createDocumentTypeDefinition(data: InsertDocumentTypeDefinition): Promise<DocumentTypeDefinition> {
  const [created] = await db().insert(documentTypeDefinitions).values(data).returning();
  return created;
}

export async function updateDocumentTypeDefinition(id: string, data: Partial<InsertDocumentTypeDefinition>): Promise<DocumentTypeDefinition | undefined> {
  const [updated] = await db().update(documentTypeDefinitions)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(documentTypeDefinitions.id, id))
    .returning();
  return updated || undefined;
}

// Per-trader custom document category operations
export async function getTraderCustomDocumentCategories(traderId: string): Promise<TraderCustomDocumentCategory[]> {
  return await db().select().from(traderCustomDocumentCategories)
    .where(eq(traderCustomDocumentCategories.traderId, traderId))
    .orderBy(asc(traderCustomDocumentCategories.label));
}

export async function getTraderCustomDocumentCategoryById(id: string): Promise<TraderCustomDocumentCategory | undefined> {
  const [row] = await db().select().from(traderCustomDocumentCategories)
    .where(eq(traderCustomDocumentCategories.id, id));
  return row || undefined;
}

export async function getTraderCustomDocumentCategoryByKey(traderId: string, key: string): Promise<TraderCustomDocumentCategory | undefined> {
  const [row] = await db().select().from(traderCustomDocumentCategories)
    .where(and(eq(traderCustomDocumentCategories.traderId, traderId), eq(traderCustomDocumentCategories.key, key)));
  return row || undefined;
}

export async function createTraderCustomDocumentCategory(data: InsertTraderCustomDocumentCategory): Promise<TraderCustomDocumentCategory> {
  const [created] = await db().insert(traderCustomDocumentCategories).values(data).returning();
  return created;
}

export async function deleteTraderCustomDocumentCategory(id: string): Promise<boolean> {
  const result = await db().delete(traderCustomDocumentCategories).where(eq(traderCustomDocumentCategories.id, id)).returning();
  return result.length > 0;
}

export async function getDocumentsByTraderId(traderId: string): Promise<ComplianceDocument[]> {
  return await db().select().from(complianceDocuments)
    .where(eq(complianceDocuments.traderId, traderId))
    .orderBy(complianceDocuments.documentType);
}

export async function getDocumentById(id: string): Promise<ComplianceDocument | undefined> {
  const [document] = await db().select().from(complianceDocuments).where(eq(complianceDocuments.id, id));
  return document || undefined;
}


export async function createDocument(document: InsertComplianceDocument): Promise<ComplianceDocument> {
  const [created] = await db().insert(complianceDocuments).values(document).returning();
  cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
  return created;
}

export async function updateDocument(id: string, document: Partial<InsertComplianceDocument>): Promise<ComplianceDocument | undefined> {
  const [updated] = await db().update(complianceDocuments)
    .set(document)
    .where(eq(complianceDocuments.id, id))
    .returning();
  cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
  return updated || undefined;
}

export async function deleteDocument(id: string): Promise<boolean> {
  const result = await db().delete(complianceDocuments).where(eq(complianceDocuments.id, id)).returning();
  cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
  return result.length > 0;
}

export async function getExpiringDocuments(withinDays: number): Promise<ComplianceDocument[]> {
  const now = new Date().toISOString().split('T')[0];
  const future = new Date(Date.now() + withinDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  return await db().select().from(complianceDocuments)
    .where(
      and(
        isNotNull(complianceDocuments.expiryDate),
        sql`${complianceDocuments.expiryDate} >= ${now}`,
        sql`${complianceDocuments.expiryDate} <= ${future}`
      )
    )
    .orderBy(complianceDocuments.expiryDate);
}

export async function getAllComplianceDocuments(limit?: number, offset?: number): Promise<ComplianceDocument[]> {
  const base = db().select().from(complianceDocuments);
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getComplianceMap(): Promise<Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }>> {
  const now = new Date().toISOString().split('T')[0];
  const rows = await db().select({
    traderId: complianceDocuments.traderId,
    documentType: complianceDocuments.documentType,
    hasApproved: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.status} = 'approved')::int`,
    hasValidApproved: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.status} = 'approved' AND (${complianceDocuments.expiryDate} IS NULL OR ${complianceDocuments.expiryDate} >= ${now}))::int`,
    hasExpiredDoc: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.expiryDate} IS NOT NULL AND ${complianceDocuments.expiryDate} < ${now})::int`,
  }).from(complianceDocuments).groupBy(complianceDocuments.traderId, complianceDocuments.documentType);

  const map: Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }> = {};
  for (const row of rows) {
    if (!map[row.traderId]) {
      map[row.traderId] = { hasExpired: false, expiredCount: 0, approvedCount: 0, totalCount: 0 };
    }
    const entry = map[row.traderId];
    entry.totalCount++;
    if (row.hasApproved > 0) entry.approvedCount++;
    const typeExpired = row.hasExpiredDoc > 0 && row.hasValidApproved === 0;
    if (typeExpired) {
      entry.expiredCount++;
      entry.hasExpired = true;
    }
  }
  return map;
}

export async function getAllPendingDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]> {
  const results = await db().select()
    .from(complianceDocuments)
    .innerJoin(traders, eq(complianceDocuments.traderId, traders.id))
    .where(eq(complianceDocuments.status, 'pending'))
    .orderBy(desc(complianceDocuments.uploadedAt));
  return results.map(r => ({
    ...r.compliance_documents,
    trader: r.traders
  }));
}

export async function getAllExpiredDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]> {
  const now = new Date().toISOString().split('T')[0];
  const results = await db().select()
    .from(complianceDocuments)
    .innerJoin(traders, eq(complianceDocuments.traderId, traders.id))
    .where(sql`${complianceDocuments.expiryDate} IS NOT NULL AND ${complianceDocuments.expiryDate} < ${now}`)
    .orderBy(complianceDocuments.expiryDate);
  return results.map(r => ({
    ...r.compliance_documents,
    trader: r.traders
  }));
}

export async function getDocumentStats(): Promise<{ pending: number; expired: number; approved: number }> {
  const cached = cache.get<{ pending: number; expired: number; approved: number }>(CACHE_KEYS.DOCUMENT_STATS);
  if (cached) return cached;

  const now = new Date().toISOString().split('T')[0];
  const [result] = await db().select({
    pending: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.status} = 'pending')::int`,
    expired: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.expiryDate} IS NOT NULL AND ${complianceDocuments.expiryDate} < ${now})::int`,
    approved: sql<number>`count(*) FILTER (WHERE ${complianceDocuments.status} = 'approved')::int`,
  }).from(complianceDocuments);

  const stats = {
    pending: result?.pending || 0,
    expired: result?.expired || 0,
    approved: result?.approved || 0
  };
  cache.set(CACHE_KEYS.DOCUMENT_STATS, stats, CACHE_TTL.DOCUMENT_STATS);
  return stats;
}

export async function reviewDocument(id: string, status: string, reviewNotes?: string, reviewer?: { id: string; name: string }): Promise<ComplianceDocument | undefined> {
  const [updated] = await db().update(complianceDocuments)
    .set({
      status,
      reviewNotes: reviewNotes || null,
      reviewedAt: new Date(),
      reviewedByUserId: reviewer?.id ?? null,
      reviewedByName: reviewer?.name ?? null,
    })
    .where(eq(complianceDocuments.id, id))
    .returning();
  cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
  return updated || undefined;
}
