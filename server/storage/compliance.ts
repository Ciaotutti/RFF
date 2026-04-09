import {
  complianceDocuments, traders,
  type ComplianceDocument, type InsertComplianceDocument,
  type Trader,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc, isNotNull, lte, gte } from "drizzle-orm";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";

function db() { return getDb(); }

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

export async function reviewDocument(id: string, status: string, reviewNotes?: string): Promise<ComplianceDocument | undefined> {
  const [updated] = await db().update(complianceDocuments)
    .set({
      status,
      reviewNotes: reviewNotes || null,
      reviewedAt: new Date()
    })
    .where(eq(complianceDocuments.id, id))
    .returning();
  cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
  return updated || undefined;
}
