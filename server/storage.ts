// From blueprint:javascript_database
import { 
  users, traders, employees, marketEvents, markets, traderMarketInvitations,
  marketCategories, traderCategoryAccess, stalls,
  messageTemplates, messages, traderMessages, traderApplications,
  traderCheckIns, marketIncidents, siteDiaryEntries, marketPhotos, marketChecklists, dailySummaries,
  organiserNotifications, traderNotifications, complianceDocuments, traderInterestRequests,
  traderStaff, staffInductions, marketBroadcasts, traderNotes,
  marketDocuments,
  scorecardFeedback, scorecardNotes, traderChecks,
  type User, type InsertUser,
  type Trader, type InsertTrader,
  type Employee, type InsertEmployee,
  type MarketEvent, type InsertMarketEvent,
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
  type MarketIncident, type InsertMarketIncident,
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
  applicationMessages,
  type ApplicationMessage, type InsertApplicationMessage,
  conversationThreads, conversationMessages,
  type ConversationThread, type InsertConversationThread,
  type ConversationMessage, type InsertConversationMessage,
  staffMembers,
  type StaffMember, type InsertStaffMember,
  activityLogs,
  type ActivityLog, type InsertActivityLog
} from "@shared/schema";
import { db } from "./db";
import { eq, or, ilike, sql, inArray, and, desc } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Trader operations
  getAllTraders(): Promise<Trader[]>;
  getTraderById(id: string): Promise<Trader | undefined>;
  getTraderByEmail(email: string): Promise<Trader | undefined>;
  getTraderByAuth0UserId(auth0UserId: string): Promise<Trader | undefined>;
  getTraderByInviteToken(token: string): Promise<Trader | undefined>;
  createTrader(trader: InsertTrader): Promise<Trader>;
  updateTrader(id: string, trader: Partial<InsertTrader>): Promise<Trader | undefined>;
  deleteTrader(id: string): Promise<boolean>;
  searchTraders(query: string): Promise<Trader[]>;
  
  // Employee operations
  getEmployeesByTraderId(traderId: string): Promise<Employee[]>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee | undefined>;
  deleteEmployee(id: string): Promise<boolean>;
  
  // Market event operations (legacy)
  getAllMarketEvents(): Promise<MarketEvent[]>;
  getMarketEventById(id: string): Promise<MarketEvent | undefined>;
  createMarketEvent(event: InsertMarketEvent): Promise<MarketEvent>;
  updateMarketEvent(id: string, event: Partial<InsertMarketEvent>): Promise<MarketEvent | undefined>;
  deleteMarketEvent(id: string): Promise<boolean>;
  
  // Market category operations
  getAllMarketCategories(): Promise<MarketCategory[]>;
  getMarketCategoryById(id: string): Promise<MarketCategory | undefined>;
  createMarketCategory(category: InsertMarketCategory): Promise<MarketCategory>;
  
  // Market operations (individual event dates)
  getAllMarkets(): Promise<Market[]>;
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
  deleteCategoryAccess(traderId: string, categoryId: string): Promise<boolean>;
  getCategoriesForTrader(traderId: string): Promise<MarketCategory[]>;
  getMarketsForTrader(traderId: string): Promise<Market[]>;
  getAcceptedMarketsForTrader(traderId: string): Promise<Market[]>;
  getRelevantMarketsForTrader(traderId: string): Promise<{ market: Market; invitationStatus: string }[]>;
  
  // Trader market invitation operations (for specific event bookings)
  getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]>;
  getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]>;
  getAllInvitations(): Promise<TraderMarketInvitation[]>;
  createInvitation(invitation: InsertTraderMarketInvitation): Promise<TraderMarketInvitation>;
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
  getAllMessages(): Promise<Message[]>;
  getMessageById(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined>;
  deleteMessage(id: string): Promise<boolean>;
  
  // Trader message operations
  getTraderMessagesByTraderId(traderId: string): Promise<TraderMessage[]>;
  getTraderMessagesWithDetails(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  getUnreadTraderMessages(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  getUnacknowledgedAlerts(traderId: string): Promise<(TraderMessage & { message: Message })[]>;
  createTraderMessage(traderMessage: InsertTraderMessage): Promise<TraderMessage>;
  markAsRead(id: string): Promise<TraderMessage | undefined>;
  markAsAcknowledged(id: string): Promise<TraderMessage | undefined>;
  getUnreadCount(traderId: string): Promise<number>;
  
  // Trader application operations
  getAllTraderApplications(): Promise<TraderApplication[]>;
  getTraderApplicationsByStatus(status: string): Promise<TraderApplication[]>;
  getTraderApplicationById(id: string): Promise<TraderApplication | undefined>;
  createTraderApplication(application: InsertTraderApplication): Promise<TraderApplication>;
  updateTraderApplicationStatus(id: string, status: string, tags?: { primaryTag?: string; subTags?: string }): Promise<TraderApplication | undefined>;
  deleteTraderApplication(id: string): Promise<boolean>;
  createApplicationMessage(data: InsertApplicationMessage): Promise<ApplicationMessage>;
  
  // Trader check-in operations
  getCheckInsByMarketId(marketId: string): Promise<TraderCheckIn[]>;
  getCheckInsByTraderId(traderId: string): Promise<TraderCheckIn[]>;
  createCheckIn(checkIn: InsertTraderCheckIn): Promise<TraderCheckIn>;
  updateCheckIn(id: string, checkIn: Partial<InsertTraderCheckIn>): Promise<TraderCheckIn | undefined>;
  
  // Organiser notification operations
  getAllOrganiserNotifications(): Promise<OrganiserNotification[]>;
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
  getAllComplianceDocuments(): Promise<ComplianceDocument[]>;
  
  // Trader interest request operations
  getAllInterestRequests(): Promise<TraderInterestRequest[]>;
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
  getInductionsByTraderId(traderId: string): Promise<StaffInduction[]>;
  createInduction(induction: InsertStaffInduction): Promise<StaffInduction>;
  updateInduction(id: string, data: Partial<InsertStaffInduction>): Promise<StaffInduction | undefined>;
  deleteInduction(id: string): Promise<boolean>;
  
  // Market Broadcast operations
  getBroadcastsByMarketId(marketId: string): Promise<MarketBroadcast[]>;
  createBroadcast(broadcast: InsertMarketBroadcast): Promise<MarketBroadcast>;

  // Trader Notes operations
  getTraderNotes(traderId: string): Promise<TraderNote[]>;
  createTraderNote(note: InsertTraderNote): Promise<TraderNote>;

  // Conversation operations
  getConversationThreadsByTrader(traderId: string): Promise<(ConversationThread & { traderName: string })[]>;
  getAllConversationThreads(): Promise<(ConversationThread & { traderName: string })[]>;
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
  updateStaffMember(id: string, staff: Partial<InsertStaffMember>): Promise<StaffMember | undefined>;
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

  // All check-ins (for scorecard overview)
  getAllCheckIns(): Promise<TraderCheckIn[]>;

  // Scorecard feedback operations
  getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]>;
  getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]>;
  createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback>;
  getAllScorecardFeedback(): Promise<ScorecardFeedback[]>;

  // Scorecard notes operations
  getScorecardNotesByTraderId(traderId: string): Promise<ScorecardNote[]>;
  createScorecardNote(note: InsertScorecardNote): Promise<ScorecardNote>;
  deleteScorecardNote(id: string): Promise<boolean>;

  // Trader checks operations
  getTraderChecksByMarketId(marketId: string): Promise<TraderCheck[]>;
  getTraderCheck(marketId: string, traderId: string, checkDate: string): Promise<TraderCheck | undefined>;
  upsertTraderCheck(data: InsertTraderCheck): Promise<TraderCheck>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Trader operations
  async getAllTraders(): Promise<Trader[]> {
    return await db.select().from(traders).orderBy(traders.businessName);
  }

  async getTraderById(id: string): Promise<Trader | undefined> {
    const [trader] = await db.select().from(traders).where(eq(traders.id, id));
    return trader || undefined;
  }

  async getTraderByEmail(email: string): Promise<Trader | undefined> {
    const [trader] = await db.select().from(traders).where(eq(traders.email, email.toLowerCase()));
    return trader || undefined;
  }

  async getTraderByAuth0UserId(auth0UserId: string): Promise<Trader | undefined> {
    const [trader] = await db.select().from(traders).where(eq(traders.auth0UserId, auth0UserId));
    return trader || undefined;
  }

  async getTraderByInviteToken(token: string): Promise<Trader | undefined> {
    const [trader] = await db.select().from(traders).where(eq(traders.inviteToken, token));
    return trader || undefined;
  }

  async createTrader(trader: InsertTrader): Promise<Trader> {
    const [newTrader] = await db.insert(traders).values({ ...trader, email: trader.email.toLowerCase() }).returning();
    return newTrader;
  }

  async updateTrader(id: string, trader: Partial<InsertTrader>): Promise<Trader | undefined> {
    const [updated] = await db
      .update(traders)
      .set({ ...trader, updatedAt: new Date() })
      .where(eq(traders.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTrader(id: string): Promise<boolean> {
    const result = await db.delete(traders).where(eq(traders.id, id)).returning();
    return result.length > 0;
  }

  async searchTraders(query: string): Promise<Trader[]> {
    return await db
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

  // Employee operations
  async getEmployeesByTraderId(traderId: string): Promise<Employee[]> {
    return await db.select().from(employees).where(eq(employees.traderId, traderId));
  }

  async createEmployee(employee: InsertEmployee): Promise<Employee> {
    const [newEmployee] = await db.insert(employees).values(employee).returning();
    return newEmployee;
  }

  async updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee | undefined> {
    const [updated] = await db
      .update(employees)
      .set(employee)
      .where(eq(employees.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteEmployee(id: string): Promise<boolean> {
    const result = await db.delete(employees).where(eq(employees.id, id)).returning();
    return result.length > 0;
  }

  // Market event operations
  async getAllMarketEvents(): Promise<MarketEvent[]> {
    return await db.select().from(marketEvents).orderBy(marketEvents.date);
  }

  async getMarketEventById(id: string): Promise<MarketEvent | undefined> {
    const [event] = await db.select().from(marketEvents).where(eq(marketEvents.id, id));
    return event || undefined;
  }

  async createMarketEvent(event: InsertMarketEvent): Promise<MarketEvent> {
    const [newEvent] = await db.insert(marketEvents).values(event).returning();
    return newEvent;
  }

  async updateMarketEvent(id: string, event: Partial<InsertMarketEvent>): Promise<MarketEvent | undefined> {
    const [updated] = await db
      .update(marketEvents)
      .set(event)
      .where(eq(marketEvents.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMarketEvent(id: string): Promise<boolean> {
    const result = await db.delete(marketEvents).where(eq(marketEvents.id, id)).returning();
    return result.length > 0;
  }

  // Market category operations
  async getAllMarketCategories(): Promise<MarketCategory[]> {
    return await db.select().from(marketCategories).orderBy(marketCategories.name);
  }

  async getMarketCategoryById(id: string): Promise<MarketCategory | undefined> {
    const [category] = await db.select().from(marketCategories).where(eq(marketCategories.id, id));
    return category || undefined;
  }

  async createMarketCategory(category: InsertMarketCategory): Promise<MarketCategory> {
    const [newCategory] = await db.insert(marketCategories).values(category).returning();
    return newCategory;
  }

  async updateMarketCategory(id: string, category: Partial<InsertMarketCategory>): Promise<MarketCategory | undefined> {
    const [updated] = await db
      .update(marketCategories)
      .set({ ...category, updatedAt: new Date() })
      .where(eq(marketCategories.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMarketCategory(id: string): Promise<boolean> {
    const result = await db.delete(marketCategories).where(eq(marketCategories.id, id)).returning();
    return result.length > 0;
  }

  // Market operations (individual event dates)
  async getAllMarkets(): Promise<Market[]> {
    return await db.select().from(markets).orderBy(markets.date);
  }

  async getMarketById(id: string): Promise<Market | undefined> {
    const [market] = await db.select().from(markets).where(eq(markets.id, id));
    return market || undefined;
  }

  async getMarketsByOrganiserId(organiserId: string): Promise<Market[]> {
    return await db.select().from(markets).where(eq(markets.organiserId, organiserId)).orderBy(markets.date);
  }

  async getMarketsByCategoryId(categoryId: string): Promise<Market[]> {
    return await db.select().from(markets).where(eq(markets.categoryId, categoryId)).orderBy(markets.date);
  }

  async createMarket(market: InsertMarket): Promise<Market> {
    const [newMarket] = await db.insert(markets).values(market).returning();
    return newMarket;
  }

  async updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined> {
    const [updated] = await db
      .update(markets)
      .set({ ...market, updatedAt: new Date() })
      .where(eq(markets.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMarket(id: string): Promise<boolean> {
    const result = await db.delete(markets).where(eq(markets.id, id)).returning();
    return result.length > 0;
  }

  // Trader category access operations
  async getCategoryAccessByTraderId(traderId: string): Promise<TraderCategoryAccess[]> {
    return await db.select().from(traderCategoryAccess).where(eq(traderCategoryAccess.traderId, traderId));
  }

  async getCategoryAccessByCategoryId(categoryId: string): Promise<TraderCategoryAccess[]> {
    return await db.select().from(traderCategoryAccess).where(eq(traderCategoryAccess.categoryId, categoryId));
  }

  async getAllCategoryAccess(): Promise<TraderCategoryAccess[]> {
    return await db.select().from(traderCategoryAccess);
  }

  async createCategoryAccess(access: InsertTraderCategoryAccess): Promise<TraderCategoryAccess> {
    const [newAccess] = await db.insert(traderCategoryAccess).values(access).returning();
    return newAccess;
  }

  async deleteCategoryAccess(traderId: string, categoryId: string): Promise<boolean> {
    const result = await db.delete(traderCategoryAccess)
      .where(and(
        eq(traderCategoryAccess.traderId, traderId),
        eq(traderCategoryAccess.categoryId, categoryId)
      ))
      .returning();
    return result.length > 0;
  }

  async getCategoriesForTrader(traderId: string): Promise<MarketCategory[]> {
    const access = await this.getCategoryAccessByTraderId(traderId);
    if (access.length === 0) {
      return [];
    }
    const categoryIds = access.map(a => a.categoryId);
    return await db.select().from(marketCategories).where(inArray(marketCategories.id, categoryIds)).orderBy(marketCategories.name);
  }

  async getMarketsForTrader(traderId: string): Promise<Market[]> {
    const categories = await this.getCategoriesForTrader(traderId);
    if (categories.length === 0) {
      return [];
    }
    const categoryIds = categories.map(c => c.id);
    return await db.select().from(markets).where(inArray(markets.categoryId, categoryIds)).orderBy(markets.date);
  }

  async getAcceptedMarketsForTrader(traderId: string): Promise<Market[]> {
    const invitations = await this.getInvitationsByTraderId(traderId);
    const acceptedInvitations = invitations.filter(inv => inv.status === 'accepted');
    if (acceptedInvitations.length === 0) {
      return [];
    }
    const marketIds = acceptedInvitations.map(inv => inv.marketId);
    return await db.select().from(markets).where(inArray(markets.id, marketIds)).orderBy(markets.date);
  }

  async getRelevantMarketsForTrader(traderId: string): Promise<{ market: Market; invitationStatus: string }[]> {
    const invitations = await this.getInvitationsByTraderId(traderId);
    if (invitations.length === 0) {
      return [];
    }
    const marketIds = invitations.map(inv => inv.marketId);
    const relevantMarkets = await db.select().from(markets).where(inArray(markets.id, marketIds)).orderBy(markets.date);
    return relevantMarkets.map(market => {
      const invitation = invitations.find(inv => inv.marketId === market.id);
      return {
        market,
        invitationStatus: invitation?.status || 'pending',
      };
    });
  }

  // Trader market invitation operations (for specific event bookings)
  async getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]> {
    return await db.select().from(traderMarketInvitations).where(eq(traderMarketInvitations.traderId, traderId));
  }

  async getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]> {
    return await db.select().from(traderMarketInvitations).where(eq(traderMarketInvitations.marketId, marketId));
  }

  async getAllInvitations(): Promise<TraderMarketInvitation[]> {
    return await db.select().from(traderMarketInvitations);
  }

  async createInvitation(invitation: InsertTraderMarketInvitation): Promise<TraderMarketInvitation> {
    const [newInvitation] = await db.insert(traderMarketInvitations).values(invitation).returning();
    return newInvitation;
  }

  async updateInvitation(id: string, invitation: Partial<InsertTraderMarketInvitation>): Promise<TraderMarketInvitation | undefined> {
    const [updated] = await db
      .update(traderMarketInvitations)
      .set({ ...invitation, respondedAt: new Date() })
      .where(eq(traderMarketInvitations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInvitation(id: string): Promise<boolean> {
    const result = await db.delete(traderMarketInvitations).where(eq(traderMarketInvitations.id, id)).returning();
    return result.length > 0;
  }

  async deleteInvitationByTraderAndMarket(traderId: string, marketId: string): Promise<boolean> {
    const result = await db.delete(traderMarketInvitations)
      .where(sql`${traderMarketInvitations.traderId} = ${traderId} AND ${traderMarketInvitations.marketId} = ${marketId}`)
      .returning();
    return result.length > 0;
  }

  // Stall operations
  async getStallsByCategoryId(categoryId: string): Promise<Stall[]> {
    return await db.select().from(stalls).where(eq(stalls.categoryId, categoryId)).orderBy(stalls.number);
  }

  async getStallById(id: string): Promise<Stall | undefined> {
    const [stall] = await db.select().from(stalls).where(eq(stalls.id, id));
    return stall || undefined;
  }

  async createStall(stall: InsertStall): Promise<Stall> {
    const [created] = await db.insert(stalls).values(stall).returning();
    return created;
  }

  async updateStall(id: string, stall: Partial<InsertStall>): Promise<Stall | undefined> {
    const [updated] = await db
      .update(stalls)
      .set({ ...stall, updatedAt: new Date() })
      .where(eq(stalls.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStall(id: string): Promise<boolean> {
    const result = await db.delete(stalls).where(eq(stalls.id, id)).returning();
    return result.length > 0;
  }

  // Message template operations
  async getAllMessageTemplates(): Promise<MessageTemplate[]> {
    return await db.select().from(messageTemplates).orderBy(messageTemplates.name);
  }

  async getMessageTemplateById(id: string): Promise<MessageTemplate | undefined> {
    const [template] = await db.select().from(messageTemplates).where(eq(messageTemplates.id, id));
    return template || undefined;
  }

  async createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate> {
    const [created] = await db.insert(messageTemplates).values(template).returning();
    return created;
  }

  async updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<MessageTemplate | undefined> {
    const [updated] = await db
      .update(messageTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(messageTemplates.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMessageTemplate(id: string): Promise<boolean> {
    const result = await db.delete(messageTemplates).where(eq(messageTemplates.id, id)).returning();
    return result.length > 0;
  }

  // Message operations
  async getAllMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.sentAt));
  }

  async getMessageById(id: string): Promise<Message | undefined> {
    const [message] = await db.select().from(messages).where(eq(messages.id, id));
    return message || undefined;
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [created] = await db.insert(messages).values(message).returning();
    return created;
  }

  async updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined> {
    const [updated] = await db
      .update(messages)
      .set(message)
      .where(eq(messages.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteMessage(id: string): Promise<boolean> {
    const result = await db.delete(messages).where(eq(messages.id, id)).returning();
    return result.length > 0;
  }

  // Trader message operations
  async getTraderMessagesByTraderId(traderId: string): Promise<TraderMessage[]> {
    return await db.select().from(traderMessages).where(eq(traderMessages.traderId, traderId));
  }

  async getTraderMessagesWithDetails(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
    const results = await db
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
    const results = await db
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
    const results = await db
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
    const [created] = await db.insert(traderMessages).values(traderMessage).returning();
    return created;
  }

  async markAsRead(id: string): Promise<TraderMessage | undefined> {
    const [updated] = await db
      .update(traderMessages)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(traderMessages.id, id))
      .returning();
    return updated || undefined;
  }

  async markAsAcknowledged(id: string): Promise<TraderMessage | undefined> {
    const [updated] = await db
      .update(traderMessages)
      .set({ isAcknowledged: true, acknowledgedAt: new Date(), isRead: true, readAt: new Date() })
      .where(eq(traderMessages.id, id))
      .returning();
    return updated || undefined;
  }

  async getUnreadCount(traderId: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(traderMessages)
      .where(and(
        eq(traderMessages.traderId, traderId),
        eq(traderMessages.isRead, false)
      ));
    return Number(result[0]?.count) || 0;
  }

  // Trader application operations
  async getAllTraderApplications(): Promise<TraderApplication[]> {
    return await db.select().from(traderApplications).orderBy(desc(traderApplications.createdAt));
  }

  async getTraderApplicationsByStatus(status: string): Promise<TraderApplication[]> {
    return await db.select().from(traderApplications)
      .where(eq(traderApplications.status, status))
      .orderBy(desc(traderApplications.createdAt));
  }

  async getTraderApplicationById(id: string): Promise<TraderApplication | undefined> {
    const [application] = await db.select().from(traderApplications).where(eq(traderApplications.id, id));
    return application || undefined;
  }

  async createTraderApplication(application: InsertTraderApplication): Promise<TraderApplication> {
    const [created] = await db.insert(traderApplications).values({ ...application, email: application.email.toLowerCase() }).returning();
    return created;
  }

  async updateTraderApplicationStatus(id: string, status: string, tags?: { primaryTag?: string; subTags?: string }): Promise<TraderApplication | undefined> {
    const updateData: Record<string, any> = { status, updatedAt: new Date() };
    if (tags?.primaryTag) updateData.primaryTag = tags.primaryTag;
    if (tags?.subTags) updateData.subTags = tags.subTags;
    const [updated] = await db
      .update(traderApplications)
      .set(updateData)
      .where(eq(traderApplications.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteTraderApplication(id: string): Promise<boolean> {
    const result = await db.delete(traderApplications).where(eq(traderApplications.id, id)).returning();
    return result.length > 0;
  }

  async createApplicationMessage(data: InsertApplicationMessage): Promise<ApplicationMessage> {
    const [created] = await db.insert(applicationMessages).values(data).returning();
    return created;
  }

  // Trader check-in operations
  async getCheckInsByMarketId(marketId: string): Promise<TraderCheckIn[]> {
    return await db.select().from(traderCheckIns).where(eq(traderCheckIns.marketId, marketId));
  }

  async getCheckInsByTraderId(traderId: string): Promise<TraderCheckIn[]> {
    return await db.select().from(traderCheckIns).where(eq(traderCheckIns.traderId, traderId));
  }

  async createCheckIn(checkIn: InsertTraderCheckIn): Promise<TraderCheckIn> {
    const [created] = await db.insert(traderCheckIns).values(checkIn).returning();
    return created;
  }

  async updateCheckIn(id: string, checkIn: Partial<InsertTraderCheckIn>): Promise<TraderCheckIn | undefined> {
    const [updated] = await db.update(traderCheckIns).set(checkIn).where(eq(traderCheckIns.id, id)).returning();
    return updated || undefined;
  }

  // Market incident operations
  async getIncidentsByMarketId(marketId: string): Promise<MarketIncident[]> {
    return await db.select().from(marketIncidents).where(eq(marketIncidents.marketId, marketId)).orderBy(desc(marketIncidents.reportedAt));
  }

  async createIncident(incident: InsertMarketIncident): Promise<MarketIncident> {
    const [created] = await db.insert(marketIncidents).values(incident).returning();
    return created;
  }

  async updateIncident(id: string, incident: Partial<InsertMarketIncident>): Promise<MarketIncident | undefined> {
    const [updated] = await db.update(marketIncidents).set(incident).where(eq(marketIncidents.id, id)).returning();
    return updated || undefined;
  }

  // Site diary entry operations
  async getDiaryEntriesByMarketId(marketId: string): Promise<SiteDiaryEntry[]> {
    return await db.select().from(siteDiaryEntries).where(eq(siteDiaryEntries.marketId, marketId)).orderBy(desc(siteDiaryEntries.createdAt));
  }

  async createDiaryEntry(entry: InsertSiteDiaryEntry): Promise<SiteDiaryEntry> {
    const [created] = await db.insert(siteDiaryEntries).values(entry).returning();
    return created;
  }

  // Market photo operations
  async getPhotosByMarketId(marketId: string): Promise<MarketPhoto[]> {
    return await db.select().from(marketPhotos).where(eq(marketPhotos.marketId, marketId)).orderBy(desc(marketPhotos.takenAt));
  }

  async createPhoto(photo: InsertMarketPhoto): Promise<MarketPhoto> {
    const [created] = await db.insert(marketPhotos).values(photo).returning();
    return created;
  }

  // Market checklist operations
  async getChecklistsByMarketId(marketId: string): Promise<MarketChecklist[]> {
    return await db.select().from(marketChecklists).where(eq(marketChecklists.marketId, marketId));
  }

  async getChecklistByMarketAndType(marketId: string, type: string): Promise<MarketChecklist | undefined> {
    const [checklist] = await db.select().from(marketChecklists)
      .where(and(eq(marketChecklists.marketId, marketId), eq(marketChecklists.type, type)));
    return checklist || undefined;
  }

  async createChecklist(checklist: InsertMarketChecklist): Promise<MarketChecklist> {
    const [created] = await db.insert(marketChecklists).values(checklist).returning();
    return created;
  }

  async updateChecklist(id: string, checklist: Partial<InsertMarketChecklist>): Promise<MarketChecklist | undefined> {
    const [updated] = await db.update(marketChecklists).set(checklist).where(eq(marketChecklists.id, id)).returning();
    return updated || undefined;
  }

  // Daily summary operations
  async getAllDailySummaries(): Promise<(DailySummary & { marketName: string; marketDate: string })[]> {
    const results = await db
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

  async getDailySummaryByMarketId(marketId: string): Promise<DailySummary | undefined> {
    const [summary] = await db.select().from(dailySummaries).where(eq(dailySummaries.marketId, marketId));
    return summary || undefined;
  }

  async createDailySummary(summary: InsertDailySummary): Promise<DailySummary> {
    const [created] = await db.insert(dailySummaries).values(summary).returning();
    return created;
  }

  async updateDailySummary(id: string, summary: Partial<InsertDailySummary>): Promise<DailySummary | undefined> {
    const [updated] = await db.update(dailySummaries).set(summary).where(eq(dailySummaries.id, id)).returning();
    return updated || undefined;
  }

  // Organiser notification operations
  async getAllOrganiserNotifications(): Promise<OrganiserNotification[]> {
    return await db.select().from(organiserNotifications).orderBy(desc(organiserNotifications.createdAt));
  }

  async getUnreadOrganiserNotifications(): Promise<OrganiserNotification[]> {
    return await db.select().from(organiserNotifications)
      .where(eq(organiserNotifications.isRead, false))
      .orderBy(desc(organiserNotifications.createdAt));
  }

  async getOrganiserNotificationCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(organiserNotifications)
      .where(eq(organiserNotifications.isRead, false));
    return Number(result[0]?.count || 0);
  }

  async getOrganiserUnreadMessageCount(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(organiserNotifications)
      .where(and(eq(organiserNotifications.isRead, false), eq(organiserNotifications.type, 'message')));
    return Number(result[0]?.count || 0);
  }

  async createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification> {
    const [created] = await db.insert(organiserNotifications).values(notification).returning();
    return created;
  }

  async markOrganiserNotificationAsRead(id: string): Promise<OrganiserNotification | undefined> {
    const [updated] = await db.update(organiserNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(organiserNotifications.id, id))
      .returning();
    return updated || undefined;
  }

  async markAllOrganiserNotificationsAsRead(): Promise<void> {
    await db.update(organiserNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(organiserNotifications.isRead, false));
  }

  // Trader notification operations
  async getTraderNotifications(traderId: string): Promise<TraderNotification[]> {
    return await db.select().from(traderNotifications)
      .where(eq(traderNotifications.traderId, traderId))
      .orderBy(desc(traderNotifications.createdAt));
  }

  async getUnreadTraderNotifications(traderId: string): Promise<TraderNotification[]> {
    return await db.select().from(traderNotifications)
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ))
      .orderBy(desc(traderNotifications.createdAt));
  }

  async getTraderNotificationCount(traderId: string): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(traderNotifications)
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ));
    return Number(result[0]?.count || 0);
  }

  async createTraderNotification(notification: InsertTraderNotification): Promise<TraderNotification> {
    const [created] = await db.insert(traderNotifications).values(notification).returning();
    return created;
  }

  async markTraderNotificationAsRead(id: string): Promise<TraderNotification | undefined> {
    const [updated] = await db.update(traderNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(traderNotifications.id, id))
      .returning();
    return updated || undefined;
  }

  async markAllTraderNotificationsAsRead(traderId: string): Promise<void> {
    await db.update(traderNotifications)
      .set({ isRead: true, readAt: new Date() })
      .where(and(
        eq(traderNotifications.traderId, traderId),
        eq(traderNotifications.isRead, false)
      ));
  }

  // Compliance document operations
  async getDocumentsByTraderId(traderId: string): Promise<ComplianceDocument[]> {
    return await db.select().from(complianceDocuments)
      .where(eq(complianceDocuments.traderId, traderId))
      .orderBy(complianceDocuments.documentType);
  }

  async getDocumentById(id: string): Promise<ComplianceDocument | undefined> {
    const [document] = await db.select().from(complianceDocuments).where(eq(complianceDocuments.id, id));
    return document || undefined;
  }

  async getDocumentByTraderAndType(traderId: string, documentType: string): Promise<ComplianceDocument | undefined> {
    const [document] = await db.select().from(complianceDocuments)
      .where(and(
        eq(complianceDocuments.traderId, traderId),
        eq(complianceDocuments.documentType, documentType)
      ));
    return document || undefined;
  }

  async createDocument(document: InsertComplianceDocument): Promise<ComplianceDocument> {
    const [created] = await db.insert(complianceDocuments).values(document).returning();
    return created;
  }

  async updateDocument(id: string, document: Partial<InsertComplianceDocument>): Promise<ComplianceDocument | undefined> {
    const [updated] = await db.update(complianceDocuments)
      .set(document)
      .where(eq(complianceDocuments.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(complianceDocuments).where(eq(complianceDocuments.id, id)).returning();
    return result.length > 0;
  }

  async getAllComplianceDocuments(): Promise<ComplianceDocument[]> {
    return await db.select().from(complianceDocuments);
  }

  async getAllPendingDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]> {
    const results = await db.select()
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
    const results = await db.select()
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
    const now = new Date().toISOString().split('T')[0];
    
    const [pendingResult] = await db.select({ count: sql<number>`count(*)::int` })
      .from(complianceDocuments)
      .where(eq(complianceDocuments.status, 'pending'));
    
    const [expiredResult] = await db.select({ count: sql<number>`count(*)::int` })
      .from(complianceDocuments)
      .where(sql`${complianceDocuments.expiryDate} IS NOT NULL AND ${complianceDocuments.expiryDate} < ${now}`);
    
    const [approvedResult] = await db.select({ count: sql<number>`count(*)::int` })
      .from(complianceDocuments)
      .where(eq(complianceDocuments.status, 'approved'));
    
    return {
      pending: pendingResult?.count || 0,
      expired: expiredResult?.count || 0,
      approved: approvedResult?.count || 0
    };
  }

  async reviewDocument(id: string, status: string, reviewNotes?: string): Promise<ComplianceDocument | undefined> {
    const [updated] = await db.update(complianceDocuments)
      .set({ 
        status, 
        reviewNotes: reviewNotes || null,
        reviewedAt: new Date() 
      })
      .where(eq(complianceDocuments.id, id))
      .returning();
    return updated || undefined;
  }

  // Trader interest request operations
  async getAllInterestRequests(): Promise<TraderInterestRequest[]> {
    return await db.select().from(traderInterestRequests)
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async getInterestRequestsByTraderId(traderId: string): Promise<TraderInterestRequest[]> {
    return await db.select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.traderId, traderId))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async getInterestRequestsByMarketId(marketId: string): Promise<TraderInterestRequest[]> {
    return await db.select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.marketId, marketId))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async getInterestRequestById(id: string): Promise<TraderInterestRequest | undefined> {
    const [request] = await db.select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.id, id));
    return request || undefined;
  }

  async getPendingInterestRequests(): Promise<TraderInterestRequest[]> {
    return await db.select().from(traderInterestRequests)
      .where(eq(traderInterestRequests.status, 'pending'))
      .orderBy(desc(traderInterestRequests.createdAt));
  }

  async createInterestRequest(request: InsertTraderInterestRequest): Promise<TraderInterestRequest> {
    const [newRequest] = await db.insert(traderInterestRequests).values(request).returning();
    return newRequest;
  }

  async updateInterestRequest(id: string, data: Partial<InsertTraderInterestRequest>): Promise<TraderInterestRequest | undefined> {
    const [updated] = await db.update(traderInterestRequests)
      .set({ ...data, respondedAt: data.status && data.status !== 'pending' ? new Date() : undefined })
      .where(eq(traderInterestRequests.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInterestRequest(id: string): Promise<boolean> {
    const result = await db.delete(traderInterestRequests)
      .where(eq(traderInterestRequests.id, id));
    return true;
  }

  async getInterestRequestByTraderAndMarket(traderId: string, marketId: string): Promise<TraderInterestRequest | undefined> {
    const [request] = await db.select().from(traderInterestRequests)
      .where(and(
        eq(traderInterestRequests.traderId, traderId),
        eq(traderInterestRequests.marketId, marketId)
      ));
    return request || undefined;
  }

  // Trader Staff operations
  async getStaffByTraderId(traderId: string): Promise<TraderStaff[]> {
    return await db.select().from(traderStaff)
      .where(eq(traderStaff.traderId, traderId))
      .orderBy(traderStaff.name);
  }

  async getStaffById(id: string): Promise<TraderStaff | undefined> {
    const [staff] = await db.select().from(traderStaff).where(eq(traderStaff.id, id));
    return staff || undefined;
  }

  async createStaff(staff: InsertTraderStaff): Promise<TraderStaff> {
    const [newStaff] = await db.insert(traderStaff).values(staff).returning();
    return newStaff;
  }

  async updateStaff(id: string, data: Partial<InsertTraderStaff>): Promise<TraderStaff | undefined> {
    const [updated] = await db.update(traderStaff)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(traderStaff.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStaff(id: string): Promise<boolean> {
    // First delete related inductions
    await db.delete(staffInductions).where(eq(staffInductions.staffId, id));
    const result = await db.delete(traderStaff).where(eq(traderStaff.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Staff Induction operations
  async getInductionsByStaffId(staffId: string): Promise<StaffInduction[]> {
    return await db.select().from(staffInductions)
      .where(eq(staffInductions.staffId, staffId));
  }

  async getInductionsByTraderId(traderId: string): Promise<StaffInduction[]> {
    const staffMembers = await this.getStaffByTraderId(traderId);
    if (staffMembers.length === 0) return [];
    
    const staffIds = staffMembers.map(s => s.id);
    return await db.select().from(staffInductions)
      .where(inArray(staffInductions.staffId, staffIds));
  }

  async createInduction(induction: InsertStaffInduction): Promise<StaffInduction> {
    const [newInduction] = await db.insert(staffInductions).values(induction).returning();
    return newInduction;
  }

  async updateInduction(id: string, data: Partial<InsertStaffInduction>): Promise<StaffInduction | undefined> {
    const updateData: any = { ...data, updatedAt: new Date() };
    if (data.status === 'completed' && !data.completedAt) {
      updateData.completedAt = new Date();
    }
    const [updated] = await db.update(staffInductions)
      .set(updateData)
      .where(eq(staffInductions.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteInduction(id: string): Promise<boolean> {
    const result = await db.delete(staffInductions).where(eq(staffInductions.id, id));
    return (result.rowCount ?? 0) > 0;
  }
  
  // Market Broadcast operations
  async getBroadcastsByMarketId(marketId: string): Promise<MarketBroadcast[]> {
    return await db.select().from(marketBroadcasts)
      .where(eq(marketBroadcasts.marketId, marketId))
      .orderBy(desc(marketBroadcasts.sentAt));
  }

  async createBroadcast(broadcast: InsertMarketBroadcast): Promise<MarketBroadcast> {
    const [newBroadcast] = await db.insert(marketBroadcasts).values(broadcast).returning();
    return newBroadcast;
  }

  // Trader Notes operations
  async getTraderNotes(traderId: string): Promise<TraderNote[]> {
    return await db.select().from(traderNotes)
      .where(eq(traderNotes.traderId, traderId))
      .orderBy(desc(traderNotes.createdAt));
  }

  async createTraderNote(note: InsertTraderNote): Promise<TraderNote> {
    const [newNote] = await db.insert(traderNotes).values(note).returning();
    return newNote;
  }

  // Conversation operations
  async getConversationThreadsByTrader(traderId: string): Promise<(ConversationThread & { traderName: string })[]> {
    const results = await db.select({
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

  async getAllConversationThreads(): Promise<(ConversationThread & { traderName: string })[]> {
    const results = await db.select({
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
    return results;
  }

  async getConversationThread(id: string): Promise<ConversationThread | undefined> {
    const [thread] = await db.select().from(conversationThreads).where(eq(conversationThreads.id, id));
    return thread || undefined;
  }

  async createConversationThread(thread: InsertConversationThread): Promise<ConversationThread> {
    const [created] = await db.insert(conversationThreads).values(thread).returning();
    return created;
  }

  async getConversationMessages(threadId: string): Promise<ConversationMessage[]> {
    return await db.select().from(conversationMessages)
      .where(eq(conversationMessages.threadId, threadId))
      .orderBy(conversationMessages.createdAt);
  }

  async createConversationMessage(message: InsertConversationMessage): Promise<ConversationMessage> {
    const [created] = await db.insert(conversationMessages).values(message).returning();
    return created;
  }

  async updateThreadLastMessage(threadId: string): Promise<void> {
    await db.update(conversationThreads)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversationThreads.id, threadId));
  }

  async incrementThreadUnread(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
    if (side === 'trader') {
      await db.update(conversationThreads)
        .set({ traderUnreadCount: sql`${conversationThreads.traderUnreadCount} + 1` })
        .where(eq(conversationThreads.id, threadId));
    } else {
      await db.update(conversationThreads)
        .set({ organiserUnreadCount: sql`${conversationThreads.organiserUnreadCount} + 1` })
        .where(eq(conversationThreads.id, threadId));
    }
  }

  async markThreadRead(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
    if (side === 'trader') {
      await db.update(conversationThreads)
        .set({ traderUnreadCount: 0 })
        .where(eq(conversationThreads.id, threadId));
    } else {
      await db.update(conversationThreads)
        .set({ organiserUnreadCount: 0 })
        .where(eq(conversationThreads.id, threadId));
    }
  }

  async getTraderTotalUnreadThreads(traderId: string): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(conversationThreads)
      .where(and(
        eq(conversationThreads.traderId, traderId),
        sql`${conversationThreads.traderUnreadCount} > 0`
      ));
    return Number(result[0]?.count || 0);
  }

  async getOrganiserTotalUnreadThreads(): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)` })
      .from(conversationThreads)
      .where(sql`${conversationThreads.organiserUnreadCount} > 0`);
    return Number(result[0]?.count || 0);
  }

  // Staff member operations
  async getAllStaffMembers(): Promise<StaffMember[]> {
    return await db.select().from(staffMembers).orderBy(desc(staffMembers.createdAt));
  }

  async getStaffMemberById(id: string): Promise<StaffMember | undefined> {
    const [staff] = await db.select().from(staffMembers).where(eq(staffMembers.id, id));
    return staff || undefined;
  }

  async getStaffMemberByEmail(email: string): Promise<StaffMember | undefined> {
    const [staff] = await db.select().from(staffMembers).where(eq(staffMembers.email, email.toLowerCase()));
    return staff || undefined;
  }

  async getStaffMemberByInviteToken(token: string): Promise<StaffMember | undefined> {
    const [staff] = await db.select().from(staffMembers).where(eq(staffMembers.inviteToken, token));
    return staff || undefined;
  }

  async getStaffMemberByAuth0UserId(auth0UserId: string): Promise<StaffMember | undefined> {
    const [staff] = await db.select().from(staffMembers).where(eq(staffMembers.auth0UserId, auth0UserId));
    return staff || undefined;
  }

  async createStaffMember(staff: InsertStaffMember): Promise<StaffMember> {
    const [created] = await db.insert(staffMembers).values({ ...staff, email: staff.email.toLowerCase() }).returning();
    return created;
  }

  async updateStaffMember(id: string, staff: Partial<InsertStaffMember>): Promise<StaffMember | undefined> {
    const [updated] = await db
      .update(staffMembers)
      .set({ ...staff, updatedAt: new Date() })
      .where(eq(staffMembers.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteStaffMember(id: string): Promise<boolean> {
    const result = await db.delete(staffMembers).where(eq(staffMembers.id, id)).returning();
    return result.length > 0;
  }

  async isEmailInUse(email: string): Promise<{ inUse: boolean; usedBy?: string }> {
    const normalizedEmail = email.toLowerCase();
    const [existingStaff] = await db.select({ id: staffMembers.id }).from(staffMembers).where(eq(staffMembers.email, normalizedEmail));
    if (existingStaff) return { inUse: true, usedBy: "staff member" };
    const [existingTrader] = await db.select({ id: traders.id }).from(traders).where(eq(traders.email, normalizedEmail));
    if (existingTrader) return { inUse: true, usedBy: "trader" };
    const [existingApp] = await db.select({ id: traderApplications.id }).from(traderApplications).where(eq(traderApplications.email, normalizedEmail));
    if (existingApp) return { inUse: true, usedBy: "trader application" };
    return { inUse: false };
  }

  // Activity log operations
  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [created] = await db.insert(activityLogs).values(log).returning();
    return created;
  }

  async getActivityLogs(limit: number = 50, offset: number = 0): Promise<ActivityLog[]> {
    return await db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit).offset(offset);
  }

  async getActivityLogCount(): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(activityLogs);
    return Number(result.count);
  }

  // Market document operations
  async getMarketDocuments(marketId: string): Promise<MarketDocument[]> {
    return await db.select().from(marketDocuments).where(eq(marketDocuments.marketId, marketId)).orderBy(marketDocuments.uploadedAt);
  }

  async getMarketDocumentsByType(marketId: string, documentType: string): Promise<MarketDocument[]> {
    return await db.select().from(marketDocuments)
      .where(and(eq(marketDocuments.marketId, marketId), eq(marketDocuments.documentType, documentType)))
      .orderBy(marketDocuments.uploadedAt);
  }

  async createMarketDocument(doc: InsertMarketDocument): Promise<MarketDocument> {
    const [created] = await db.insert(marketDocuments).values(doc).returning();
    return created;
  }

  async deleteMarketDocument(id: string): Promise<boolean> {
    const result = await db.delete(marketDocuments).where(eq(marketDocuments.id, id)).returning();
    return result.length > 0;
  }

  // All check-ins
  async getAllCheckIns(): Promise<TraderCheckIn[]> {
    return await db.select().from(traderCheckIns);
  }

  // Scorecard feedback operations
  async getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]> {
    return await db.select().from(scorecardFeedback).where(eq(scorecardFeedback.traderId, traderId)).orderBy(desc(scorecardFeedback.createdAt));
  }

  async getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]> {
    return await db.select().from(scorecardFeedback).where(eq(scorecardFeedback.marketId, marketId)).orderBy(desc(scorecardFeedback.createdAt));
  }

  async createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback> {
    const [created] = await db.insert(scorecardFeedback).values(feedback).returning();
    return created;
  }

  async getAllScorecardFeedback(): Promise<ScorecardFeedback[]> {
    return await db.select().from(scorecardFeedback).orderBy(desc(scorecardFeedback.createdAt));
  }

  // Scorecard notes operations
  async getScorecardNotesByTraderId(traderId: string): Promise<ScorecardNote[]> {
    return await db.select().from(scorecardNotes).where(eq(scorecardNotes.traderId, traderId)).orderBy(desc(scorecardNotes.createdAt));
  }

  async createScorecardNote(note: InsertScorecardNote): Promise<ScorecardNote> {
    const [created] = await db.insert(scorecardNotes).values(note).returning();
    return created;
  }

  async deleteScorecardNote(id: string): Promise<boolean> {
    const result = await db.delete(scorecardNotes).where(eq(scorecardNotes.id, id)).returning();
    return result.length > 0;
  }

  async getTraderChecksByMarketId(marketId: string): Promise<TraderCheck[]> {
    return await db.select().from(traderChecks).where(eq(traderChecks.marketId, marketId)).orderBy(desc(traderChecks.submittedAt));
  }

  async getTraderCheck(marketId: string, traderId: string, checkDate: string): Promise<TraderCheck | undefined> {
    const [check] = await db.select().from(traderChecks)
      .where(and(
        eq(traderChecks.marketId, marketId),
        eq(traderChecks.traderId, traderId),
        eq(traderChecks.checkDate, checkDate)
      ));
    return check || undefined;
  }

  async upsertTraderCheck(data: InsertTraderCheck): Promise<TraderCheck> {
    const existing = await this.getTraderCheck(data.marketId, data.traderId, data.checkDate);
    if (existing) {
      const [updated] = await db.update(traderChecks)
        .set({
          checkItems: data.checkItems,
          status: data.status,
          submittedAt: data.submittedAt,
          submittedBy: data.submittedBy,
        })
        .where(eq(traderChecks.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(traderChecks).values(data).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();
