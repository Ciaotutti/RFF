import {
  users, staffMembers, traders, traderApplications,
  activityLogs, calendarEvents, passwordResetTokens,
  traderInterestRequests, applicationMessages,
  hsChecklistTemplate, siteChecksTemplate,
  type User, type InsertUser,
  type StaffMember, type InsertStaffMember,
  type ActivityLog, type InsertActivityLog,
  type CalendarEvent, type InsertCalendarEvent,
  type PasswordResetToken,
  type TraderInterestRequest, type InsertTraderInterestRequest,
  type TraderApplication, type InsertTraderApplication, type TraderApplicationListItem,
  type ApplicationMessage, type InsertApplicationMessage,
  type HsChecklistTemplate, type SiteChecksTemplate,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc, lt, isNull } from "drizzle-orm";
import { hashToken } from "../utils/tokenHash";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";

function db() { return getDb(); }

export async function getUser(id: string): Promise<User | undefined> {
  const [user] = await db().select().from(users).where(eq(users.id, id));
  return user || undefined;
}

export async function getUserByUsername(username: string): Promise<User | undefined> {
  const [user] = await db().select().from(users).where(eq(users.username, username));
  return user || undefined;
}

export async function createUser(insertUser: InsertUser): Promise<User> {
  const [user] = await db().insert(users).values(insertUser).returning();
  return user;
}

export async function getAllStaffMembers(): Promise<StaffMember[]> {
  return await db().select().from(staffMembers).orderBy(desc(staffMembers.createdAt));
}

export async function getStaffMemberById(id: string): Promise<StaffMember | undefined> {
  const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.id, id));
  return staff || undefined;
}

export async function getStaffMemberByEmail(email: string): Promise<StaffMember | undefined> {
  const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.email, email.toLowerCase()));
  return staff || undefined;
}

export async function getStaffMemberByInviteToken(token: string): Promise<StaffMember | undefined> {
  const hashed = hashToken(token);
  const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.inviteToken, hashed));
  return staff || undefined;
}

export async function getStaffMemberByAuth0UserId(auth0UserId: string): Promise<StaffMember | undefined> {
  const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.auth0UserId, auth0UserId));
  return staff || undefined;
}

export async function createStaffMember(staff: InsertStaffMember): Promise<StaffMember> {
  const [created] = await db().insert(staffMembers).values({ ...staff, email: staff.email.toLowerCase() }).returning();
  return created;
}

export async function updateStaffMember(id: string, staff: Partial<InsertStaffMember> & { inviteToken?: string | null; encryptedInviteToken?: string | null }): Promise<StaffMember | undefined> {
  const [updated] = await db()
    .update(staffMembers)
    .set({ ...staff, updatedAt: new Date() })
    .where(eq(staffMembers.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteStaffMember(id: string): Promise<boolean> {
  const result = await db().delete(staffMembers).where(eq(staffMembers.id, id)).returning();
  return result.length > 0;
}

export async function isEmailInUse(email: string): Promise<{ inUse: boolean; usedBy?: string }> {
  const normalizedEmail = email.toLowerCase();
  const [existingStaff] = await db().select({ id: staffMembers.id }).from(staffMembers).where(eq(staffMembers.email, normalizedEmail));
  if (existingStaff) return { inUse: true, usedBy: "staff member" };
  const [existingTrader] = await db().select({ id: traders.id }).from(traders).where(eq(traders.email, normalizedEmail));
  if (existingTrader) return { inUse: true, usedBy: "trader" };
  const [existingApp] = await db().select({ id: traderApplications.id }).from(traderApplications).where(eq(traderApplications.email, normalizedEmail));
  if (existingApp) return { inUse: true, usedBy: "trader application" };
  return { inUse: false };
}

export async function checkEmailsInUse(emails: string[]): Promise<Set<string>> {
  if (emails.length === 0) return new Set();
  const { inArray } = await import("drizzle-orm");
  const normalized = emails.map(e => e.toLowerCase());

  const [staffRows, traderRows, appRows] = await Promise.all([
    db().select({ email: staffMembers.email }).from(staffMembers).where(inArray(staffMembers.email, normalized)),
    db().select({ email: traders.email }).from(traders).where(inArray(traders.email, normalized)),
    db().select({ email: traderApplications.email }).from(traderApplications).where(inArray(traderApplications.email, normalized)),
  ]);

  const usedEmails = new Set<string>();
  for (const row of staffRows) usedEmails.add(row.email.toLowerCase());
  for (const row of traderRows) usedEmails.add(row.email.toLowerCase());
  for (const row of appRows) usedEmails.add(row.email.toLowerCase());
  return usedEmails;
}

export async function createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
  const [created] = await db().insert(activityLogs).values(log).returning();
  cache.invalidate(CACHE_KEYS.ACTIVITY_LOG_COUNT);
  return created;
}

export async function getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
  return await db().select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit).offset(offset);
}

