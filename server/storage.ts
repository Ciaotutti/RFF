import type {
  User, InsertUser,
  Trader, InsertTrader,
  Market, InsertMarket,
  TraderMarketInvitation, InsertTraderMarketInvitation,
  MarketCategory, InsertMarketCategory,
  TraderCategoryAccess, InsertTraderCategoryAccess,
  Stall, InsertStall,
  MessageTemplate, InsertMessageTemplate,
  Message, InsertMessage,
  TraderMessage, InsertTraderMessage,
  TraderApplication, InsertTraderApplication,
  TraderCheckIn, InsertTraderCheckIn,
  SiteDiaryEntry, InsertSiteDiaryEntry,
  MarketPhoto, InsertMarketPhoto,
  MarketChecklist, InsertMarketChecklist,
  DailySummary, InsertDailySummary,
  OrganiserNotification, InsertOrganiserNotification, OrganiserNotificationWithRead,
  TraderNotification, InsertTraderNotification,
  ComplianceDocument, InsertComplianceDocument,
  DocumentTypeDefinition, InsertDocumentTypeDefinition,
  TraderCustomDocumentCategory, InsertTraderCustomDocumentCategory,
  TraderInterestRequest, InsertTraderInterestRequest,
  TraderStaff, InsertTraderStaff,
  StaffInduction, InsertStaffInduction,
  MarketBroadcast, InsertMarketBroadcast,
  TraderNote, InsertTraderNote,
  MarketDocument, InsertMarketDocument,
  ScorecardFeedback, InsertScorecardFeedback,
  ScorecardNote, InsertScorecardNote,
  TraderCheck, InsertTraderCheck,
  TraderCheckIssue, InsertTraderCheckIssue,
  ShiftSignIn, InsertShiftSignIn,
  ApplicationMessage, InsertApplicationMessage,
  ConversationThread, InsertConversationThread,
  ConversationMessage, InsertConversationMessage,
  StaffMember, InsertStaffMember,
  ActivityLog, InsertActivityLog,
  PushSubscription, InsertPushSubscription,
  DevicePushToken, InsertDevicePushToken,
  CalendarEvent, InsertCalendarEvent,
  BombCheck, InsertBombCheck,
  Equipment, InsertEquipment,
  TraderIssuePhoto, InsertTraderIssuePhoto,
  GearRequest, InsertGearRequest,
  PasswordResetToken,
  HsChecklistTemplate,
  SiteChecksTemplate,
  TraderListItem, TraderApplicationListItem,
  MarketPlannerDay, InsertMarketPlannerDay,
  MarketPlannerSettings, PlannerCustomColumn,
  MarketPlannerNote, InsertMarketPlannerNote,
} from "@shared/schema";

