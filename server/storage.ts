// From blueprint:javascript_database
import { 
  users, traders, markets, traderMarketInvitations,
  marketCategories, traderCategoryAccess, stalls,
  messageTemplates, messages, traderMessages, traderApplications,
  traderCheckIns, siteDiaryEntries, marketPhotos, marketChecklists, dailySummaries,
  organiserNotifications, traderNotifications, complianceDocuments, traderInterestRequests,
  traderStaff, staffInductions, marketBroadcasts, traderNotes,
  marketDocuments,
  scorecardFeedback, scorecardNotes, traderChecks,
  shiftSignIns, traderCheckIssues,
  passwordResetTokens,
  hsChecklistTemplate,
  siteChecksTemplate,
  type PasswordResetToken,
  type HsChecklistTemplate,
  type SiteChecksTemplate,
  type User, type InsertUser,
  type Trader, type InsertTrader,
  type Market, type InsertMarket,
  type TraderMarketInvitation, type InsertTraderMarketInvitation,
  type MarketCategory, type InsertMarketCategory,
  type TraderCategoryAccess, type InsertTraderCategoryAccess,
  type Stall, type InsertStall,
  type MessageTemplate, type InsertMessageTemplate,
  type Message, type InsertMessage,
  type TraderMessage, type InsertTraderMessage,
  type TraderApplication, type InsertTraderApplication,
  type TraderCheckIn, type InsertTraderCheckIn,
  type SiteDiaryEntry, type InsertSiteDiaryEntry,
  type MarketPhoto, type InsertMarketPhoto,
  type MarketChecklist, type InsertMarketChecklist,
  type DailySummary, type InsertDailySummary,
  type OrganiserNotification, type InsertOrganiserNotification,
  type TraderNotification, type InsertTraderNotification,
  type ComplianceDocument, type InsertComplianceDocument,
  type TraderInterestRequest, type InsertTraderInterestRequest,
  type TraderStaff, type InsertTraderStaff,
  type StaffInduction, type InsertStaffInduction,
  type MarketBroadcast, type InsertMarketBroadcast,
  type TraderNote, type InsertTraderNote,
  type MarketDocument, type InsertMarketDocument,
  type ScorecardFeedback, type InsertScorecardFeedback,
  type ScorecardNote, type InsertScorecardNote,
  type TraderCheck, type InsertTraderCheck,
  type TraderCheckIssue, type InsertTraderCheckIssue,
  type ShiftSignIn, type InsertShiftSignIn,
  applicationMessages,
  type ApplicationMessage, type InsertApplicationMessage,
  conversationThreads, conversationMessages,
  type ConversationThread, type InsertConversationThread,
  type ConversationMessage, type InsertConversationMessage,
  staffMembers,
  type StaffMember, type InsertStaffMember,
  activityLogs,
  type ActivityLog, type InsertActivityLog,
  type TraderListItem, type TraderApplicationListItem,
  pushSubscriptions,
  type PushSubscription, type InsertPushSubscription,
  calendarEvents,
  type CalendarEvent, type InsertCalendarEvent,
  bombChecks,
  type BombCheck, type InsertBombCheck,
  equipment,
  type Equipment, type InsertEquipment,
  traderIssuePhotos,
  type TraderIssuePhoto, type InsertTraderIssuePhoto,
  gearRequests,
  type GearRequest, type InsertGearRequest,
} from "@shared/schema";
import { db as defaultDb, getDb } from "./db";
import { eq, or, ilike, sql, inArray, and, desc, lt, gte, lte, isNotNull, isNull, not, exists } from "drizzle-orm";
import { hashToken } from "./utils/tokenHash";
import { cache, CACHE_KEYS, CACHE_TTL } from "./cache";