export async function getActivityLogCount(): Promise<number> {
  const cached = cache.get<number>(CACHE_KEYS.ACTIVITY_LOG_COUNT);
  if (cached !== undefined) return cached;
  const [result] = await db().select({ count: sql<number>`count(*)` }).from(activityLogs);
  const count = Number(result.count);
  cache.set(CACHE_KEYS.ACTIVITY_LOG_COUNT, count, CACHE_TTL.ACTIVITY_LOG_COUNT);
  return count;
}

export async function getActivityLogsByTraderId(traderId: string, limit?: number, offset?: number): Promise<ActivityLog[]> {
  return await db().select().from(activityLogs)
    .where(eq(activityLogs.targetId, traderId))
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit ?? 50)
    .offset(offset ?? 0);
}

export async function getActivityLogCountByTraderId(traderId: string): Promise<number> {
  const [result] = await db().select({ count: sql<string>`count(*)` }).from(activityLogs)
    .where(eq(activityLogs.targetId, traderId));
  return Number(result.count);
}

export async function createPasswordResetToken(email: string, token: string, expiresAt: Date): Promise<PasswordResetToken> {
  const hashed = hashToken(token);
  const [result] = await db().insert(passwordResetTokens).values({ email, token: hashed, expiresAt }).returning();
  return result;
}

export async function getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
  const hashed = hashToken(token);
  const [result] = await db().select().from(passwordResetTokens).where(eq(passwordResetTokens.token, hashed));
  return result || undefined;
}

export async function markPasswordResetTokenUsed(token: string): Promise<void> {
  const hashed = hashToken(token);
  await db().update(passwordResetTokens).set({ usedAt: new Date(), token: null }).where(eq(passwordResetTokens.token, hashed));
}

export async function deleteExpiredPasswordResetTokens(): Promise<void> {
  await db().delete(passwordResetTokens).where(lt(passwordResetTokens.expiresAt, new Date()));
}

export async function getAllCalendarEvents(): Promise<CalendarEvent[]> {
  return await db().select().from(calendarEvents).orderBy(calendarEvents.startDate);
}

export async function getCalendarEventById(id: string): Promise<CalendarEvent | undefined> {
  const [event] = await db().select().from(calendarEvents).where(eq(calendarEvents.id, id));
  return event || undefined;
}

export async function getCalendarEventsByVisibility(visibility: string): Promise<CalendarEvent[]> {
  return await db().select().from(calendarEvents)
    .where(eq(calendarEvents.visibility, visibility))
    .orderBy(calendarEvents.startDate);
}

export async function createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent> {
  const [newEvent] = await db().insert(calendarEvents).values(event).returning();
  return newEvent;
}