import * as traderStorage from "./storage/trader";
import * as marketStorage from "./storage/market";
import * as messagingStorage from "./storage/messaging";
import * as notificationStorage from "./storage/notification";
import * as complianceStorage from "./storage/compliance";
import * as operationsStorage from "./storage/operations";
import * as scorecardStorage from "./storage/scorecard";
import * as systemStorage from "./storage/system";
import * as plannerStorage from "./storage/planner";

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
  bulkCreateTraders(traderList: InsertTrader[]): Promise<Trader[]>;
  updateTrader(id: string, trader: Partial<InsertTrader> & { inviteToken?: string | null; encryptedInviteToken?: string | null; inviteExpiresAt?: Date | null }): Promise<Trader | undefined>;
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
  getMarketsBySeriesId(seriesId: string): Promise<Market[]>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined>;
  bulkUpdateMarketsInSeries(seriesId: string, marketIds: string[], data: Partial<InsertMarket>): Promise<Market[]>;
  clearVenueFieldsOnMarkets(categoryId: string, marketIds: string[], fields: ("wifiName" | "wifiPassword" | "wasteFacilities" | "waterFacilities" | "loadingBays")[]): Promise<Market[]>;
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
  ensureExpectedCheckInsForTrader(traderId: string): Promise<void>;
  ensureExpectedCheckInsForTraders(traderIds: string[]): Promise<void>;
  
  // Organiser notification operations
  getAllOrganiserNotifications(staffMemberId: string, limit?: number, offset?: number): Promise<OrganiserNotificationWithRead[]>;
  getUnreadOrganiserNotifications(staffMemberId: string): Promise<OrganiserNotificationWithRead[]>;
  getOrganiserNotificationCount(staffMemberId: string): Promise<number>;
  getOrganiserUnreadMessageCount(staffMemberId: string): Promise<number>;
  createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification>;
  markOrganiserNotificationAsRead(staffMemberId: string, id: string): Promise<OrganiserNotificationWithRead | undefined>;
  markAllOrganiserNotificationsAsRead(staffMemberId: string): Promise<void>;
  backfillOrganiserNotificationRecipients(): Promise<{ created: number }>;
  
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
  createDocument(document: InsertComplianceDocument): Promise<ComplianceDocument>;
  updateDocument(id: string, document: Partial<InsertComplianceDocument>): Promise<ComplianceDocument | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  getAllPendingDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]>;
  getAllExpiredDocuments(): Promise<(ComplianceDocument & { trader: Trader })[]>;
  getDocumentStats(): Promise<{ pending: number; expired: number; approved: number }>;
  reviewDocument(id: string, status: string, reviewNotes?: string, reviewer?: { id: string; name: string }): Promise<ComplianceDocument | undefined>;
  getAllComplianceDocuments(limit?: number, offset?: number): Promise<ComplianceDocument[]>;
  getExpiringDocuments(withinDays: number): Promise<ComplianceDocument[]>;
  getComplianceMap(): Promise<Record<string, { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number }>>;

  // Document type definition operations
  getAllDocumentTypeDefinitions(): Promise<DocumentTypeDefinition[]>;
  getActiveDocumentTypeDefinitions(): Promise<DocumentTypeDefinition[]>;
  getDocumentTypeDefinitionById(id: string): Promise<DocumentTypeDefinition | undefined>;
  getDocumentTypeDefinitionByKey(key: string): Promise<DocumentTypeDefinition | undefined>;
  createDocumentTypeDefinition(data: InsertDocumentTypeDefinition): Promise<DocumentTypeDefinition>;
  updateDocumentTypeDefinition(id: string, data: Partial<InsertDocumentTypeDefinition>): Promise<DocumentTypeDefinition | undefined>;

  // Per-trader custom document category operations
  getTraderCustomDocumentCategories(traderId: string): Promise<TraderCustomDocumentCategory[]>;
  getTraderCustomDocumentCategoryById(id: string): Promise<TraderCustomDocumentCategory | undefined>;
  getTraderCustomDocumentCategoryByKey(traderId: string, key: string): Promise<TraderCustomDocumentCategory | undefined>;
  createTraderCustomDocumentCategory(data: InsertTraderCustomDocumentCategory): Promise<TraderCustomDocumentCategory>;
  deleteTraderCustomDocumentCategory(id: string): Promise<boolean>;
  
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
  batchCreateCancellationNotifications(traderIds: string[], subject: string, messageContent: string, marketName: string): Promise<{ traderId: string; threadId: string }[]>;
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
  updateStaffMember(id: string, staff: Partial<InsertStaffMember> & { inviteToken?: string | null; encryptedInviteToken?: string | null; inviteExpiresAt?: Date | null }): Promise<StaffMember | undefined>;
  deleteStaffMember(id: string): Promise<boolean>;

  // Cross-table email uniqueness check
  isEmailInUse(email: string): Promise<{ inUse: boolean; usedBy?: string }>;
  checkEmailsInUse(emails: string[]): Promise<Set<string>>;
  getTradersByEmails(emails: string[]): Promise<Trader[]>;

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
  getCheckInAggregatesByTraderIds(traderIds: string[]): Promise<Record<string, { total: number; onTime: number; late: number; noShow: number }>>;

  // Scorecard feedback operations
  getScorecardFeedbackByTraderId(traderId: string): Promise<ScorecardFeedback[]>;
  getScorecardFeedbackByMarketId(marketId: string): Promise<ScorecardFeedback[]>;
  createScorecardFeedback(feedback: InsertScorecardFeedback): Promise<ScorecardFeedback>;
  getAllScorecardFeedback(limit?: number, offset?: number): Promise<ScorecardFeedback[]>;
  getScorecardSummaries(): Promise<import("./storage/scorecard").ScorecardSummaryRow[]>;
  getFeedbackAggregatesByTraderIds(traderIds: string[]): Promise<Record<string, {
    count: number; avgAttitude: number; avgPresentation: number; avgRules: number; avgOverallQuality: number; avgProduce: number;
    attitudeCount: number; presentationCount: number; rulesCount: number; overallQualityCount: number; produceCount: number;
  }>>;
  getScorecardSummaryData(): Promise<{ trader: import("@shared/schema").Trader; data: import("./storage/scorecard").ScorecardSummaryRow }[]>;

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

  getShiftSignInsByMarketId(marketId: string, date?: string): Promise<ShiftSignIn[]>;
  createShiftSignIn(data: InsertShiftSignIn): Promise<ShiftSignIn>;
  updateShiftSignOut(id: string, signOutTime: string): Promise<ShiftSignIn | undefined>;
  updateShiftSignInName(id: string, marketId: string, personName: string): Promise<ShiftSignIn | undefined>;

  // Site diary entry operations
  getDiaryEntryById(id: string, marketId: string): Promise<SiteDiaryEntry | undefined>;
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

  // Native device push token operations (Capacitor APNs / FCM)
  saveDevicePushToken(data: InsertDevicePushToken): Promise<DevicePushToken>;
  getDeviceTokensByTraderId(traderId: string): Promise<DevicePushToken[]>;
  getAllStaffDeviceTokens(): Promise<DevicePushToken[]>;
  deleteDeviceToken(token: string): Promise<boolean>;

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
    categoryId?: string,
    packdownTemplate?: { category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[] | null
  ): Promise<SiteChecksTemplate>;

  // Bomb check operations
  getBombChecksByMarketId(marketId: string, checkDate?: string): Promise<BombCheck[]>;
  createBombCheck(data: InsertBombCheck): Promise<BombCheck>;

  // Equipment operations
  getEquipmentByMarketId(marketId: string): Promise<Equipment[]>;
  createEquipment(data: InsertEquipment): Promise<Equipment>;
  updateEquipment(id: string, data: Partial<InsertEquipment>): Promise<Equipment | undefined>;
  deleteEquipment(id: string): Promise<Equipment | null>;
  bulkCreateEquipment(items: InsertEquipment[]): Promise<Equipment[]>;

  getGearRequestsByMarketId(marketId: string): Promise<(GearRequest & { requesterName?: string })[]>;
  createGearRequest(data: InsertGearRequest): Promise<GearRequest>;
  updateGearRequest(id: string, marketId: string, data: Partial<InsertGearRequest>): Promise<GearRequest | undefined>;
  deleteGearRequest(id: string, marketId: string): Promise<boolean>;

  // Market planner operations
  getPlannerDays(categoryId: string, year: number): Promise<MarketPlannerDay[]>;
  upsertPlannerDay(data: InsertMarketPlannerDay): Promise<MarketPlannerDay>;
  bulkInsertPlannerDays(days: InsertMarketPlannerDay[]): Promise<MarketPlannerDay[]>;
  getPlannerSettings(categoryId: string): Promise<MarketPlannerSettings | undefined>;
  upsertPlannerSettings(categoryId: string, guestColumnCount: number, customColumns?: PlannerCustomColumn[]): Promise<MarketPlannerSettings>;
  getPlannerNotes(categoryId: string, year: number): Promise<MarketPlannerNote[]>;
  createPlannerNote(data: InsertMarketPlannerNote): Promise<MarketPlannerNote>;
  updatePlannerNote(id: string, subject: string, body: string, updatedBy?: string): Promise<MarketPlannerNote | undefined>;
  getPlannerNoteById(id: string): Promise<MarketPlannerNote | undefined>;
  deletePlannerNote(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  getUser = systemStorage.getUser;
  getUserByUsername = systemStorage.getUserByUsername;
  createUser = systemStorage.createUser;

  // Trader operations
  getAllTraders = traderStorage.getAllTraders;
  getAllTradersForList = traderStorage.getAllTradersForList;
  getTraderById = traderStorage.getTraderById;
  getTradersByIds = traderStorage.getTradersByIds;
  getTraderByEmail = traderStorage.getTraderByEmail;
  getTraderByAuth0UserId = traderStorage.getTraderByAuth0UserId;
  getTraderByInviteToken = traderStorage.getTraderByInviteToken;
  createTrader = traderStorage.createTrader;
  bulkCreateTraders = traderStorage.bulkCreateTraders;
  updateTrader = traderStorage.updateTrader;
  deleteTrader = traderStorage.deleteTrader;
  searchTraders = traderStorage.searchTraders;

  // Market category operations
  getAllMarketCategories = marketStorage.getAllMarketCategories;
  getMarketCategoryById = marketStorage.getMarketCategoryById;
  createMarketCategory = marketStorage.createMarketCategory;
  updateMarketCategory = marketStorage.updateMarketCategory;
  deleteMarketCategory = marketStorage.deleteMarketCategory;

  // Market operations
  getAllMarkets = marketStorage.getAllMarkets;
  getMarketById = marketStorage.getMarketById;
  getMarketsByOrganiserId = marketStorage.getMarketsByOrganiserId;
  getMarketsByCategoryId = marketStorage.getMarketsByCategoryId;
  getMarketsBySeriesId = marketStorage.getMarketsBySeriesId;
  bulkUpdateMarketsInSeries = marketStorage.bulkUpdateMarketsInSeries;
  clearVenueFieldsOnMarkets = marketStorage.clearVenueFieldsOnMarkets;
  createMarket = marketStorage.createMarket;
  updateMarket = marketStorage.updateMarket;
  deleteMarket = marketStorage.deleteMarket;

  // Trader category access operations
  getCategoryAccessByTraderId = traderStorage.getCategoryAccessByTraderId;
  getCategoryAccessByCategoryId = traderStorage.getCategoryAccessByCategoryId;
  getAllCategoryAccess = traderStorage.getAllCategoryAccess;
  createCategoryAccess = traderStorage.createCategoryAccess;
  updateCategoryAccessTags = traderStorage.updateCategoryAccessTags;
  deleteCategoryAccess = traderStorage.deleteCategoryAccess;
  getCategoriesForTrader = traderStorage.getCategoriesForTrader;
  getMarketsForTrader = traderStorage.getMarketsForTrader;
  getAcceptedMarketsForTrader = traderStorage.getAcceptedMarketsForTrader;
  getRelevantMarketsForTrader = traderStorage.getRelevantMarketsForTrader;
  getAvailableMarketsForTrader = traderStorage.getAvailableMarketsForTrader;

  // Invitation operations
  getInvitationsByTraderId = marketStorage.getInvitationsByTraderId;
  getInvitationById = marketStorage.getInvitationById;
  getInvitationsByMarketId = marketStorage.getInvitationsByMarketId;
  getAllInvitations = marketStorage.getAllInvitations;
  createInvitation = marketStorage.createInvitation;
  updateInvitation = marketStorage.updateInvitation;
  deleteInvitation = marketStorage.deleteInvitation;
  deleteInvitationByTraderAndMarket = marketStorage.deleteInvitationByTraderAndMarket;

  // Stall operations
  getStallsByCategoryId = marketStorage.getStallsByCategoryId;
  getStallById = marketStorage.getStallById;
  createStall = marketStorage.createStall;
  updateStall = marketStorage.updateStall;
  deleteStall = marketStorage.deleteStall;

  // Message template operations
  getAllMessageTemplates = messagingStorage.getAllMessageTemplates;
  getMessageTemplateById = messagingStorage.getMessageTemplateById;
  createMessageTemplate = messagingStorage.createMessageTemplate;
  updateMessageTemplate = messagingStorage.updateMessageTemplate;
  deleteMessageTemplate = messagingStorage.deleteMessageTemplate;

  // Message operations
  getAllMessages = messagingStorage.getAllMessages;
  getMessageById = messagingStorage.getMessageById;
  createMessage = messagingStorage.createMessage;
  updateMessage = messagingStorage.updateMessage;
  deleteMessage = messagingStorage.deleteMessage;

  // Trader message operations
  getTraderMessagesByTraderId = messagingStorage.getTraderMessagesByTraderId;
  getTraderMessageById = messagingStorage.getTraderMessageById;
  getTraderMessagesWithDetails = messagingStorage.getTraderMessagesWithDetails;
  getUnreadTraderMessages = messagingStorage.getUnreadTraderMessages;
  getUnacknowledgedAlerts = messagingStorage.getUnacknowledgedAlerts;
  createTraderMessage = messagingStorage.createTraderMessage;
  markAsRead = messagingStorage.markAsRead;
  markAsAcknowledged = messagingStorage.markAsAcknowledged;
  getUnreadCount = messagingStorage.getUnreadCount;
  markAllTraderMessagesAsRead = messagingStorage.markAllTraderMessagesAsRead;

  // Trader application operations
  getAllTraderApplications = systemStorage.getAllTraderApplications;
  getAllTraderApplicationsForList = systemStorage.getAllTraderApplicationsForList;
  getTraderApplicationsByStatus = systemStorage.getTraderApplicationsByStatus;
  getTraderApplicationById = systemStorage.getTraderApplicationById;
  createTraderApplication = systemStorage.createTraderApplication;
  updateTraderApplicationStatus = systemStorage.updateTraderApplicationStatus;
  updateTraderApplication = systemStorage.updateTraderApplication;
  deleteTraderApplication = systemStorage.deleteTraderApplication;
  createApplicationMessage = systemStorage.createApplicationMessage;

  // Check-in operations
  getCheckInsByMarketId = operationsStorage.getCheckInsByMarketId;
  getCheckInsByTraderId = operationsStorage.getCheckInsByTraderId;
  getCheckInById = operationsStorage.getCheckInById;
  createCheckIn = operationsStorage.createCheckIn;
  updateCheckIn = operationsStorage.updateCheckIn;
  ensureExpectedCheckInsForTrader = operationsStorage.ensureExpectedCheckInsForTrader;
  ensureExpectedCheckInsForTraders = operationsStorage.ensureExpectedCheckInsForTraders;
  getAllCheckIns = operationsStorage.getAllCheckIns;
  getCheckInAggregatesByTraderIds = operationsStorage.getCheckInAggregatesByTraderIds;

  // Organiser notification operations
  getAllOrganiserNotifications = notificationStorage.getAllOrganiserNotifications;
  getUnreadOrganiserNotifications = notificationStorage.getUnreadOrganiserNotifications;
  getOrganiserNotificationCount = notificationStorage.getOrganiserNotificationCount;
  getOrganiserUnreadMessageCount = notificationStorage.getOrganiserUnreadMessageCount;
  createOrganiserNotification = notificationStorage.createOrganiserNotification;
  markOrganiserNotificationAsRead = notificationStorage.markOrganiserNotificationAsRead;
  markAllOrganiserNotificationsAsRead = notificationStorage.markAllOrganiserNotificationsAsRead;
  backfillOrganiserNotificationRecipients = notificationStorage.backfillOrganiserNotificationRecipients;

  // Trader notification operations
  getTraderNotifications = notificationStorage.getTraderNotifications;
  getUnreadTraderNotifications = notificationStorage.getUnreadTraderNotifications;
  getTraderNotificationCount = notificationStorage.getTraderNotificationCount;
  createTraderNotification = notificationStorage.createTraderNotification;
  getTraderNotificationById = notificationStorage.getTraderNotificationById;
  markTraderNotificationAsRead = notificationStorage.markTraderNotificationAsRead;
  markAllTraderNotificationsAsRead = notificationStorage.markAllTraderNotificationsAsRead;

  // Compliance document operations
  getDocumentsByTraderId = complianceStorage.getDocumentsByTraderId;
  getDocumentById = complianceStorage.getDocumentById;
  createDocument = complianceStorage.createDocument;
  updateDocument = complianceStorage.updateDocument;
  deleteDocument = complianceStorage.deleteDocument;
  getAllComplianceDocuments = complianceStorage.getAllComplianceDocuments;
  getExpiringDocuments = complianceStorage.getExpiringDocuments;
  getComplianceMap = complianceStorage.getComplianceMap;
  getAllPendingDocuments = complianceStorage.getAllPendingDocuments;
  getAllExpiredDocuments = complianceStorage.getAllExpiredDocuments;
  getDocumentStats = complianceStorage.getDocumentStats;
  reviewDocument = complianceStorage.reviewDocument;

  // Document type definition operations
  getAllDocumentTypeDefinitions = complianceStorage.getAllDocumentTypeDefinitions;
  getActiveDocumentTypeDefinitions = complianceStorage.getActiveDocumentTypeDefinitions;
  getDocumentTypeDefinitionById = complianceStorage.getDocumentTypeDefinitionById;
  getDocumentTypeDefinitionByKey = complianceStorage.getDocumentTypeDefinitionByKey;
  createDocumentTypeDefinition = complianceStorage.createDocumentTypeDefinition;
  updateDocumentTypeDefinition = complianceStorage.updateDocumentTypeDefinition;
  getTraderCustomDocumentCategories = complianceStorage.getTraderCustomDocumentCategories;
  getTraderCustomDocumentCategoryById = complianceStorage.getTraderCustomDocumentCategoryById;
  getTraderCustomDocumentCategoryByKey = complianceStorage.getTraderCustomDocumentCategoryByKey;
  createTraderCustomDocumentCategory = complianceStorage.createTraderCustomDocumentCategory;
  deleteTraderCustomDocumentCategory = complianceStorage.deleteTraderCustomDocumentCategory;

  // Interest request operations
  getAllInterestRequests = systemStorage.getAllInterestRequests;
  getInterestRequestsByTraderId = systemStorage.getInterestRequestsByTraderId;
  getInterestRequestsByMarketId = systemStorage.getInterestRequestsByMarketId;
  getInterestRequestById = systemStorage.getInterestRequestById;
  getPendingInterestRequests = systemStorage.getPendingInterestRequests;
  createInterestRequest = systemStorage.createInterestRequest;
  updateInterestRequest = systemStorage.updateInterestRequest;
  deleteInterestRequest = systemStorage.deleteInterestRequest;
  getInterestRequestByTraderAndMarket = systemStorage.getInterestRequestByTraderAndMarket;

  // Trader Staff operations
  getStaffByTraderId = traderStorage.getStaffByTraderId;
  getStaffById = traderStorage.getStaffById;
  createStaff = traderStorage.createStaff;
  updateStaff = traderStorage.updateStaff;
  deleteStaff = traderStorage.deleteStaff;

  // Staff Induction operations
  getInductionsByStaffId = traderStorage.getInductionsByStaffId;
  getInductionsByStaffIds = traderStorage.getInductionsByStaffIds;
  getInductionsByTraderId = traderStorage.getInductionsByTraderId;
  createInduction = traderStorage.createInduction;
  getInductionById = traderStorage.getInductionById;
  updateInduction = traderStorage.updateInduction;
  deleteInduction = traderStorage.deleteInduction;

  // Market Broadcast operations
  getBroadcastsByMarketId = messagingStorage.getBroadcastsByMarketId;
  createBroadcast = messagingStorage.createBroadcast;

  // Trader Notes operations
  getTraderNotes = traderStorage.getTraderNotes;
  createTraderNote = traderStorage.createTraderNote;

  // Trader Issue Photos operations
  getIssuePhotosByTraderId = traderStorage.getIssuePhotosByTraderId;
  getIssuePhotosByNoteId = traderStorage.getIssuePhotosByNoteId;
  getIssuePhotosByScorecardNoteId = traderStorage.getIssuePhotosByScorecardNoteId;
  getIssuePhotoById = traderStorage.getIssuePhotoById;
  createIssuePhoto = traderStorage.createIssuePhoto;
  deleteIssuePhoto = traderStorage.deleteIssuePhoto;

  // Incident diary entries
  getIncidentDiaryEntriesByMarketIds = operationsStorage.getIncidentDiaryEntriesByMarketIds;

  // Conversation operations
  getConversationThreadsByTrader = messagingStorage.getConversationThreadsByTrader;
  getAllConversationThreads = messagingStorage.getAllConversationThreads;
  getConversationThread = messagingStorage.getConversationThread;
  createConversationThread = messagingStorage.createConversationThread;
  getConversationMessages = messagingStorage.getConversationMessages;
  createConversationMessage = messagingStorage.createConversationMessage;
  updateThreadLastMessage = messagingStorage.updateThreadLastMessage;
  incrementThreadUnread = messagingStorage.incrementThreadUnread;
  batchCreateCancellationNotifications = messagingStorage.batchCreateCancellationNotifications;
  markThreadRead = messagingStorage.markThreadRead;
  getTraderTotalUnreadThreads = messagingStorage.getTraderTotalUnreadThreads;
  getOrganiserTotalUnreadThreads = messagingStorage.getOrganiserTotalUnreadThreads;

  // Staff member operations
  getAllStaffMembers = systemStorage.getAllStaffMembers;
  getStaffMemberById = systemStorage.getStaffMemberById;
  getStaffMemberByEmail = systemStorage.getStaffMemberByEmail;
  getStaffMemberByInviteToken = systemStorage.getStaffMemberByInviteToken;
  getStaffMemberByAuth0UserId = systemStorage.getStaffMemberByAuth0UserId;
  createStaffMember = systemStorage.createStaffMember;
  updateStaffMember = systemStorage.updateStaffMember;
  deleteStaffMember = systemStorage.deleteStaffMember;

  // Cross-table email uniqueness check
  isEmailInUse = systemStorage.isEmailInUse;
  checkEmailsInUse = systemStorage.checkEmailsInUse;
  getTradersByEmails = traderStorage.getTradersByEmails;

  // Market document operations
  getMarketDocuments = marketStorage.getMarketDocuments;
  getMarketDocumentsByType = marketStorage.getMarketDocumentsByType;
  createMarketDocument = marketStorage.createMarketDocument;
  deleteMarketDocument = marketStorage.deleteMarketDocument;

  // Activity log operations
  createActivityLog = systemStorage.createActivityLog;
  getActivityLogs = systemStorage.getActivityLogs;
  getActivityLogCount = systemStorage.getActivityLogCount;
  getActivityLogsByTraderId = systemStorage.getActivityLogsByTraderId;
  getActivityLogCountByTraderId = systemStorage.getActivityLogCountByTraderId;

  // Scorecard feedback operations
  getScorecardFeedbackByTraderId = scorecardStorage.getScorecardFeedbackByTraderId;
  getScorecardFeedbackByMarketId = scorecardStorage.getScorecardFeedbackByMarketId;
  createScorecardFeedback = scorecardStorage.createScorecardFeedback;
  getAllScorecardFeedback = scorecardStorage.getAllScorecardFeedback;
  getScorecardSummaries = scorecardStorage.getScorecardSummaries;
  getFeedbackAggregatesByTraderIds = scorecardStorage.getFeedbackAggregatesByTraderIds;
  getScorecardSummaryData = scorecardStorage.getScorecardSummaryData;

  // Scorecard notes operations
  getScorecardNotesByTraderId = scorecardStorage.getScorecardNotesByTraderId;
  createScorecardNote = scorecardStorage.createScorecardNote;
  deleteScorecardNote = scorecardStorage.deleteScorecardNote;

  // Trader checks operations
  getTraderChecksByMarketId = scorecardStorage.getTraderChecksByMarketId;
  getTraderCheck = scorecardStorage.getTraderCheck;
  upsertTraderCheck = scorecardStorage.upsertTraderCheck;
  hasSubmittedFullCheck = scorecardStorage.hasSubmittedFullCheck;

  // Issues operations
  getIssuesByMarket = scorecardStorage.getIssuesByMarket;
  getIssuesByMarketAndTrader = scorecardStorage.getIssuesByMarketAndTrader;
  createIssue = scorecardStorage.createIssue;
  getTraderCheckIssueById = scorecardStorage.getTraderCheckIssueById;
  updateIssueStatus = scorecardStorage.updateIssueStatus;
  getOpenIssueCountsByMarket = scorecardStorage.getOpenIssueCountsByMarket;

  // Shift sign-in operations
  getShiftSignInsByMarketId = operationsStorage.getShiftSignInsByMarketId;
  createShiftSignIn = operationsStorage.createShiftSignIn;
  updateShiftSignOut = operationsStorage.updateShiftSignOut;
  updateShiftSignInName = operationsStorage.updateShiftSignInName;

  // Site diary entry operations
  getDiaryEntryById = operationsStorage.getDiaryEntryById;
  getDiaryEntriesByMarketId = operationsStorage.getDiaryEntriesByMarketId;
  createDiaryEntry = operationsStorage.createDiaryEntry;
  updateDiaryEntry = operationsStorage.updateDiaryEntry;
  deleteDiaryEntry = operationsStorage.deleteDiaryEntry;

  // Market photos
  getPhotosByMarketId = operationsStorage.getPhotosByMarketId;
  createPhoto = operationsStorage.createPhoto;

  // Market checklist operations
  getChecklistsByMarketId = operationsStorage.getChecklistsByMarketId;
  getChecklistByMarketAndType = operationsStorage.getChecklistByMarketAndType;
  getChecklistById = operationsStorage.getChecklistById;
  createChecklist = operationsStorage.createChecklist;
  updateChecklist = operationsStorage.updateChecklist;
  getAllChecklistsWithMarketInfo = operationsStorage.getAllChecklistsWithMarketInfo;

  // Daily summary operations
  getAllDailySummaries = operationsStorage.getAllDailySummaries;
  getDailySummaryByMarketId = operationsStorage.getDailySummaryByMarketId;
  createDailySummary = operationsStorage.createDailySummary;
  updateDailySummary = operationsStorage.updateDailySummary;

  // Push subscription operations
  savePushSubscription = notificationStorage.savePushSubscription;
  getPushSubscriptionsByTraderId = notificationStorage.getPushSubscriptionsByTraderId;
  getAllStaffPushSubscriptions = notificationStorage.getAllStaffPushSubscriptions;
  deletePushSubscription = notificationStorage.deletePushSubscription;
  deletePushSubscriptionForUser = notificationStorage.deletePushSubscriptionForUser;

  // Native device push token operations
  saveDevicePushToken = notificationStorage.saveDevicePushToken;
  getDeviceTokensByTraderId = notificationStorage.getDeviceTokensByTraderId;
  getAllStaffDeviceTokens = notificationStorage.getAllStaffDeviceTokens;
  deleteDeviceToken = notificationStorage.deleteDeviceToken;

  // Password reset token operations
  createPasswordResetToken = systemStorage.createPasswordResetToken;
  getPasswordResetToken = systemStorage.getPasswordResetToken;
  markPasswordResetTokenUsed = systemStorage.markPasswordResetTokenUsed;
  deleteExpiredPasswordResetTokens = systemStorage.deleteExpiredPasswordResetTokens;

  // Calendar event operations
  getAllCalendarEvents = systemStorage.getAllCalendarEvents;
  getCalendarEventById = systemStorage.getCalendarEventById;
  getCalendarEventsByVisibility = systemStorage.getCalendarEventsByVisibility;
  createCalendarEvent = systemStorage.createCalendarEvent;
  updateCalendarEvent = systemStorage.updateCalendarEvent;
  deleteCalendarEvent = systemStorage.deleteCalendarEvent;
  addExcludedDate = systemStorage.addExcludedDate;
  deleteCalendarEventAndFuture = systemStorage.deleteCalendarEventAndFuture;

  // H&S checklist template operations
  getHsChecklistTemplate = systemStorage.getHsChecklistTemplate;
  upsertHsChecklistTemplate = systemStorage.upsertHsChecklistTemplate;

  // Site checks template operations
  getSiteChecksTemplate = systemStorage.getSiteChecksTemplate;
  upsertSiteChecksTemplate = systemStorage.upsertSiteChecksTemplate;

  // Bomb check operations
  getBombChecksByMarketId = operationsStorage.getBombChecksByMarketId;
  createBombCheck = operationsStorage.createBombCheck;

  // Manager activity feed
  getManagerActivity = operationsStorage.getManagerActivity;

  // Equipment operations
  getEquipmentByMarketId = operationsStorage.getEquipmentByMarketId;
  createEquipment = operationsStorage.createEquipment;
  updateEquipment = operationsStorage.updateEquipment;
  deleteEquipment = operationsStorage.deleteEquipment;
  bulkCreateEquipment = operationsStorage.bulkCreateEquipment;

  // Gear request operations
  getGearRequestsByMarketId = operationsStorage.getGearRequestsByMarketId;
  createGearRequest = operationsStorage.createGearRequest;
  updateGearRequest = operationsStorage.updateGearRequest;
  deleteGearRequest = operationsStorage.deleteGearRequest;

  // Market planner operations
  getPlannerDays = plannerStorage.getPlannerDays;
  upsertPlannerDay = plannerStorage.upsertPlannerDay;
  bulkInsertPlannerDays = plannerStorage.bulkInsertPlannerDays;
  getPlannerSettings = plannerStorage.getPlannerSettings;
  upsertPlannerSettings = plannerStorage.upsertPlannerSettings;
  getPlannerNotes = plannerStorage.getPlannerNotes;
  createPlannerNote = plannerStorage.createPlannerNote;
  updatePlannerNote = plannerStorage.updatePlannerNote;
  getPlannerNoteById = plannerStorage.getPlannerNoteById;
  deletePlannerNote = plannerStorage.deletePlannerNote;
}

export const storage = new DatabaseStorage();