function db() {
  return getDb();
}

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Trader operations
  getAllTraders(limit?: number, offset?: number): Promise<Trader[]>;
  getAllTradersForList(limit?: number, offset?: number): Promise<TraderListItem[]>;
  getTraderById(id: string): Promise<Trader | undefined>;
  getTradersByIds(ids: string[]): Promise<Trader[]>;
  getTraderByEmail(email: string): Promise<Trader | undefined>;
  getTraderByAuth0UserId(auth0UserId: string): Promise<Trader | undefined>;
  getTraderByInviteToken(token: string): Promise<Trader | undefined>;
  createTrader(trader: InsertTrader): Promise<Trader>;
  updateTrader(id: string, trader: Partial<InsertTrader> & { inviteToken?: string | null }): Promise<Trader | undefined>;
  deleteTrader(id: string): Promise<boolean>;
  searchTraders(query: string): Promise<Trader[]>;

  // Market category operations
  getAllMarketCategories(): Promise<MarketCategory[]>;
  getMarketCategoryById(id: string): Promise<MarketCategory | undefined>;
  createMarketCategory(category: InsertMarketCategory): Promise<MarketCategory>;
  
  // Market operations (individual event dates)
  getAllMarkets(limit?: number, offset?: number): Promise<Market[]>;
  getMarketById(id: string): Promise<Market | undefined>;
  getMarketsByOrganiserId(organiserId: string): Promise<Market[]>;
  getMarketsByCategoryId(categoryId: string): Promise<Market[]>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined>;
  deleteMarket(id: string): Promise<boolean>;
  
  // Trader category access operations
  getCategoryAccessByTraderId(traderId: string): Promise<TraderCategoryAccess[]>;
  getCategoryAccessByCategoryId(categoryId: string): Promise<TraderCategoryAccess[]>;
  getAllCategoryAccess(): Promise<TraderCategoryAccess[]>;
  createCategoryAccess(access: InsertTraderCategoryAccess): Promise<TraderCategoryAccess>;
  updateCategoryAccessTags(traderId: string, categoryId: string, tags: { primaryTag?: string | null; subTags?: string | null }): Promise<TraderCategoryAccess | undefined>;
  deleteCategoryAccess(traderId: string, categoryId: string): Promise<boolean>;
  getCategoriesForTrader(traderId: string): Promise<MarketCategory[]>;
  getMarketsForTrader(traderId: string): Promise<Market[]>;
  getAcceptedMarketsForTrader(traderId: string): Promise<Market[]>;
  getRelevantMarketsForTrader(traderId: string): Promise<{ market: Market; invitationStatus: string }[]>;
  getAvailableMarketsForTrader(traderId: string): Promise<Market[]>;
  
  // Trader market invitation operations (for specific event bookings)
  getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]>;
  getInvitationById(id: string): Promise<TraderMarketInvitation | undefined>;
  getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]>;
  getAllInvitations(): Promise<TraderMarketInvitation[]>;
  createInvitation(invitation: InsertTraderMarketInvitation & { status?: 'pending' | 'accepted' | 'declined'; respondedAt?: Date }): Promise<TraderMarketInvitation>;
  updateInvitation(id: string, invitation: Partial<InsertTraderMarketInvitation>): Promise<TraderMarketInvitation | undefined>;
  deleteInvitation(id: string): Promise<boolean>;
  deleteInvitationByTraderAndMarket(traderId: string, marketId: string): Promise<boolean>;
  
  // Stall operations
  getStallsByCategoryId(categoryId: string): Promise<Stall[]>;
  getStallById(id: string): Promise<Stall | undefined>;
  createStall(stall: InsertStall): Promise<Stall>;
  updateStall(id: string, stall: Partial<InsertStall>): Promise<Stall | undefined>;
  deleteStall(id: string): Promise<boolean>;
  
  // Message template operations
  getAllMessageTemplates(): Promise<MessageTemplate[]>;
  getMessageTemplateById(id: string): Promise<MessageTemplate | undefined>;
  createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate>;
  updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<MessageTemplate | undefined>;
  deleteMessageTemplate(id: string): Promise<boolean>;
  
  // Message operations
  getAllMessages(limit?: number, offset?: number): Promise<Message[]>;
  getMessageById(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined>;
  deleteMessage(id: string): Promise<boolean>;
  
  // Trader message operations
  getTraderMessagesByTraderId(traderId: string): Promise<TraderMessage[]>;
  getTraderMessageById(id: string): Promise<TraderMessage | undefined>;
  getTraderMessagesWithDetails(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  getUnreadTraderMessages(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  getUnacknowledgedAlerts(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  createTraderMessage(traderMessage: InsertTraderMessage): Promise<TraderMessage>;
  markAsRead(id: string): Promise<TraderMessage | undefined>;
  markAsAcknowledged(id: string): Promise<TraderMessage | undefined>;
  getUnreadCount(traderId: string): Promise<number>;
  markAllTraderMessagesAsRead(): Promise<void>;
  
  // Trader application operations
  getAllTraderApplications(limit?: number, offset?: number): Promise<TraderApplication[]>;
  getAllTraderApplicationsForList(limit?: number, offset?: number): Promise<TraderApplicationListItem[]>;
  getTraderApplicationsByStatus(status: string): Promise<TraderApplication[]>;
  getTraderApplicationById(id: string): Promise<TraderApplication | undefined>;
  createTraderApplication(application: InsertTraderApplication): Promise<TraderApplication>;
  updateTraderApplicationStatus(id: string, status: string, tags?: { primaryTag?: string; subTags?: string }, marketCategoryIds?: string[]): Promise<TraderApplication | undefined>;
  updateTraderApplication(id: string, data: Partial<InsertTraderApplication>): Promise<TraderApplication | undefined>;
  deleteTraderApplication(id: string): Promise<boolean>;
  createApplicationMessage(data: InsertApplicationMessage): Promise<ApplicationMessage>;
  
  // Trader check-in operations
  getCheckInsByMarketId(marketId: string, date?: string): Promise<TraderCheckIn[]>;
  getCheckInsByTraderId(traderId: string): Promise<(TraderCheckIn & { categoryId: string | null })[]>;
  getCheckInById(id: string): Promise<TraderCheckIn | undefined>;
  createCheckIn(checkIn: InsertTraderCheckIn): Promise<TraderCheckIn>;
  updateCheckIn(id: string, checkIn: Partial<InsertTraderCheckIn>): Promise<TraderCheckIn | undefined>;
  
  // Organiser notification operations
  getAllOrganiserNotifications(limit?: number, offset?: number): Promise<OrganiserNotification[]>;
  getUnreadOrganiserNotifications(): Promise<OrganiserNotification[]>;
  getOrganiserNotificationCount(): Promise<number>;
  getOrganiserUnreadMessageCount(): Promise<number>;
  createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification>;
  markOrganiserNotificationAsRead(id: string): Promise<OrganiserNotification | undefined>;
  markAllOrganiserNotificationsAsRead(): Promise<void>;
  
  // Trader notification operations
  getTraderNotifications(traderId: string): Promise<TraderNotification[]>;
  getUnreadTraderNotifications(traderId: string): Promise<TraderNotification[]>;
  getTraderNotificationCount(traderId: string): Promise<number>;
  createTraderNotification(notification: InsertTraderNotification): Promise<TraderNotification>;
  getTraderNotificationById(id: string): Promise<TraderNotification | undefined>;
  markTraderNotificationAsRead(id: string): Promise<TraderNotification | undefined>;
  markAllTraderNotificationsAsRead(traderId: string): Promise<void>;
  
  // Compliance document operations
  getDocumentsByTraderId(traderId: string): Promise<ComplianceDocument[]>;
  getDocumentById(id: string): Promise<ComplianceDocument | undefined>;
  getDocumentByTraderAndType(traderId: string, documentType: string): Promise<ComplianceDocument | undefined>;
  createDocument(document: InsertComplianceDocument): Promise<ComplianceDocument>;
  updateDocument(id: string, document: Partial<InsertComplianceDocument>): Promise<ComplianceDocument | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  getAllPendingDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]>;
  getAllExpiredDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]>;
  getDocumentStats(): Promise<{ pending: number; expired: number; approved: number }>;
  reviewDocument(id: string, status: string, reviewNotes?: string): Promise<ComplianceDocument | undefined>;
  getAllComplianceDocuments(limit?: number, offset?: number): Promise<ComplianceDocument[]>;
  getComplianceMap(): Promise<Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }>>;
  
  // Trader interest request operations
  getAllInterestRequests(limit?: number, offset?: number): Promise<TraderInterestRequest[]>;
  getInterestRequestsByTraderId(traderId: string): Promise<TraderInterestRequest[]>;
  getInterestRequestsByMarketId(marketId: string): Promise<TraderInterestRequest[]>;
  getInterestRequestById(id: string): Promise<TraderInterestRequest | undefined>;
  getPendingInterestRequests(): Promise<TraderInterestRequest[]>;
  createInterestRequest(request: InsertTraderInterestRequest): Promise<TraderInterestRequest>;
  updateInterestRequest(id: string, data: Partial<InsertTraderInterestRequest>): Promise<TraderInterestRequest | undefined>;
  deleteInterestRequest(id: string): Promise<boolean>;
  getInterestRequestByTraderAndMarket(traderId: string, marketId: string): Promise<TraderInterestRequest | undefined>;
  
  // Trader Staff operations
  getStaffByTraderId(traderId: string): Promise<TraderStaff[]>;
  getStaffById(id: string): Promise<TraderStaff | undefined>;
  createStaff(staff: InsertTraderStaff): Promise<TraderStaff>;
  updateStaff(id: string, staff: Partial<InsertTraderStaff>): Promise<TraderStaff | undefined>;
  deleteStaff(id: string): Promise<boolean>;
  
  // Staff Induction operations
  getInductionsByStaffId(staffId: string): Promise<StaffInduction[]>;
  getInductionsByStaffIds(staffIds: string[]): Promise<StaffInduction[]>;
  getInductionsByTraderId(traderId: string): Promise<StaffInduction[]>;
  createInduction(induction: InsertStaffInduction): Promise<StaffInduction>;
  getInductionById(id: string): Promise<StaffInduction | undefined>;
  updateInduction(id: string, data: Partial<InsertStaffInduction>): Promise<StaffInduction | undefined>;
  deleteInduction(id: string): Promise<boolean>;
  
  // Market Broadcast operations
  getBroadcastsByMarketId(marketId: string): Promise<MarketBroadcast[]>;
  createBroadcast(broadcast: InsertMarketBroadcast): Promise<MarketBroadcast>;

  // Trader Notes operations
  getTraderNotes(traderId: string): Promise<TraderNote[]>;
  createTraderNote(note: InsertTraderNote): Promise<TraderNote>;

  // Trader Issue Photos operations
  getIssuePhotosByTraderId(traderId: string): Promise<TraderIssuePhoto[]>;
  getIssuePhotosByNoteId(traderNoteId: string): Promise<TraderIssuePhoto[]>;
  getIssuePhotosByScorecardNoteId(scorecardNoteId: string): Promise<TraderIssuePhoto[]>;
  getIssuePhotoById(id: string): Promise<TraderIssuePhoto | undefined>;
  createIssuePhoto(photo: InsertTraderIssuePhoto): Promise<TraderIssuePhoto>;
  deleteIssuePhoto(id: string): Promise<boolean>;

  // Incident operations by trader
  getIncidentDiaryEntriesByMarketIds(marketIds: string[]): Promise<SiteDiaryEntry[]>;

  // Conversation operations
  getConversationThreadsByTrader(traderId: string): Promise<(ConversationThread & { traderName: string })[]>;
  getAllConversationThreads(limit?: number, offset?: number): Promise<(ConversationThread & { traderName: string })[]>;
  getConversationThread(id: string): Promise<ConversationThread | undefined>;
  createConversationThread(thread: InsertConversationThread): Promise<ConversationThread>;
  getConversationMessages(threadId: string): Promise<ConversationMessage[]>;
  createConversationMessage(message: InsertConversationMessage): Promise<ConversationMessage>;
  updateThreadLastMessage(threadId: string): Promise<void>;
  incrementThreadUnread(threadId: string, side: 'trader' | 'organiser'): Promise<void>;
  markThreadRead(threadId: string, side: 'trader' | 'organiser'): Promise<void>;
  getTraderTotalUnreadThreads(traderId: string): Promise<number>;
  getOrganiserTotalUnreadThreads(): Promise<number>;

  // Staff member operations
  getAllStaffMembers(): Promise<StaffMember[]>;
  getStaffMemberById(id: string): Promise<StaffMember | undefined>;
  getStaffMemberByEmail(email: string): Promise<StaffMember | undefined>;
  getStaffMemberByInviteToken(token: string): Promise<StaffMember | undefined>;
  getStaffMemberByAuth0UserId(auth0UserId: string): Promise<StaffMember | undefined>;
  createStaffMember(staff: InsertStaffMember): Promise<StaffMember>;
  updateStaffMember(id: string, staff: Partial<InsertStaffMember> & { inviteToken?: string | null; encryptedInviteToken?: string | null }): Promise<StaffMember | undefined>;
  deleteStaffMember(id: string): Promise<boolean>;

  // Cross-table email uniqueness check
  isEmailInUse(email: string): Promise<{ inUse: boolean; usedBy?: string }>;

  // Market document operations
  getMarketDocuments(marketId: string): Promise<MarketDocument[]>;
  getMarketDocumentsByType(marketId: string, documentType: string): Promise<MarketDocument[]>;
  createMarketDocument(doc: InsertMarketDocument): Promise<MarketDocument>;
  deleteMarketDocument(id: string): Promise<boolean>;

  // Activity log operations
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(limit?: number, offset?: number): Promise<ActivityLog[]>;
  getActivityLogCount(): Promise<number>;
  getActivityLogsByTraderId(traderId: string, limit?: number, offset?: number): Promise<ActivityLog[]>;
  getActivityLogCountByTraderId(traderId: string): Promise<number>;

  // All check-ins (for scorecard overview)
  getAllCheckIns(limit?: number, offset?: number): Promise<TraderCheckIn[]>;

  // Scorecard feedback operations
  getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]>;
  getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]>;
  createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback>;
  getAllScorecardFeedback(limit?: number, offset?: number): Promise<ScorecardFeedback[]>;

  // Scorecard notes operations
  getScorecardNotesByTraderId(traderId: string): Promise<ScorecardNote[]>;
  createScorecardNote(note: InsertScorecardNote): Promise<ScorecardNote>;
  deleteScorecardNote(id: string): Promise<boolean>;

  // Trader checks operations
  getTraderChecksByMarketId(marketId: string): Promise<TraderCheck[]>;
  getTraderCheck(marketId: string, traderId: string, checkDate: string): Promise<TraderCheck | undefined>;
  upsertTraderCheck(data: InsertTraderCheck): Promise<TraderCheck>;
  hasSubmittedFullCheck(marketId: string, traderId: string, beforeDate: string): Promise<boolean>;

  getIssuesByMarket(marketId: string): Promise<TraderCheckIssue[]>;
  getIssuesByMarketAndTrader(marketId: string, traderId: string): Promise<TraderCheckIssue[]>;
  createIssue(data: InsertTraderCheckIssue): Promise<TraderCheckIssue>;
  getTraderCheckIssueById(id: string): Promise<TraderCheckIssue | undefined>;
  updateIssueStatus(id: string, status: string, resolvedBy?: string, notes?: string): Promise<TraderCheckIssue | undefined>;
  getOpenIssueCountsByMarket(marketId: string): Promise<{ traderId: string; open: number; escalated: number; resolved: number }[]>;

  getShiftSignInsByMarketId(marketId: string): Promise<ShiftSignIn[]>;
  createShiftSignIn(data: InsertShiftSignIn): Promise<ShiftSignIn>;
  updateShiftSignOut(id: string, signOutTime: string): Promise<ShiftSignIn | undefined>;
  updateShiftSignInName(id: string, marketId: string, personName: string): Promise<ShiftSignIn | undefined>;

  // Site diary entry operations
  getDiaryEntriesByMarketId(marketId: string, date?: string): Promise<SiteDiaryEntry[]>;
  createDiaryEntry(entry: InsertSiteDiaryEntry): Promise<SiteDiaryEntry>;
  updateDiaryEntry(id: string, marketId: string, entry: Partial<InsertSiteDiaryEntry>): Promise<SiteDiaryEntry | undefined>;
  deleteDiaryEntry(id: string, marketId: string): Promise<boolean>;

  // Market checklist operations
  getChecklistsByMarketId(marketId: string, checkDate?: string): Promise<MarketChecklist[]>;
  getChecklistByMarketAndType(marketId: string, type: string, checkDate?: string): Promise<MarketChecklist | undefined>;
  getChecklistById(id: string): Promise<MarketChecklist | undefined>;
  createChecklist(checklist: InsertMarketChecklist): Promise<MarketChecklist>;
  updateChecklist(id: string, checklist: Partial<InsertMarketChecklist>): Promise<MarketChecklist | undefined>;
  getAllChecklistsWithMarketInfo(categoryId?: string): Promise<(MarketChecklist & { marketName: string; marketDate: string; marketCategoryId: string | null })[]>;

  // Push subscription operations
  savePushSubscription(data: InsertPushSubscription): Promise<PushSubscription>;
  getPushSubscriptionsByTraderId(traderId: string): Promise<PushSubscription[]>;
  getAllStaffPushSubscriptions(): Promise<PushSubscription[]>;
  deletePushSubscription(endpoint: string): Promise<boolean>;
  deletePushSubscriptionForUser(endpoint: string, entityId: string, entityType: string): Promise<boolean>;

  // Password reset token operations
  createPasswordResetToken(email: string, token: string, expiresAt: Date): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenUsed(token: string): Promise<void>;
  deleteExpiredPasswordResetTokens(): Promise<void>;

  // Calendar event operations
  getAllCalendarEvents(): Promise<CalendarEvent[]>;
  getCalendarEventById(id: string): Promise<CalendarEvent | undefined>;
  getCalendarEventsByVisibility(visibility: string): Promise<CalendarEvent[]>;
  createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent>;
  updateCalendarEvent(id: string, event: Partial<InsertCalendarEvent>): Promise<CalendarEvent | undefined>;
  deleteCalendarEvent(id: string): Promise<boolean>;
  addExcludedDate(id: string, date: string): Promise<CalendarEvent | undefined>;
  deleteCalendarEventAndFuture(id: string, fromDate: string): Promise<boolean>;

  // H&S checklist template operations
  getHsChecklistTemplate(categoryId?: string): Promise<HsChecklistTemplate | undefined>;
  upsertHsChecklistTemplate(template: { category: string; items: string[] }[], updatedBy?: string, categoryId?: string): Promise<HsChecklistTemplate>;

  // Site checks template operations
  getSiteChecksTemplate(categoryId?: string): Promise<SiteChecksTemplate | undefined>;
  upsertSiteChecksTemplate(
    openingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
    closingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
    updatedBy?: string,
    categoryId?: string
  ): Promise<SiteChecksTemplate>;

  // Bomb check operations
  getBombChecksByMarketId(marketId: string, checkDate?: string): Promise<BombCheck[]>;
  createBombCheck(data: InsertBombCheck): Promise<BombCheck>;

  // Equipment operations
  getEquipmentByMarketId(marketId: string): Promise<Equipment[]>;
  createEquipment(data: InsertEquipment): Promise<Equipment>;
  updateEquipment(id: string, data: Partial<InsertEquipment>): Promise<Equipment | undefined>;
  deleteEquipment(id: string): Promise<boolean>;
  bulkCreateEquipment(items: InsertEquipment[]): Promise<Equipment[]>;

  getGearRequestsByMarketId(marketId: string): Promise<(GearRequest & { requesterName?: string })[]>;
  createGearRequest(data: InsertGearRequest): Promise<GearRequest>;
  updateGearRequest(id: string, marketId: string, data: Partial<InsertGearRequest>): Promise<GearRequest | undefined>;
  deleteGearRequest(id: string, marketId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db().select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db().select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db().insert(users).values(insertUser).returning();
    return user;
  }

  // Trader operations
  async getAllTraders(limit?: number, offset?: number): Promise<Trader[]> {
    let query = db().select().from(traders).orderBy(traders.businessName);
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getAllTradersForList(limit?: number, offset?: number): Promise<TraderListItem[]> {
    let query = db().select({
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
    }).from(traders).orderBy(traders.businessName);
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getTraderById(id: string): Promise<Trader | undefined> {
    const [trader] = await db().select().from(traders).where(eq(traders.id, id));
    return trader || undefined;
  }

  async getTradersByIds(ids: string[]): Promise<Trader[]> {
    if (ids.length === 0) return [];
    return await db().select().from(traders).where(inArray(traders.id, ids));
  }

  async getTraderByEmail(email: string): Promise<Trader | undefined> {
    const [trader] = await db().select().from(traders).where(eq(traders.email, email.toLowerCase()));
    return trader || undefined;
  }

  async getTraderByAuth0UserId(auth0UserId: string): Promise<Trader | undefined> {
    const [trader] = await db().select().from(traders).where(eq(traders.auth0UserId, auth0UserId));
    return trader || undefined;
  }

  async getTraderByInviteToken(token: string): Promise<Trader | undefined> {
    const hashed = hashToken(token);
    const [trader] = await db().select().from(traders).where(eq(traders.inviteToken, hashed));
    return trader || undefined;
  }

  async createTrader(trader: InsertTrader): Promise<Trader> {
    const [newTrader] = await db().insert(traders).values({ ...trader, email: trader.email.toLowerCase() }).returning();
    return newTrader;
  }

  async updateTrader(id: string, trader: Partial<InsertTrader> & { inviteToken?: string | null }): Promise<Trader | undefined> {
    const [updated] = await db()
      .update(traders)
      .set({ ...trader, updatedAt: new Date() })
      .where(eq(traders.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTrader(id: string): Promise<boolean> {
    const result = await db().delete(traders).where(eq(traders.id, id)).returning();
    return result.length > 0;
  }

  async searchTraders(query: string): Promise<Trader[]> {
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

  // Market category operations
  async getAllMarketCategories(): Promise<MarketCategory[]> {
    const cached = cache.get<MarketCategory[]>(CACHE_KEYS.ALL_MARKET_CATEGORIES);
    if (cached) return cached;
    const result = await db().select().from(marketCategories).orderBy(marketCategories.name);
    cache.set(CACHE_KEYS.ALL_MARKET_CATEGORIES, result, CACHE_TTL.ALL_MARKET_CATEGORIES);
    return result;
  }

  async getMarketCategoryById(id: string): Promise<MarketCategory | undefined> {
    const [category] = await db().select().from(marketCategories).where(eq(marketCategories.id, id));
    return category || undefined;
  }

  async createMarketCategory(category: InsertMarketCategory): Promise<MarketCategory> {
    const [newCategory] = await db().insert(marketCategories).values(category).returning();
    cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
    return newCategory;
  }

  async updateMarketCategory(id: string, category: Partial<InsertMarketCategory> & Record<string, unknown>): Promise<MarketCategory | undefined> {
    const [updated] = await db()
      .update(marketCategories)
      .set({ ...category, updatedAt: new Date() })
      .where(eq(marketCategories.id, id))
      .returning();
    cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
    return updated || undefined;
  }

  async deleteMarketCategory(id: string): Promise<boolean> {
    const result = await db().delete(marketCategories).where(eq(marketCategories.id, id)).returning();
    cache.invalidate(CACHE_KEYS.ALL_MARKET_CATEGORIES);
    return result.length > 0;
  }

  // Market operations (individual event dates)
  async getAllMarkets(limit?: number, offset?: number): Promise<Market[]> {
    let query = db().select().from(markets).orderBy(markets.date);
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getMarketById(id: string): Promise<Market | undefined> {
    const [market] = await db().select().from(markets).where(eq(markets.id, id));
    return market || undefined;
  }

  async getMarketsByOrganiserId(organiserId: string): Promise<Market[]> {
    return await db().select().from(markets).where(eq(markets.organiserId, organiserId)).orderBy(markets.date);
  }

  async getMarketsByCategoryId(categoryId: string): Promise<Market[]> {
    return await db().select().from(markets).where(eq(markets.categoryId, categoryId)).orderBy(markets.date);
  }

  async createMarket(market: InsertMarket): Promise<Market> {
    const [newMarket] = await db().insert(markets).values(market).returning();
    return newMarket;
  }

  async updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined> {
    const [updated] = await db()
      .update(markets)
      .set({ ...market, updatedAt: new Date() })
      .where(eq(markets.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMarket(id: string): Promise<boolean> {
    const result = await db().delete(markets).where(eq(markets.id, id)).returning();
    return result.length > 0;
  }

  // Trader category access operations
  async getCategoryAccessByTraderId(traderId: string): Promise<TraderCategoryAccess[]> {
    return await db().select().from(traderCategoryAccess).where(eq(traderCategoryAccess.traderId, traderId));
  }

  async getCategoryAccessByCategoryId(categoryId: string): Promise<TraderCategoryAccess[]> {
    return await db().select().from(traderCategoryAccess).where(eq(traderCategoryAccess.categoryId, categoryId));
  }

  async getAllCategoryAccess(): Promise<TraderCategoryAccess[]> {
    return await db().select().from(traderCategoryAccess);
  }

  async createCategoryAccess(access: InsertTraderCategoryAccess): Promise<TraderCategoryAccess> {
    const [newAccess] = await db().insert(traderCategoryAccess).values(access).returning();
    return newAccess;
  }

  async updateCategoryAccessTags(traderId: string, categoryId: string, tags: { primaryTag?: string | null; subTags?: string | null }): Promise<TraderCategoryAccess | undefined> {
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

  async deleteCategoryAccess(traderId: string, categoryId: string): Promise<boolean> {
    const result = await db().delete(traderCategoryAccess)
      .where(and(
        eq(traderCategoryAccess.traderId, traderId),
        eq(traderCategoryAccess.categoryId, categoryId)
      ))
      .returning();
    return result.length > 0;
  }

  async getCategoriesForTrader(traderId: string): Promise<MarketCategory[]> {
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
      createdAt: marketCategories.createdAt,
      updatedAt: marketCategories.updatedAt,
    })
      .from(traderCategoryAccess)
      .innerJoin(marketCategories, eq(traderCategoryAccess.categoryId, marketCategories.id))
      .where(eq(traderCategoryAccess.traderId, traderId))
      .orderBy(marketCategories.name);
    return results;
  }

  async getMarketsForTrader(traderId: string): Promise<Market[]> {
    const results = await db().selectDistinctOn([markets.id], {
      id: markets.id,
      organiserId: markets.organiserId,
      categoryId: markets.categoryId,
      name: markets.name,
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
      createdAt: markets.createdAt,
      updatedAt: markets.updatedAt,
    })
      .from(traderCategoryAccess)
      .innerJoin(marketCategories, eq(traderCategoryAccess.categoryId, marketCategories.id))
      .innerJoin(markets, eq(markets.categoryId, marketCategories.id))
      .where(eq(traderCategoryAccess.traderId, traderId))
      .orderBy(markets.id, markets.date);
    return results;
  }

  async getAcceptedMarketsForTrader(traderId: string): Promise<Market[]> {
    return await db().select({
      id: markets.id,
      organiserId: markets.organiserId,
      categoryId: markets.categoryId,
      name: markets.name,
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
  }

  async getRelevantMarketsForTrader(traderId: string): Promise<{ market: Market; invitationStatus: string }[]> {
    const results = await db().select({
      market: markets,
      invitationStatus: traderMarketInvitations.status,
    })
      .from(traderMarketInvitations)
      .innerJoin(markets, eq(traderMarketInvitations.marketId, markets.id))
      .where(eq(traderMarketInvitations.traderId, traderId))
      .orderBy(markets.date);
    return results.map(r => ({
      market: r.market,
      invitationStatus: r.invitationStatus || 'pending',
    }));
  }

  async getAvailableMarketsForTrader(traderId: string): Promise<Market[]> {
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
    return results.map(r => r.market);
  }

  // Trader market invitation operations (for specific event bookings)
  async getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]> {
    return await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.traderId, traderId));
  }

  async getInvitationById(id: string): Promise<TraderMarketInvitation | undefined> {
    const [inv] = await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.id, id));
    return inv || undefined;
  }

  async getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]> {
    return await db().select().from(traderMarketInvitations).where(eq(traderMarketInvitations.marketId, marketId));
  }

  async getAllInvitations(): Promise<TraderMarketInvitation[]> {
    return await db().select().from(traderMarketInvitations);
  }

  async createInvitation(invitation: InsertTraderMarketInvitation & { status?: 'pending' | 'accepted' | 'declined'; respondedAt?: Date }): Promise<TraderMarketInvitation> {
    const [newInvitation] = await db().insert(traderMarketInvitations).values(invitation).returning();
    return newInvitation;
  }

  async updateInvitation(id: string, invitation: Partial<InsertTraderMarketInvitation>): Promise<TraderMarketInvitation | undefined> {
    const [updated] = await db()
      .update(traderMarketInvitations)
      .set({ ...invitation, respondedAt: new Date() })
      .where(eq(traderMarketInvitations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInvitation(id: string): Promise<boolean> {
    const result = await db().delete(traderMarketInvitations).where(eq(traderMarketInvitations.id, id)).returning();
    return result.length > 0;
  }

  async deleteInvitationByTraderAndMarket(traderId: string, marketId: string): Promise<boolean> {
    const result = await db().delete(traderMarketInvitations)
      .where(sql`${traderMarketInvitations.traderId} = ${traderId} AND ${traderMarketInvitations.marketId} = ${marketId}`)
      .returning();
    return result.length > 0;
  }

  // Stall operations
  async getStallsByCategoryId(categoryId: string): Promise<Stall[]> {
    return await db().select().from(stalls).where(eq(stalls.categoryId, categoryId)).orderBy(stalls.number);
  }

  async getStallById(id: string): Promise<Stall | undefined> {
    const [stall] = await db().select().from(stalls).where(eq(stalls.id, id));
    return stall || undefined;
  }

  async createStall(stall: InsertStall): Promise<Stall> {
    const [created] = await db().insert(stalls).values(stall).returning();
    return created;
  }

  async updateStall(id: string, stall: Partial<InsertStall>): Promise<Stall | undefined> {
    const [updated] = await db()
      .update(stalls)
      .set({ ...stall, updatedAt: new Date() })
      .where(eq(stalls.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStall(id: string): Promise<boolean> {
    const result = await db().delete(stalls).where(eq(stalls.id, id)).returning();
    return result.length > 0;
  }

  // Message template operations
  async getAllMessageTemplates(): Promise<MessageTemplate[]> {
    return await db().select().from(messageTemplates).orderBy(messageTemplates.name);
  }

  async getMessageTemplateById(id: string): Promise<MessageTemplate | undefined> {
    const [template] = await db().select().from(messageTemplates).where(eq(messageTemplates.id, id));
    return template || undefined;
  }

  async createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate> {
    const [created] = await db().insert(messageTemplates).values(template).returning();
    return created;
  }

  async updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<MessageTemplate | undefined> {
    const [updated] = await db()
      .update(messageTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(messageTemplates.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMessageTemplate(id: string): Promise<boolean> {
    const result = await db().delete(messageTemplates).where(eq(messageTemplates.id, id)).returning();
    return result.length > 0;
  }

  // Message operations
  async getAllMessages(limit?: number, offset?: number): Promise<Message[]> {
    let query = db().select().from(messages).orderBy(desc(messages.sentAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getMessageById(id: string): Promise<Message | undefined> {
    const [message] = await db().select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [created] = await db().insert(messages).values(message).returning();
    return created;
  }

  async updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined> {
    const [updated] = await db()
      .update(messages)
      .set(message)
      .where(eq(messages.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMessage(id: string): Promise<boolean> {
    const result = await db().delete(messages).where(eq(messages.id, id)).returning();
    return result.length > 0;
  }

  // Trader message operations
  async getTraderMessagesByTraderId(traderId: string): Promise<TraderMessage[]> {
    return await db().select().from(traderMessages).where(eq(traderMessages.traderId, traderId));
  }

  async getTraderMessageById(id: string): Promise<TraderMessage | undefined> {
    const [msg] = await db().select().from(traderMessages).where(eq(traderMessages.id, id));
    return msg || undefined;
  }

  async getTraderMessagesWithDetails(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
    const results = await db()
      .select()
      .from(traderMessages)
      .innerJoin(messages, eq(traderMessages.messageId, messages.id))
      .where(eq(traderMessages.traderId, traderId))
      .orderBy(desc(messages.sentAt));
    
    return results.map(r => ({
      ...r.trader_messages,
      message: r.messages
    }));
  }

  async getUnreadTraderMessages(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
    const results = await db()
      .select()
      .from(traderMessages)
      .innerJoin(messages, eq(traderMessages.messageId, messages.id))
      .where(and(
        eq(traderMessages.traderId, traderId),
        eq(traderMessages.isRead, false)
      ))
      .orderBy(desc(messages.sentAt));
    
    return results.map(r => ({
      ...r.trader_messages,
      message: r.messages
    }));
  }

  async getUnacknowledgedAlerts(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
    const results = await db()
      .select()
      .from(traderMessages)
      .innerJoin(messages, eq(traderMessages.messageId, messages.id))
      .where(and(
        eq(traderMessages.traderId, traderId),
        eq(traderMessages.isAcknowledged, false),
        eq(messages.category, 'alert')
      ))
      .orderBy(desc(messages.sentAt));
    
    return results.map(r => ({
      ...r.trader_messages,
      message: r.messages
    }));
  }

  async createTraderMessage(traderMessage: InsertTraderMessage): Promise<TraderMessage> {
    const [created] = await db().insert(traderMessages).values(traderMessage).returning();
    return created;
  }

  async markAsRead(id: string): Promise<TraderMessage | undefined> {
    const [updated] = await db()
      .update(traderMessages)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(traderMessages.id, id))
      .returning();
    return updated || undefined;
  }

  async markAsAcknowledged(id: string): Promise<TraderMessage | undefined> {
    const [updated] = await db()
      .update(traderMessages)
      .set({ isAcknowledged: true, acknowledgedAt: new Date(), isRead: true, readAt: new Date() })
      .where(eq(traderMessages.id, id))
      .returning();
    return updated || undefined;
  }

  async getUnreadCount(traderId: string): Promise<number> {
    const result = await db()
      .select({ count: sql<number>`count(*)` })
      .from(traderMessages)
      .where(and(
        eq(traderMessages.traderId, traderId),
        eq(traderMessages.isRead, false)
      ));
    return Number(result[0]?.count) || 0;
  }

  async markAllTraderMessagesAsRead(): Promise<void> {
    await db()
      .update(traderMessages)
      .set({ isRead: true, readAt: new Date(), isAcknowledged: true, acknowledgedAt: new Date() })
      .where(eq(traderMessages.isRead, false));
  }

  // Trader application operations
  async getAllTraderApplications(limit?: number, offset?: number): Promise<TraderApplication[]> {
    let query = db().select().from(traderApplications).orderBy(desc(traderApplications.createdAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getAllTraderApplicationsForList(limit?: number, offset?: number): Promise<TraderApplicationListItem[]> {
    let query = db().select({
      id: traderApplications.id,
      companyName: traderApplications.companyName,
      email: traderApplications.email,
      status: traderApplications.status,
      createdAt: traderApplications.createdAt,
    }).from(traderApplications).orderBy(desc(traderApplications.createdAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getTraderApplicationsByStatus(status: string): Promise<TraderApplication[]> {
    return await db().select().from(traderApplications)
      .where(eq(traderApplications.status, status))
      .orderBy(desc(traderApplications.createdAt));
  }

  async getTraderApplicationById(id: string): Promise<TraderApplication | undefined> {
    const [application] = await db().select().from(traderApplications).where(eq(traderApplications.id, id));
    return application || undefined;
  }

  async createTraderApplication(application: InsertTraderApplication): Promise<TraderApplication> {
    const [created] = await db().insert(traderApplications).values({ ...application, email: application.email.toLowerCase() }).returning();
    return created;
  }

  async updateTraderApplicationStatus(id: string, status: string, tags?: { primaryTag?: string; subTags?: string }, marketCategoryIds?: string[]): Promise<TraderApplication | undefined> {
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

  async updateTraderApplication(id: string, data: Partial<InsertTraderApplication>): Promise<TraderApplication | undefined> {
    const [updated] = await db()
      .update(traderApplications)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(traderApplications.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTraderApplication(id: string): Promise<boolean> {
    const result = await db().delete(traderApplications).where(eq(traderApplications.id, id)).returning();
    return result.length > 0;
  }

  async createApplicationMessage(data: InsertApplicationMessage): Promise<ApplicationMessage> {
    const [created] = await db().insert(applicationMessages).values(data).returning();
    return created;
  }

  // Trader check-in operations
  async getCheckInsByMarketId(marketId: string, date?: string): Promise<TraderCheckIn[]> {
    if (date) {
      return await db().select().from(traderCheckIns).where(
        and(eq(traderCheckIns.marketId, marketId), eq(traderCheckIns.checkInDate, date))
      );
    }
    return await db().select().from(traderCheckIns).where(eq(traderCheckIns.marketId, marketId));
  }

  async getCheckInsByTraderId(traderId: string): Promise<(TraderCheckIn & { categoryId: string | null })[]> {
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

  async getCheckInById(id: string): Promise<TraderCheckIn | undefined> {
    const [checkIn] = await db().select().from(traderCheckIns).where(eq(traderCheckIns.id, id));
    return checkIn || undefined;
  }

  async createCheckIn(checkIn: InsertTraderCheckIn): Promise<TraderCheckIn> {
    const [created] = await db().insert(traderCheckIns).values(checkIn).returning();
    return created;
  }

  async updateCheckIn(id: string, checkIn: Partial<InsertTraderCheckIn>): Promise<TraderCheckIn | undefined> {
    const [updated] = await db().update(traderCheckIns).set(checkIn).where(eq(traderCheckIns.id, id)).returning();
    return updated || undefined;
  }

  // Site diary entry operations
  async getDiaryEntriesByMarketId(marketId: string, date?: string): Promise<SiteDiaryEntry[]> {
    const conditions = [eq(siteDiaryEntries.marketId, marketId)];
    if (date) {
      const dayStart = new Date(date + "T00:00:00");
      const dayEnd = new Date(date + "T23:59:59.999");
      conditions.push(gte(siteDiaryEntries.createdAt, dayStart));
      conditions.push(lte(siteDiaryEntries.createdAt, dayEnd));
    }
    return await db().select().from(siteDiaryEntries).where(and(...conditions)).orderBy(desc(siteDiaryEntries.createdAt));
  }

  async createDiaryEntry(entry: InsertSiteDiaryEntry): Promise<SiteDiaryEntry> {
    const values = { ...entry, resolvedAt: entry.resolved ? new Date() : undefined };
    const [created] = await db().insert(siteDiaryEntries).values(values).returning();
    return created;
  }

  async updateDiaryEntry(id: string, marketId: string, entry: Partial<InsertSiteDiaryEntry>): Promise<SiteDiaryEntry | undefined> {
    const resolvedAt = entry.resolved === true ? new Date() : (entry.resolved === false || entry.resolved === null) ? null : undefined;
    const values = resolvedAt !== undefined ? { ...entry, resolvedAt } : entry;
    const [updated] = await db().update(siteDiaryEntries).set(values).where(and(eq(siteDiaryEntries.id, id), eq(siteDiaryEntries.marketId, marketId))).returning();
    return updated || undefined;
  }

  async deleteDiaryEntry(id: string, marketId: string): Promise<boolean> {
    const result = await db().delete(siteDiaryEntries).where(and(eq(siteDiaryEntries.id, id), eq(siteDiaryEntries.marketId, marketId))).returning();
    return result.length > 0;
  }

  // Market photo operations
  async getPhotosByMarketId(marketId: string): Promise<MarketPhoto[]> {
    return await db().select().from(marketPhotos).where(eq(marketPhotos.marketId, marketId)).orderBy(desc(marketPhotos.takenAt));
  }

  async createPhoto(photo: InsertMarketPhoto): Promise<MarketPhoto> {
    const [created] = await db().insert(marketPhotos).values(photo).returning();
    return created;
  }

  // Market checklist operations
  async getChecklistsByMarketId(marketId: string, checkDate?: string): Promise<MarketChecklist[]> {
    const conditions = [eq(marketChecklists.marketId, marketId)];
    if (checkDate) {
      conditions.push(or(eq(marketChecklists.checkDate, checkDate), isNull(marketChecklists.checkDate))!);
    }
    return await db().select().from(marketChecklists).where(and(...conditions));
  }

  async getChecklistByMarketAndType(marketId: string, type: string, checkDate?: string): Promise<MarketChecklist | undefined> {
    const conditions = [eq(marketChecklists.marketId, marketId), eq(marketChecklists.type, type)];
    if (checkDate) {
      conditions.push(or(eq(marketChecklists.checkDate, checkDate), isNull(marketChecklists.checkDate))!);
    }
    const results = await db().select().from(marketChecklists)
      .where(and(...conditions));
    if (results.length <= 1) return results[0] || undefined;
    return results.find(r => r.checkDate === checkDate) || results[0] || undefined;
  }

  async getChecklistById(id: string): Promise<MarketChecklist | undefined> {
    const [checklist] = await db().select().from(marketChecklists).where(eq(marketChecklists.id, id));
    return checklist || undefined;
  }

  async createChecklist(checklist: InsertMarketChecklist): Promise<MarketChecklist> {
    const [created] = await db().insert(marketChecklists).values(checklist).returning();
    return created;
  }

  async updateChecklist(id: string, checklist: Partial<InsertMarketChecklist>): Promise<MarketChecklist | undefined> {
    const [updated] = await db().update(marketChecklists).set(checklist).where(eq(marketChecklists.id, id)).returning();
    return updated || undefined;
  }

  async getAllChecklistsWithMarketInfo(categoryId?: string): Promise<(MarketChecklist & { marketName: string; marketDate: string; marketCategoryId: string | null })[]> {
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

  // Daily summary operations
  async getAllDailySummaries(): Promise<(DailySummary & { marketName: string; marketDate: string })[]> {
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

  async getDailySummaryByMarketId(marketId: string, date?: string): Promise<DailySummary | undefined> {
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

  async createDailySummary(summary: InsertDailySummary): Promise<DailySummary> {
    const [created] = await db().insert(dailySummaries).values(summary).returning();
    return created;
  }

  async updateDailySummary(id: string, summary: Partial<InsertDailySummary>): Promise<DailySummary | undefined> {
    const [updated] = await db().update(dailySummaries).set(summary).where(eq(dailySummaries.id, id)).returning();
    return updated || undefined;
  }

  // Organiser notification operations
  async getAllOrganiserNotifications(limit?: number, offset?: number): Promise<OrganiserNotification[]> {
    let query = db().select().from(organiserNotifications).orderBy(desc(organiserNotifications.createdAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getUnreadOrganiserNotifications(): Promise<OrganiserNotification[]> {
    return await db().select().from(organiserNotifications)
      .where(eq(organiserNotifications.isRead, false))
      .orderBy(desc(organiserNotifications.createdAt));
  }

  async getOrganiserNotificationCount(): Promise<number> {
    const cached = cache.get<number>(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
    if (cached !== undefined) return cached;
    const result = await db().select({ count: sql<number>`count(*)` })
      .from(organiserNotifications)
      .where(eq(organiserNotifications.isRead, false));
    const count = Number(result[0]?.count || 0);
    cache.set(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT, count, CACHE_TTL.ORGANISER_NOTIFICATION_COUNT);
    return count;
  }

  async getOrganiserUnreadMessageCount(): Promise<number> {
    const cached = cache.get<number>(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
    if (cached !== undefined) return cached;
    const result = await db().select({ count: sql<number>`count(*)` })
      .from(organiserNotifications)
      .where(and(eq(organiserNotifications.isRead, false), eq(organiserNotifications.type, 'message')));
    const count = Number(result[0]?.count || 0);
    cache.set(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT, count, CACHE_TTL.ORGANISER_UNREAD_MESSAGE_COUNT);
    return count;
  }

  async createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification> {
    const [created] = await db().insert(organiserNotifications).values(notification).returning();
    cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
    cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
    const shouldPush = notification.type === 'message' || created.title === 'New Trader Registration';
    if (shouldPush) {
      import('./services/pushNotifications').then(({ sendPushToAllStaff }) => {
        sendPushToAllStaff(created.title, created.content).catch(() => {});
      }).catch(() => {});
    }
    return created;
  }

  async markOrganiserNotificationAsRead(id: string): Promise<OrganiserNotification | undefined> {
    const [updated] = await db().update(organiserNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(organiserNotifications.id, id))
      .returning();
    cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
    cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
    return updated || undefined;
  }

  async markAllOrganiserNotificationsAsRead(): Promise<void> {
    await db().update(organiserNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(organiserNotifications.isRead, false));
    cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
    cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
  }

  // Trader notification operations
  async getTraderNotifications(traderId: string): Promise<TraderNotification[]> {
    return await db().select().from(traderNotifications)
      .where(eq(traderNotifications.traderId, traderId))
      .orderBy(desc(traderNotifications.createdAt));
  }

  async getUnreadTraderNotifications(traderId: string): Promise<TraderNotification[]> {
    return await db().select().from(traderNotifications)
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ))
      .orderBy(desc(traderNotifications.createdAt));
  }

  async getTraderNotificationCount(traderId: string): Promise<number> {
    const result = await db().select({ count: sql<number>`count(*)` })
      .from(traderNotifications)
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ));
    return Number(result[0]?.count || 0);
  }

  async createTraderNotification(notification: InsertTraderNotification): Promise<TraderNotification> {
    const [created] = await db().insert(traderNotifications).values(notification).returning();
    import('./services/pushNotifications').then(({ sendPushToTrader }) => {
      sendPushToTrader(notification.traderId, created.title, created.content).catch(() => {});
    }).catch(() => {});
    return created;
  }

  async getTraderNotificationById(id: string): Promise<TraderNotification | undefined> {
    const [notif] = await db().select().from(traderNotifications).where(eq(traderNotifications.id, id));
    return notif || undefined;
  }

  async markTraderNotificationAsRead(id: string): Promise<TraderNotification | undefined> {
    const [updated] = await db().update(traderNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(traderNotifications.id, id))
      .returning();
    return updated || undefined;
  }

  async markAllTraderNotificationsAsRead(traderId: string): Promise<void> {
    await db().update(traderNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ));
  }

  // Compliance document operations
  async getDocumentsByTraderId(traderId: string): Promise<ComplianceDocument[]> {
    return await db().select().from(complianceDocuments)
      .where(eq(complianceDocuments.traderId, traderId))
      .orderBy(complianceDocuments.documentType);
  }

  async getDocumentById(id: string): Promise<ComplianceDocument | undefined> {
    const [document] = await db().select().from(complianceDocuments).where(eq(complianceDocuments.id, id));
    return document || undefined;
  }

  async getDocumentByTraderAndType(traderId: string, documentType: string): Promise<ComplianceDocument | undefined> {
    const [document] = await db().select().from(complianceDocuments)
      .where(and(
        eq(complianceDocuments.traderId, traderId),
        eq(complianceDocuments.documentType, documentType)
      ));
    return document || undefined;
  }

  async createDocument(document: InsertComplianceDocument): Promise<ComplianceDocument> {
    const [created] = await db().insert(complianceDocuments).values(document).returning();
    cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
    return created;
  }

  async updateDocument(id: string, document: Partial<InsertComplianceDocument>): Promise<ComplianceDocument | undefined> {
    const [updated] = await db().update(complianceDocuments)
      .set(document)
      .where(eq(complianceDocuments.id, id))
      .returning();
    cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
    return updated || undefined;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db().delete(complianceDocuments).where(eq(complianceDocuments.id, id)).returning();
    cache.invalidate(CACHE_KEYS.DOCUMENT_STATS);
    return result.length > 0;
  }

  async getAllComplianceDocuments(limit?: number, offset?: number): Promise<ComplianceDocument[]> {
    let query = db().select().from(complianceDocuments);
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getComplianceMap(): Promise<Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }>> {
    const now = new Date().toISOString().split('T')[0];
    const docs = await db().select({
      traderId: complianceDocuments.traderId,
      status: complianceDocuments.status,
      expiryDate: complianceDocuments.expiryDate,
    }).from(complianceDocuments);

    const map: Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }> = {};
    for (const doc of docs) {
      if (!map[doc.traderId]) {
        map[doc.traderId] = { hasExpired: false, expiredCount: 0, approvedCount: 0, totalCount: 0 };
      }
      const entry = map[doc.traderId];
      entry.totalCount++;
      if (doc.status === 'approved') entry.approvedCount++;
      const isExpired = doc.expiryDate && new Date(doc.expiryDate).toISOString().split('T')[0] < now;
      if (isExpired) {
        entry.expiredCount++;
        entry.hasExpired = true;
      }
    }
    return map;
  }

  async getAllPendingDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]> {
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

  async getAllExpiredDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]> {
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

  async getDocumentStats(): Promise<{ pending: number; expired: number; approved: number }> {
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

  async reviewDocument(id: string, status: string, reviewNotes?: string): Promise<ComplianceDocument | undefined> {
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

  // Trader interest request operations
  async getAllInterestRequests(limit?: number, offset?: number): Promise<TraderInterestRequest[]> {
    let query = db().select().from(traderInterestRequests)
      .orderBy(desc(traderInterestRequests.createdAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getInterestRequestsByTraderId(traderId: string): Promise<TraderInterestRequest[]> {
    return await db().select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.traderId, traderId))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async getInterestRequestsByMarketId(marketId: string): Promise<TraderInterestRequest[]> {
    return await db().select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.marketId, marketId))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async getInterestRequestById(id: string): Promise<TraderInterestRequest | undefined> {
    const [request] = await db().select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.id, id));
    return request || undefined;
  }

  async getPendingInterestRequests(): Promise<TraderInterestRequest[]> {
    return await db().select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.status, 'pending'))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async createInterestRequest(request: InsertTraderInterestRequest): Promise<TraderInterestRequest> {
    const [newRequest] = await db().insert(traderInterestRequests).values(request).returning();
    return newRequest;
  }

  async updateInterestRequest(id: string, data: Partial<InsertTraderInterestRequest>): Promise<TraderInterestRequest | undefined> {
    const [updated] = await db().update(traderInterestRequests)
      .set({ ...data, respondedAt: data.status && data.status !== 'pending' ? new Date() : undefined })
      .where(eq(traderInterestRequests.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInterestRequest(id: string): Promise<boolean> {
    const result = await db().delete(traderInterestRequests)
      .where(eq(traderInterestRequests.id, id));
    return true;
  }

  async getInterestRequestByTraderAndMarket(traderId: string, marketId: string): Promise<TraderInterestRequest | undefined> {
    const [request] = await db().select().from(traderInterestRequests)
      .where(and(
        eq(traderInterestRequests.traderId, traderId),
        eq(traderInterestRequests.marketId, marketId)
      ));
    return request || undefined;
  }

  // Trader Staff operations
  async getStaffByTraderId(traderId: string): Promise<TraderStaff[]> {
    return await db().select().from(traderStaff)
      .where(eq(traderStaff.traderId, traderId))
      .orderBy(traderStaff.name);
  }

  async getStaffById(id: string): Promise<TraderStaff | undefined> {
    const [staff] = await db().select().from(traderStaff).where(eq(traderStaff.id, id));
    return staff || undefined;
  }

  async createStaff(staff: InsertTraderStaff): Promise<TraderStaff> {
    const [newStaff] = await db().insert(traderStaff).values(staff).returning();
    return newStaff;
  }

  async updateStaff(id: string, data: Partial<InsertTraderStaff>): Promise<TraderStaff | undefined> {
    const [updated] = await db().update(traderStaff)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(traderStaff.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStaff(id: string): Promise<boolean> {
    // First delete related inductions
    await db().delete(staffInductions).where(eq(staffInductions.staffId, id));
    const result = await db().delete(traderStaff).where(eq(traderStaff.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Staff Induction operations
  async getInductionsByStaffId(staffId: string): Promise<StaffInduction[]> {
    return await db().select().from(staffInductions)
      .where(eq(staffInductions.staffId, staffId));
  }

  async getInductionsByStaffIds(staffIds: string[]): Promise<StaffInduction[]> {
    if (staffIds.length === 0) return [];
    return await db().select().from(staffInductions)
      .where(inArray(staffInductions.staffId, staffIds));
  }

  async getInductionsByTraderId(traderId: string): Promise<StaffInduction[]> {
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

  async createInduction(induction: InsertStaffInduction): Promise<StaffInduction> {
    const [newInduction] = await db().insert(staffInductions).values(induction).returning();
    return newInduction;
  }

  async getInductionById(id: string): Promise<StaffInduction | undefined> {
    const [induction] = await db().select().from(staffInductions).where(eq(staffInductions.id, id));
    return induction || undefined;
  }

  async updateInduction(id: string, data: Partial<InsertStaffInduction>): Promise<StaffInduction | undefined> {
    const updateData: any = { ...data, updatedAt: new Date() };
    if (data.status === 'completed' && !data.completedAt) {
      updateData.completedAt = new Date();
    }
    const [updated] = await db().update(staffInductions)
      .set(updateData)
      .where(eq(staffInductions.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInduction(id: string): Promise<boolean> {
    const result = await db().delete(staffInductions).where(eq(staffInductions.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Market Broadcast operations
  async getBroadcastsByMarketId(marketId: string): Promise<MarketBroadcast[]> {
    return await db().select().from(marketBroadcasts)
      .where(eq(marketBroadcasts.marketId, marketId))
      .orderBy(desc(marketBroadcasts.sentAt));
  }

  async createBroadcast(broadcast: InsertMarketBroadcast): Promise<MarketBroadcast> {
    const [newBroadcast] = await db().insert(marketBroadcasts).values(broadcast).returning();
    return newBroadcast;
  }

  // Trader Notes operations
  async getTraderNotes(traderId: string): Promise<TraderNote[]> {
    return await db().select().from(traderNotes)
      .where(eq(traderNotes.traderId, traderId))
      .orderBy(desc(traderNotes.createdAt));
  }

  async createTraderNote(note: InsertTraderNote): Promise<TraderNote> {
    const [newNote] = await db().insert(traderNotes).values(note).returning();
    return newNote;
  }

  // Trader Issue Photos operations
  async getIssuePhotosByTraderId(traderId: string): Promise<TraderIssuePhoto[]> {
    return await db().select().from(traderIssuePhotos)
      .where(eq(traderIssuePhotos.traderId, traderId))
      .orderBy(desc(traderIssuePhotos.createdAt));
  }

  async getIssuePhotosByNoteId(traderNoteId: string): Promise<TraderIssuePhoto[]> {
    return await db().select().from(traderIssuePhotos)
      .where(eq(traderIssuePhotos.traderNoteId, traderNoteId))
      .orderBy(desc(traderIssuePhotos.createdAt));
  }

  async getIssuePhotosByScorecardNoteId(scorecardNoteId: string): Promise<TraderIssuePhoto[]> {
    return await db().select().from(traderIssuePhotos)
      .where(eq(traderIssuePhotos.scorecardNoteId, scorecardNoteId))
      .orderBy(desc(traderIssuePhotos.createdAt));
  }

  async getIssuePhotoById(id: string): Promise<TraderIssuePhoto | undefined> {
    const [photo] = await db().select().from(traderIssuePhotos).where(eq(traderIssuePhotos.id, id));
    return photo || undefined;
  }

  async createIssuePhoto(photo: InsertTraderIssuePhoto): Promise<TraderIssuePhoto> {
    const [created] = await db().insert(traderIssuePhotos).values(photo).returning();
    return created;
  }

  async deleteIssuePhoto(id: string): Promise<boolean> {
    const result = await db().delete(traderIssuePhotos).where(eq(traderIssuePhotos.id, id)).returning();
    return result.length > 0;
  }

  // Incident diary entries by market IDs
  async getIncidentDiaryEntriesByMarketIds(marketIds: string[]): Promise<SiteDiaryEntry[]> {
    if (marketIds.length === 0) return [];
    return await db().select().from(siteDiaryEntries)
      .where(and(
        eq(siteDiaryEntries.category, 'incident'),
        inArray(siteDiaryEntries.marketId, marketIds)
      ))
      .orderBy(desc(siteDiaryEntries.createdAt));
  }

  // Conversation operations
  async getConversationThreadsByTrader(traderId: string): Promise<(ConversationThread & { traderName: string })[]> {
    const results = await db().select({
      id: conversationThreads.id,
      traderId: conversationThreads.traderId,
      subject: conversationThreads.subject,
      lastMessageAt: conversationThreads.lastMessageAt,
      traderUnreadCount: conversationThreads.traderUnreadCount,
      organiserUnreadCount: conversationThreads.organiserUnreadCount,
      createdAt: conversationThreads.createdAt,
      traderName: traders.businessName,
    }).from(conversationThreads)
      .innerJoin(traders, eq(conversationThreads.traderId, traders.id))
      .where(eq(conversationThreads.traderId, traderId))
      .orderBy(desc(conversationThreads.lastMessageAt));
    return results;
  }

  async getAllConversationThreads(limit?: number, offset?: number): Promise<(ConversationThread & { traderName: string })[]> {
    let query = db().select({
      id: conversationThreads.id,
      traderId: conversationThreads.traderId,
      subject: conversationThreads.subject,
      lastMessageAt: conversationThreads.lastMessageAt,
      traderUnreadCount: conversationThreads.traderUnreadCount,
      organiserUnreadCount: conversationThreads.organiserUnreadCount,
      createdAt: conversationThreads.createdAt,
      traderName: traders.businessName,
    }).from(conversationThreads)
      .innerJoin(traders, eq(conversationThreads.traderId, traders.id))
      .orderBy(desc(conversationThreads.lastMessageAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  async getConversationThread(id: string): Promise<ConversationThread | undefined> {
    const [thread] = await db().select().from(conversationThreads).where(eq(conversationThreads.id, id));
    return thread || undefined;
  }

  async createConversationThread(thread: InsertConversationThread): Promise<ConversationThread> {
    const [created] = await db().insert(conversationThreads).values(thread).returning();
    return created;
  }

  async getConversationMessages(threadId: string): Promise<ConversationMessage[]> {
    return await db().select().from(conversationMessages)
      .where(eq(conversationMessages.threadId, threadId))
      .orderBy(conversationMessages.createdAt);
  }

  async createConversationMessage(message: InsertConversationMessage): Promise<ConversationMessage> {
    const [created] = await db().insert(conversationMessages).values(message).returning();
    return created;
  }

  async updateThreadLastMessage(threadId: string): Promise<void> {
    await db().update(conversationThreads)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversationThreads.id, threadId));
  }

  async incrementThreadUnread(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
    if (side === 'trader') {
      await db().update(conversationThreads)
        .set({ traderUnreadCount: sql`${conversationThreads.traderUnreadCount} + 1` })
        .where(eq(conversationThreads.id, threadId));
    } else {
      await db().update(conversationThreads)
        .set({ organiserUnreadCount: sql`${conversationThreads.organiserUnreadCount} + 1` })
        .where(eq(conversationThreads.id, threadId));
    }
  }

  async markThreadRead(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
    if (side === 'trader') {
      await db().update(conversationThreads)
        .set({ traderUnreadCount: 0 })
        .where(eq(conversationThreads.id, threadId));
    } else {
      await db().update(conversationThreads)
        .set({ organiserUnreadCount: 0 })
        .where(eq(conversationThreads.id, threadId));
    }
  }

  async getTraderTotalUnreadThreads(traderId: string): Promise<number> {
    const result = await db().select({ count: sql<number>`count(*)` })
      .from(conversationThreads)
      .where(and(
        eq(conversationThreads.traderId, traderId),
        sql`${conversationThreads.traderUnreadCount} > 0`
      ));
    return Number(result[0]?.count || 0);
  }

  async getOrganiserTotalUnreadThreads(): Promise<number> {
    const result = await db().select({ count: sql<number>`count(*)` })
      .from(conversationThreads)
      .where(sql`${conversationThreads.organiserUnreadCount} > 0`);
    return Number(result[0]?.count || 0);
  }

  // Staff member operations
  async getAllStaffMembers(): Promise<StaffMember[]> {
    return await db().select().from(staffMembers).orderBy(desc(staffMembers.createdAt));
  }

  async getStaffMemberById(id: string): Promise<StaffMember | undefined> {
    const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.id, id));
    return staff || undefined;
  }

  async getStaffMemberByEmail(email: string): Promise<StaffMember | undefined> {
    const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.email, email.toLowerCase()));
    return staff || undefined;
  }

  async getStaffMemberByInviteToken(token: string): Promise<StaffMember | undefined> {
    const hashed = hashToken(token);
    const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.inviteToken, hashed));
    return staff || undefined;
  }

  async getStaffMemberByAuth0UserId(auth0UserId: string): Promise<StaffMember | undefined> {
    const [staff] = await db().select().from(staffMembers).where(eq(staffMembers.auth0UserId, auth0UserId));
    return staff || undefined;
  }

  async createStaffMember(staff: InsertStaffMember): Promise<StaffMember> {
    const [created] = await db().insert(staffMembers).values({ ...staff, email: staff.email.toLowerCase() }).returning();
    return created;
  }

  async updateStaffMember(id: string, staff: Partial<InsertStaffMember> & { inviteToken?: string | null; encryptedInviteToken?: string | null }): Promise<StaffMember | undefined> {
    const [updated] = await db()
      .update(staffMembers)
      .set({ ...staff, updatedAt: new Date() })
      .where(eq(staffMembers.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStaffMember(id: string): Promise<boolean> {
    const result = await db().delete(staffMembers).where(eq(staffMembers.id, id)).returning();
    return result.length > 0;
  }

  async isEmailInUse(email: string): Promise<{ inUse: boolean; usedBy?: string }> {
    const normalizedEmail = email.toLowerCase();
    const [existingStaff] = await db().select({ id: staffMembers.id }).from(staffMembers).where(eq(staffMembers.email, normalizedEmail));
    if (existingStaff) return { inUse: true, usedBy: "staff member" };
    const [existingTrader] = await db().select({ id: traders.id }).from(traders).where(eq(traders.email, normalizedEmail));
    if (existingTrader) return { inUse: true, usedBy: "trader" };
    const [existingApp] = await db().select({ id: traderApplications.id }).from(traderApplications).where(eq(traderApplications.email, normalizedEmail));
    if (existingApp) return { inUse: true, usedBy: "trader application" };
    return { inUse: false };
  }

  // Activity log operations
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [created] = await db().insert(activityLogs).values(log).returning();
    cache.invalidate(CACHE_KEYS.ACTIVITY_LOG_COUNT);
    return created;
  }

  async getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    return await db().select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit).offset(offset);
  }

  async getActivityLogCount(): Promise<number> {
    const cached = cache.get<number>(CACHE_KEYS.ACTIVITY_LOG_COUNT);
    if (cached !== undefined) return cached;
    const [result] = await db().select({ count: sql<number>`count(*)` }).from(activityLogs);
    const count = Number(result.count);
    cache.set(CACHE_KEYS.ACTIVITY_LOG_COUNT, count, CACHE_TTL.ACTIVITY_LOG_COUNT);
    return count;
  }

  async getActivityLogsByTraderId(traderId: string, limit?: number, offset?: number): Promise<ActivityLog[]> {
    return await db().select().from(activityLogs)
      .where(eq(activityLogs.targetId, traderId))
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit ?? 50)
      .offset(offset ?? 0);
  }

  async getActivityLogCountByTraderId(traderId: string): Promise<number> {
    const [result] = await db().select({ count: sql<string>`count(*)` }).from(activityLogs)
      .where(eq(activityLogs.targetId, traderId));
    return Number(result.count);
  }

  // Market document operations
  async getMarketDocuments(marketId: string): Promise<MarketDocument[]> {
    return await db().select().from(marketDocuments).where(eq(marketDocuments.marketId, marketId)).orderBy(marketDocuments.uploadedAt);
  }

  async getMarketDocumentsByType(marketId: string, documentType: string): Promise<MarketDocument[]> {
    return await db().select().from(marketDocuments)
      .where(and(eq(marketDocuments.marketId, marketId), eq(marketDocuments.documentType, documentType)))
      .orderBy(marketDocuments.uploadedAt);
  }

  async createMarketDocument(doc: InsertMarketDocument): Promise<MarketDocument> {
    const [created] = await db().insert(marketDocuments).values(doc).returning();
    return created;
  }

  async deleteMarketDocument(id: string): Promise<boolean> {
    const result = await db().delete(marketDocuments).where(eq(marketDocuments.id, id)).returning();
    return result.length > 0;
  }

  // All check-ins
  async getAllCheckIns(limit?: number, offset?: number): Promise<TraderCheckIn[]> {
    let query = db().select().from(traderCheckIns);
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  // Scorecard feedback operations
  async getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]> {
    return await db().select().from(scorecardFeedback).where(eq(scorecardFeedback.traderId, traderId)).orderBy(desc(scorecardFeedback.createdAt));
  }

  async getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]> {
    return await db().select().from(scorecardFeedback).where(eq(scorecardFeedback.marketId, marketId)).orderBy(desc(scorecardFeedback.createdAt));
  }

  async createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback> {
    const [created] = await db().insert(scorecardFeedback).values(feedback).returning();
    return created;
  }

  async getAllScorecardFeedback(limit?: number, offset?: number): Promise<ScorecardFeedback[]> {
    let query = db().select().from(scorecardFeedback).orderBy(desc(scorecardFeedback.createdAt));
    if (limit !== undefined) query = query.limit(limit) as any;
    if (offset !== undefined) query = query.offset(offset) as any;
    return await query;
  }

  // Scorecard notes operations
  async getScorecardNotesByTraderId(traderId: string): Promise<ScorecardNote[]> {
    return await db().select().from(scorecardNotes).where(eq(scorecardNotes.traderId, traderId)).orderBy(desc(scorecardNotes.createdAt));
  }

  async createScorecardNote(note: InsertScorecardNote): Promise<ScorecardNote> {
    const [created] = await db().insert(scorecardNotes).values(note).returning();
    return created;
  }

  async deleteScorecardNote(id: string): Promise<boolean> {
    const result = await db().delete(scorecardNotes).where(eq(scorecardNotes.id, id)).returning();
    return result.length > 0;
  }

  async getTraderChecksByMarketId(marketId: string): Promise<TraderCheck[]> {
    return await db().select().from(traderChecks).where(eq(traderChecks.marketId, marketId)).orderBy(desc(traderChecks.submittedAt));
  }

  async getTraderCheck(marketId: string, traderId: string, checkDate: string): Promise<TraderCheck | undefined> {
    const [check] = await db().select().from(traderChecks)
      .where(and(
        eq(traderChecks.marketId, marketId),
        eq(traderChecks.traderId, traderId),
        eq(traderChecks.checkDate, checkDate)
      ));
    return check || undefined;
  }

  async upsertTraderCheck(data: InsertTraderCheck): Promise<TraderCheck> {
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

  async hasSubmittedFullCheck(marketId: string, traderId: string, beforeDate: string): Promise<boolean> {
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

  async getIssuesByMarket(marketId: string): Promise<TraderCheckIssue[]> {
    return await db().select().from(traderCheckIssues)
      .where(eq(traderCheckIssues.marketId, marketId))
      .orderBy(desc(traderCheckIssues.createdAt));
  }

  async getIssuesByMarketAndTrader(marketId: string, traderId: string): Promise<TraderCheckIssue[]> {
    return await db().select().from(traderCheckIssues)
      .where(and(
        eq(traderCheckIssues.marketId, marketId),
        eq(traderCheckIssues.traderId, traderId)
      ))
      .orderBy(desc(traderCheckIssues.createdAt));
  }

  async createIssue(data: InsertTraderCheckIssue): Promise<TraderCheckIssue> {
    const [result] = await db().insert(traderCheckIssues).values(data).returning();
    return result;
  }

  async getTraderCheckIssueById(id: string): Promise<TraderCheckIssue | undefined> {
    const [result] = await db().select().from(traderCheckIssues).where(eq(traderCheckIssues.id, id));
    return result || undefined;
  }

  async updateIssueStatus(id: string, status: string, resolvedBy?: string, notes?: string): Promise<TraderCheckIssue | undefined> {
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

  async getOpenIssueCountsByMarket(marketId: string): Promise<{ traderId: string; open: number; escalated: number; resolved: number }[]> {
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

  async getShiftSignInsByMarketId(marketId: string): Promise<ShiftSignIn[]> {
    return await db().select().from(shiftSignIns).where(eq(shiftSignIns.marketId, marketId)).orderBy(desc(shiftSignIns.createdAt));
  }

  async createShiftSignIn(data: InsertShiftSignIn): Promise<ShiftSignIn> {
    const [result] = await db().insert(shiftSignIns).values(data).returning();
    return result;
  }

  async updateShiftSignOut(id: string, signOutTime: string): Promise<ShiftSignIn | undefined> {
    const [result] = await db().update(shiftSignIns)
      .set({ signOutTime })
      .where(eq(shiftSignIns.id, id))
      .returning();
    return result || undefined;
  }

  async updateShiftSignInName(id: string, marketId: string, personName: string): Promise<ShiftSignIn | undefined> {
    const [result] = await db().update(shiftSignIns)
      .set({ personName })
      .where(and(eq(shiftSignIns.id, id), eq(shiftSignIns.marketId, marketId)))
      .returning();
    return result || undefined;
  }

  async savePushSubscription(data: InsertPushSubscription): Promise<PushSubscription> {
    const [result] = await db()
      .insert(pushSubscriptions)
      .values(data)
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: {
          p256dh: data.p256dh,
          auth: data.auth,
          traderId: data.traderId,
          staffMemberId: data.staffMemberId,
        },
      })
      .returning();
    return result;
  }

  async getPushSubscriptionsByTraderId(traderId: string): Promise<PushSubscription[]> {
    return await db().select().from(pushSubscriptions).where(eq(pushSubscriptions.traderId, traderId));
  }

  async getAllStaffPushSubscriptions(): Promise<PushSubscription[]> {
    return await db().select().from(pushSubscriptions).where(sql`${pushSubscriptions.staffMemberId} IS NOT NULL`);
  }

  async deletePushSubscription(endpoint: string): Promise<boolean> {
    const result = await db().delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint)).returning();
    return result.length > 0;
  }

  async deletePushSubscriptionForUser(endpoint: string, entityId: string, entityType: string): Promise<boolean> {
    const ownerCol = entityType === 'trader' ? pushSubscriptions.traderId : pushSubscriptions.staffMemberId;
    const result = await db().delete(pushSubscriptions)
      .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(ownerCol, entityId)))
      .returning();
    return result.length > 0;
  }

  async createPasswordResetToken(email: string, token: string, expiresAt: Date): Promise<PasswordResetToken> {
    const hashed = hashToken(token);
    const [result] = await db().insert(passwordResetTokens).values({ email, token: hashed, expiresAt }).returning();
    return result;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const hashed = hashToken(token);
    const [result] = await db().select().from(passwordResetTokens).where(eq(passwordResetTokens.token, hashed));
    return result || undefined;
  }

  async markPasswordResetTokenUsed(token: string): Promise<void> {
    const hashed = hashToken(token);
    await db().update(passwordResetTokens).set({ usedAt: new Date(), token: null }).where(eq(passwordResetTokens.token, hashed));
  }

  async deleteExpiredPasswordResetTokens(): Promise<void> {
    await db().delete(passwordResetTokens).where(lt(passwordResetTokens.expiresAt, new Date()));
  }

  async getAllCalendarEvents(): Promise<CalendarEvent[]> {
    return await db().select().from(calendarEvents).orderBy(calendarEvents.startDate);
  }

  async getCalendarEventById(id: string): Promise<CalendarEvent | undefined> {
    const [event] = await db().select().from(calendarEvents).where(eq(calendarEvents.id, id));
    return event || undefined;
  }

  async getCalendarEventsByVisibility(visibility: string): Promise<CalendarEvent[]> {
    return await db().select().from(calendarEvents)
      .where(eq(calendarEvents.visibility, visibility))
      .orderBy(calendarEvents.startDate);
  }

  async createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent> {
    const [newEvent] = await db().insert(calendarEvents).values(event).returning();
    return newEvent;
  }

  async updateCalendarEvent(id: string, event: Partial<InsertCalendarEvent>): Promise<CalendarEvent | undefined> {
    const [updated] = await db()
      .update(calendarEvents)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(calendarEvents.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCalendarEvent(id: string): Promise<boolean> {
    const result = await db().delete(calendarEvents).where(eq(calendarEvents.id, id)).returning();
    return result.length > 0;
  }

  async addExcludedDate(id: string, date: string): Promise<CalendarEvent | undefined> {
    const event = await this.getCalendarEventById(id);
    if (!event) return undefined;
    const newExcluded = [...(event.excludedDates || []), date];
    const [updated] = await db()
      .update(calendarEvents)
      .set({ excludedDates: newExcluded, updatedAt: new Date() })
      .where(eq(calendarEvents.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteCalendarEventAndFuture(id: string, fromDate: string): Promise<boolean> {
    const event = await this.getCalendarEventById(id);
    if (!event) return false;
    if (event.recurrenceType === 'none') {
      return this.deleteCalendarEvent(id);
    }
    const dayBefore = new Date(fromDate);
    dayBefore.setDate(dayBefore.getDate() - 1);
    const newEndDate = dayBefore.toISOString().split('T')[0];
    if (newEndDate < event.startDate) {
      return this.deleteCalendarEvent(id);
    }
    await db()
      .update(calendarEvents)
      .set({ recurrenceEndDate: newEndDate, updatedAt: new Date() })
      .where(eq(calendarEvents.id, id));
    return true;
  }

  async getHsChecklistTemplate(categoryId?: string): Promise<HsChecklistTemplate | undefined> {
    const condition = categoryId
      ? eq(hsChecklistTemplate.categoryId, categoryId)
      : isNull(hsChecklistTemplate.categoryId);
    const [row] = await db().select().from(hsChecklistTemplate).where(condition).limit(1);
    return row ?? undefined;
  }

  async upsertHsChecklistTemplate(template: { category: string; items: string[] }[], updatedBy?: string, categoryId?: string): Promise<HsChecklistTemplate> {
    const existing = await this.getHsChecklistTemplate(categoryId);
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

  async getSiteChecksTemplate(categoryId?: string): Promise<SiteChecksTemplate | undefined> {
    const condition = categoryId
      ? eq(siteChecksTemplate.categoryId, categoryId)
      : isNull(siteChecksTemplate.categoryId);
    const [row] = await db().select().from(siteChecksTemplate).where(condition).limit(1);
    return row ?? undefined;
  }

  async upsertSiteChecksTemplate(
    openingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
    closingTemplate: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[],
    updatedBy?: string,
    categoryId?: string
  ): Promise<SiteChecksTemplate> {
    const existing = await this.getSiteChecksTemplate(categoryId);
    if (existing) {
      const [updated] = await db()
        .update(siteChecksTemplate)
        .set({ openingTemplate, closingTemplate, updatedAt: new Date(), updatedBy: updatedBy ?? null })
        .where(eq(siteChecksTemplate.id, existing.id))
        .returning();
      return updated;
    } else {
      const [created] = await db()
        .insert(siteChecksTemplate)
        .values({ openingTemplate, closingTemplate, updatedBy: updatedBy ?? null, categoryId: categoryId ?? null })
        .returning();
      return created;
    }
  }

  async getBombChecksByMarketId(marketId: string, checkDate?: string): Promise<BombCheck[]> {
    if (checkDate) {
      return await db().select().from(bombChecks)
        .where(and(eq(bombChecks.marketId, marketId), eq(bombChecks.checkDate, checkDate)))
        .orderBy(bombChecks.checkHour);
    }
    return await db().select().from(bombChecks).where(eq(bombChecks.marketId, marketId)).orderBy(bombChecks.checkHour);
  }

  async createBombCheck(data: InsertBombCheck): Promise<BombCheck> {
    const [created] = await db().insert(bombChecks).values(data).returning();
    return created;
  }

  async getEquipmentByMarketId(marketId: string): Promise<Equipment[]> {
    return await db().select().from(equipment).where(eq(equipment.marketId, marketId)).orderBy(equipment.sortOrder);
  }

  async createEquipment(data: InsertEquipment): Promise<Equipment> {
    const [created] = await db().insert(equipment).values(data).returning();
    return created;
  }

  async updateEquipment(id: string, data: Partial<InsertEquipment>): Promise<Equipment | undefined> {
    const [updated] = await db().update(equipment).set(data).where(eq(equipment.id, id)).returning();
    return updated || undefined;
  }

  async deleteEquipment(id: string): Promise<boolean> {
    const [deleted] = await db().delete(equipment).where(eq(equipment.id, id)).returning();
    return !!deleted;
  }

  async bulkCreateEquipment(items: InsertEquipment[]): Promise<Equipment[]> {
    if (items.length === 0) return [];
    return await db().insert(equipment).values(items).returning();
  }

  async getGearRequestsByMarketId(marketId: string): Promise<(GearRequest & { requesterName?: string })[]> {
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

  async createGearRequest(data: InsertGearRequest): Promise<GearRequest> {
    const [created] = await db().insert(gearRequests).values(data).returning();
    return created;
  }

  async updateGearRequest(id: string, marketId: string, data: Partial<InsertGearRequest>): Promise<GearRequest | undefined> {
    const setData: Record<string, unknown> = { ...data };
    if (data.status === "fulfilled") {
      setData.fulfilledAt = new Date();
    } else if (data.status === "pending") {
      setData.fulfilledAt = null;
    }
    const [updated] = await db().update(gearRequests).set(setData).where(and(eq(gearRequests.id, id), eq(gearRequests.marketId, marketId))).returning();
    return updated || undefined;
  }

  async deleteGearRequest(id: string, marketId: string): Promise<boolean> {
    const [deleted] = await db().delete(gearRequests).where(and(eq(gearRequests.id, id), eq(gearRequests.marketId, marketId))).returning();
    return !!deleted;
  }
}

export const storage = new DatabaseStorage();