export async function updateCalendarEvent(id: string, event: Partial<InsertCalendarEvent>): Promise<CalendarEvent | undefined> {
  const [updated] = await db()
    .update(calendarEvents)
    .set({ ...event, updatedAt: new Date() })
    .where(eq(calendarEvents.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteCalendarEvent(id: string): Promise<boolean> {
  const result = await db().delete(calendarEvents).where(eq(calendarEvents.id, id)).returning();
  return result.length > 0;
}

export async function addExcludedDate(id: string, date: string): Promise<CalendarEvent | undefined> {
  const event = await getCalendarEventById(id);
  if (!event) return undefined;
  const newExcluded = [...(event.excludedDates || []), date];
  const [updated] = await db()
    .update(calendarEvents)
    .set({ excludedDates: newExcluded, updatedAt: new Date() })
    .where(eq(calendarEvents.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteCalendarEventAndFuture(id: string, fromDate: string): Promise<boolean> {
  const event = await getCalendarEventById(id);
  if (!event) return false;
  if (event.recurrenceType === 'none') {
    return deleteCalendarEvent(id);
  }
  const dayBefore = new Date(fromDate);
  dayBefore.setDate(dayBefore.getDate() - 1);
  const newEndDate = dayBefore.toISOString().split('T')[0];
  if (newEndDate < event.startDate) {
    return deleteCalendarEvent(id);
  }
  await db()
    .update(calendarEvents)
    .set({ recurrenceEndDate: newEndDate, updatedAt: new Date() })
    .where(eq(calendarEvents.id, id));
  return true;
}

export async function getAllTraderApplications(limit?: number, offset?: number): Promise<TraderApplication[]> {
  const base = db().select().from(traderApplications).orderBy(desc(traderApplications.createdAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getAllTraderApplicationsForList(limit?: number, offset?: number): Promise<TraderApplicationListItem[]> {
  const base = db().select({
    id: traderApplications.id,
    companyName: traderApplications.companyName,
    email: traderApplications.email,
    status: traderApplications.status,
    createdAt: traderApplications.createdAt,
  }).from(traderApplications).orderBy(desc(traderApplications.createdAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getTraderApplicationsByStatus(status: string): Promise<TraderApplication[]> {
  return await db().select().from(traderApplications)
    .where(eq(traderApplications.status, status))
    .orderBy(desc(traderApplications.createdAt));
}

export async function getTraderApplicationById(id: string): Promise<TraderApplication | undefined> {
  const [application] = await db().select().from(traderApplications).where(eq(traderApplications.id, id));
  return application || undefined;
}

export async function createTraderApplication(application: InsertTraderApplication): Promise<TraderApplication> {
  const [created] = await db().insert(traderApplications).values({ ...application, email: application.email.toLowerCase() }).returning();
  return created;
}

export async function updateTraderApplicationStatus(id: string, status: string, tags?: { primaryTag?: string; subTags?: string }, marketCategoryIds?: string[]): Promise<TraderApplication | undefined> {
  const updateData: Record<string, any> = { status, updatedAt: new Date() };
  if (tags?.primaryTag) updateData.primaryTag = tags.primaryTag;
  if (tags?.subTags) updateData.subTags = tags.subTags;
  if (marketCategoryIds) updateData.marketCategoryIds = marketCategoryIds;
  const [updated] = await db()
    .update(traderApplications)
    .set(updateData)
    .where(eq(traderApplications.id, id))
    .returning();
  return updated || undefined;
}

export async function updateTraderApplication(id: string, data: Partial<InsertTraderApplication>): Promise<TraderApplication | undefined> {
  const [updated] = await db()
    .update(traderApplications)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(traderApplications.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteTraderApplication(id: string): Promise<boolean> {
  const result = await db().delete(traderApplications).where(eq(traderApplications.id, id)).returning();
  return result.length > 0;
}

export async function createApplicationMessage(data: InsertApplicationMessage): Promise<ApplicationMessage> {
  const [created] = await db().insert(applicationMessages).values(data).returning();
  return created;
}

export async function getAllInterestRequests(limit?: number, offset?: number): Promise<TraderInterestRequest[]> {
  const base = db().select().from(traderInterestRequests)
    .orderBy(desc(traderInterestRequests.createdAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getInterestRequestsByTraderId(traderId: string): Promise<TraderInterestRequest[]> {
  return await db().select().from(traderInterestRequests)
    .where(eq(traderInterestRequests.traderId, traderId))
    .orderBy(desc(traderInterestRequests.createdAt));
}

export async function getInterestRequestsByMarketId(marketId: string): Promise<TraderInterestRequest[]> {
  return await db().select().from(traderInterestRequests)
    .where(eq(traderInterestRequests.marketId, marketId))
    .orderBy(desc(traderInterestRequests.createdAt));
}

export async function getInterestRequestById(id: string): Promise<TraderInterestRequest | undefined> {
  const [request] = await db().select().from(traderInterestRequests)
    .where(eq(traderInterestRequests.id, id));
  return request || undefined;
}

export async function getPendingInterestRequests(): Promise<TraderInterestRequest[]> {
  return await db().select().from(traderInterestRequests)
    .where(eq(traderInterestRequests.status, 'pending'))
    .orderBy(desc(traderInterestRequests.createdAt));
}

export async function createInterestRequest(request: InsertTraderInterestRequest): Promise<TraderInterestRequest> {
  const [newRequest] = await db().insert(traderInterestRequests).values(request).returning();
  return newRequest;
}

export async function updateInterestRequest(id: string, data: Partial<InsertTraderInterestRequest>): Promise<TraderInterestRequest | undefined> {
  const [updated] = await db().update(traderInterestRequests)
    .set({ ...data, respondedAt: data.status && data.status !== 'pending' ? new Date() : undefined })
    .where(eq(traderInterestRequests.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteInterestRequest(id: string): Promise<boolean> {
  const result = await db().delete(traderInterestRequests)
    .where(eq(traderInterestRequests.id, id));
  return true;
}

export async function getInterestRequestByTraderAndMarket(traderId: string, marketId: string): Promise<TraderInterestRequest | undefined> {
  const [request] = await db().select().from(traderInterestRequests)
    .where(and(
      eq(traderInterestRequests.traderId, traderId),
      eq(traderInterestRequests.marketId, marketId)
    ));
  return request || undefined;
}

export async function getHsChecklistTemplate(categoryId?: string): Promise<HsChecklistTemplate | undefined> {
  const condition = categoryId
    ? eq(hsChecklistTemplate.categoryId, categoryId)
    : isNull(hsChecklistTemplate.categoryId);
  const [row] = await db().select().from(hsChecklistTemplate).where(condition).limit(1);
  return row ?? undefined;
}

export async function upsertHsChecklistTemplate(template: { category: string; items: string[] }[], updatedBy?: string, categoryId?: string): Promise<HsChecklistTemplate> {
  const existing = await getHsChecklistTemplate(categoryId);
  if (existing) {
    const [updated] = await db()
      .update(hsChecklistTemplate)
      .set({ template, updatedAt: new Date(), updatedBy: updatedBy ?? null })
      .where(eq(hsChecklistTemplate.id, existing.id))
      .returning();
    return updated;
  } else {
    const [created] = await db()
      .insert(hsChecklistTemplate)
      .values({ template, updatedBy: updatedBy ?? null, categoryId: categoryId ?? null })
      .returning();
    return created;
  }
}

export async function getSiteChecksTemplate(categoryId?: string): Promise<SiteChecksTemplate | undefined> {
  const condition = categoryId
    ? eq(siteChecksTemplate.categoryId, categoryId)
    : isNull(siteChecksTemplate.categoryId);
  const [row] = await db().select().from(siteChecksTemplate).where(condition).limit(1);
  return row ?? undefined;
}

export async function upsertSiteChecksTemplate(
  openingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
  closingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
  updatedBy?: string,
  categoryId?: string,
  packdownTemplate?: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[] | null
): Promise<SiteChecksTemplate> {
  const existing = await getSiteChecksTemplate(categoryId);
  if (existing) {
    const setData: Record<string, unknown> = { openingTemplate, closingTemplate, updatedAt: new Date(), updatedBy: updatedBy ?? null };
    if (packdownTemplate !== undefined) {
      setData.packdownTemplate = packdownTemplate;
    }
    const [updated] = await db()
      .update(siteChecksTemplate)
      .set(setData)
      .where(eq(siteChecksTemplate.id, existing.id))
      .returning();
    return updated;
  } else {
    const [created] = await db()
      .insert(siteChecksTemplate)
      .values({ openingTemplate, closingTemplate, packdownTemplate: packdownTemplate ?? null, updatedBy: updatedBy ?? null, categoryId: categoryId ?? null })
      .returning();
    return created;
  }
}
