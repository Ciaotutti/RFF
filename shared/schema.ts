import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, integer, jsonb, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// From blueprint:javascript_database
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Traders table
export const traders = pgTable("traders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessName: text("business_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  contactNames: text("contact_names").array().notNull().default(sql`ARRAY[]::text[]`),
  emails: text("emails").array().notNull().default(sql`ARRAY[]::text[]`),
  phones: text("phones").array().notNull().default(sql`ARRAY[]::text[]`),
  category: text("category").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'active' | 'incomplete' | 'suspended'
  markets: text("markets").array().notNull().default(sql`ARRAY[]::text[]`), // Array of market names
  
  // Business profile fields
  description: text("description"),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  instagram: text("instagram"),
  facebook: text("facebook"),
  foodSpecialization: text("food_specialization"),
  dietaryOptions: text("dietary_options").array().notNull().default(sql`ARRAY[]::text[]`),
  
  // Operational requirements
  stallSize: text("stall_size"), // 'small' | 'medium' | 'large' | 'extra-large'
  powerRequirements: text("power_requirements"), // '0-500w' | '500-1000w' | '1000-2000w' | '2000w+'
  waterRequired: boolean("water_required").default(false),
  gasUsage: boolean("gas_usage").default(false),
  vehicleDimensions: text("vehicle_dimensions"),
  
  experience: text("experience"),
  tradingDates: text("trading_dates"),
  qualityStandards: text("quality_standards").array().notNull().default(sql`ARRAY[]::text[]`),
  
  notes: text("notes"),
  
  primaryTag: text("primary_tag"), // 'produce' | 'food' | 'crafts'
  subTags: text("sub_tags"), // JSON string of selected sub-category tags
  
  auth0UserId: text("auth0_user_id"),
  inviteToken: text("invite_token"),
  inviteStatus: text("invite_status").notNull().default("not_invited"), // 'not_invited' | 'pending' | 'accepted'
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTraderSchema = createInsertSchema(traders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  status: true,
  markets: true,
  notes: true,
  contactNames: true,
  emails: true,
  phones: true,
  description: true,
  logoUrl: true,
  websiteUrl: true,
  instagram: true,
  facebook: true,
  foodSpecialization: true,
  dietaryOptions: true,
  stallSize: true,
  powerRequirements: true,
  waterRequired: true,
  gasUsage: true,
  vehicleDimensions: true,
  experience: true,
  tradingDates: true,
  qualityStandards: true,
  primaryTag: true,
  subTags: true,
  auth0UserId: true,
  inviteToken: true,
  inviteStatus: true,
});

export type InsertTrader = z.infer<typeof insertTraderSchema>;
export type Trader = typeof traders.$inferSelect;

// Official compliance document types
export const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

export type DocumentType = typeof DOCUMENT_TYPES[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

export const DOCUMENT_TYPE_DESCRIPTIONS: Record<DocumentType, string> = {
  insurance: 'Public Liability Insurance - minimum coverage of £5m required',
  food_hygiene_certificate: 'Level 2 or higher food hygiene certification',
  haccp: 'Hazard Analysis and Critical Control Points documentation',
  risk_assessment: 'Risk assessment for your stall setup and operations',
  fire_risk_assessment: 'Fire safety risk assessment for your trading setup',
  food_business_registration: 'Food Business Registration with local authority',
  food_hygiene_rating: 'Current food hygiene rating certificate',
  gas_safety_certificate: 'Required for any gas equipment (LPG)',
  pat_certificate: 'Portable Appliance Testing certificate for electrical equipment'
};

// Compliance documents table
export const complianceDocuments = pgTable("compliance_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  documentType: text("document_type").notNull(), // One of DOCUMENT_TYPES
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  expiryDate: text("expiry_date"), // Optional expiry date
  status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
  reviewNotes: text("review_notes"), // Feedback from organiser when approving/rejecting
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
  
  // AI-extracted fields
  aiExtractionStatus: text("ai_extraction_status").default("pending"), // 'pending' | 'processing' | 'completed' | 'failed'
  aiExtractionError: text("ai_extraction_error"),
  confirmedByTrader: boolean("confirmed_by_trader").default(false),
  confirmedAt: timestamp("confirmed_at"),
  
  // Insurance-specific fields
  coverageAmount: text("coverage_amount"), // e.g. "£5,000,000"
  insurerName: text("insurer_name"),
  policyNumber: text("policy_number"),
  insuredPartyName: text("insured_party_name"),
  
  // Certificate-specific fields (food hygiene, gas, PAT)
  certificateNumber: text("certificate_number"),
  issuingAuthority: text("issuing_authority"),
  hygieneRating: text("hygiene_rating"), // e.g. "5" for food hygiene
  engineerName: text("engineer_name"), // for gas safety
  
  // Common extracted fields
  issueDate: text("issue_date"),
  extractedBusinessName: text("extracted_business_name"),
  
  // Expiry alert tracking
  alert30DaySent: boolean("alert_30_day_sent").default(false),
  alert7DaySent: boolean("alert_7_day_sent").default(false),
  alertExpiredSent: boolean("alert_expired_sent").default(false),
});

export const insertComplianceDocumentSchema = createInsertSchema(complianceDocuments).omit({
  id: true,
  uploadedAt: true,
  reviewedAt: true,
}).partial({
  expiryDate: true,
  status: true,
  reviewNotes: true,
});

export type InsertComplianceDocument = z.infer<typeof insertComplianceDocumentSchema>;
export type ComplianceDocument = typeof complianceDocuments.$inferSelect;

// Employees table
export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  inductions: text("inductions").notNull().default("{}"), // JSON string of market inductions
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
});

export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Employee = typeof employees.$inferSelect;

// Market categories table (permanent venues/brands)
export const marketCategories = pgTable("market_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description"),
  location: text("location"),
  siteContacts: text("site_contacts"),
  locked: boolean("locked").notNull().default(false),
  marketManualUrl: text("market_manual_url"),
  marketManualFileName: text("market_manual_file_name"),
  codeOfConductUrl: text("code_of_conduct_url"),
  codeOfConductFileName: text("code_of_conduct_file_name"),
  emergencyContacts: jsonb("emergency_contacts").$type<{ name: string; role: string; phone: string }[]>(),
  keyLocations: jsonb("key_locations").$type<{ name: string; location: string }[]>(),
  quickReference: jsonb("quick_reference").$type<{ assemblyPoint: string; evacuationSignal: string; allClearSignal: string }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMarketCategorySchema = createInsertSchema(marketCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMarketCategory = z.infer<typeof insertMarketCategorySchema>;
export type MarketCategory = typeof marketCategories.$inferSelect;

// Stalls table (stall positions within a market category/venue)
export const stalls = pgTable("stalls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  size: text("size").notNull().default("medium"), // 'small' | 'medium' | 'large'
  status: text("status").notNull().default("available"), // 'available' | 'booked' | 'reserved' | 'blocked'
  amenities: text("amenities").array().notNull().default(sql`ARRAY[]::text[]`), // ['power', 'water']
  positionX: integer("position_x").notNull().default(0),
  positionY: integer("position_y").notNull().default(0),
  width: integer("width").notNull().default(1),
  height: integer("height").notNull().default(1),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "set null" }),
  traderName: text("trader_name"),
  category: text("category"), // food category like 'Hot Food', 'Bakery'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStallSchema = createInsertSchema(stalls).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStall = z.infer<typeof insertStallSchema>;
export type Stall = typeof stalls.$inferSelect;

// Markets table (individual event dates under a category)
export const markets = pgTable("markets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organiserId: varchar("organiser_id").notNull(),
  categoryId: varchar("category_id").references(() => marketCategories.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  location: text("location").notNull(),
  date: text("date").notNull(), // Start date (kept for backwards compatibility)
  endDate: text("end_date"), // End date for multi-day events (optional)
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  capacity: text("capacity").notNull().default("50"),
  status: text("status").notNull().default("upcoming"), // 'upcoming' | 'live' | 'completed' | 'cancelled'
  cancellationReason: text("cancellation_reason"),
  wasteFacilities: text("waste_facilities"),
  waterFacilities: text("water_facilities"),
  loadingBays: text("loading_bays"),
  keyContactDetails: text("key_contact_details"),
  wifiName: text("wifi_name"),
  wifiPassword: text("wifi_password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMarketSchema = createInsertSchema(markets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMarket = z.infer<typeof insertMarketSchema>;
export type Market = typeof markets.$inferSelect;

// Market documents table (file uploads for emergency exits, permits, general docs)
export const MARKET_DOCUMENT_TYPES = [
  'emergency_exit_route',
  'permit_build',
  'permit_derig',
  'general',
] as const;

export type MarketDocumentType = typeof MARKET_DOCUMENT_TYPES[number];

export const MARKET_DOCUMENT_TYPE_LABELS: Record<MarketDocumentType, string> = {
  emergency_exit_route: 'Emergency Exit Route',
  permit_build: 'Permit for Build',
  permit_derig: 'Permit for De-rig',
  general: 'General Document',
};

export const marketDocuments = pgTable("market_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  documentType: text("document_type").notNull(), // One of MARKET_DOCUMENT_TYPES
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const insertMarketDocumentSchema = createInsertSchema(marketDocuments).omit({
  id: true,
  uploadedAt: true,
});

export type InsertMarketDocument = z.infer<typeof insertMarketDocumentSchema>;
export type MarketDocument = typeof marketDocuments.$inferSelect;

// Trader category access (links traders to market categories they have permission to)
export const traderCategoryAccess = pgTable("trader_category_access", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  grantedAt: timestamp("granted_at").notNull().defaultNow(),
});

export const insertTraderCategoryAccessSchema = createInsertSchema(traderCategoryAccess).omit({
  id: true,
  grantedAt: true,
});

export type InsertTraderCategoryAccess = z.infer<typeof insertTraderCategoryAccessSchema>;
export type TraderCategoryAccess = typeof traderCategoryAccess.$inferSelect;

// Trader market invitations (for specific event requests/bookings)
export const traderMarketInvitations = pgTable("trader_market_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'declined'
  stallNumber: text("stall_number"),
  invitedAt: timestamp("invited_at").notNull().defaultNow(),
  respondedAt: timestamp("responded_at"),
  productsToSell: text("products_to_sell"), // What products they plan to bring
  arrivalTime: text("arrival_time"), // Planned arrival time
  staffCount: integer("staff_count"), // Number of staff attending
  specialRequests: text("special_requests"), // Any special requirements or notes
  detailsSubmittedAt: timestamp("details_submitted_at"), // When trader submitted market details
});

export const insertTraderMarketInvitationSchema = createInsertSchema(traderMarketInvitations).omit({
  id: true,
  invitedAt: true,
  respondedAt: true,
});

export const updateInvitationDetailsSchema = z.object({
  productsToSell: z.string().optional(),
  arrivalTime: z.string().optional(),
  staffCount: z.number().int().min(1).optional(),
  specialRequests: z.string().optional(),
});

export type InsertTraderMarketInvitation = z.infer<typeof insertTraderMarketInvitationSchema>;
export type UpdateInvitationDetails = z.infer<typeof updateInvitationDetailsSchema>;
export type TraderMarketInvitation = typeof traderMarketInvitations.$inferSelect;

// Market events table (legacy - keeping for backwards compatibility)
export const marketEvents = pgTable("market_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: text("market_id").notNull(),
  name: text("name").notNull(),
  location: text("location").notNull(),
  date: text("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  status: text("status").notNull().default("scheduled"), // 'scheduled' | 'live' | 'completed' | 'cancelled'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMarketEventSchema = createInsertSchema(marketEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertMarketEvent = z.infer<typeof insertMarketEventSchema>;
export type MarketEvent = typeof marketEvents.$inferSelect;

// Relations
export const tradersRelations = relations(traders, ({ many }) => ({
  employees: many(employees),
  categoryAccess: many(traderCategoryAccess),
  marketInvitations: many(traderMarketInvitations),
  messages: many(traderMessages),
  complianceDocuments: many(complianceDocuments),
}));

export const complianceDocumentsRelations = relations(complianceDocuments, ({ one }) => ({
  trader: one(traders, {
    fields: [complianceDocuments.traderId],
    references: [traders.id],
  }),
}));

export const employeesRelations = relations(employees, ({ one }) => ({
  trader: one(traders, {
    fields: [employees.traderId],
    references: [traders.id],
  }),
}));

export const marketCategoriesRelations = relations(marketCategories, ({ many }) => ({
  markets: many(markets),
  traderAccess: many(traderCategoryAccess),
  stalls: many(stalls),
}));

export const stallsRelations = relations(stalls, ({ one }) => ({
  category: one(marketCategories, {
    fields: [stalls.categoryId],
    references: [marketCategories.id],
  }),
  trader: one(traders, {
    fields: [stalls.traderId],
    references: [traders.id],
  }),
}));

export const marketsRelations = relations(markets, ({ one, many }) => ({
  category: one(marketCategories, {
    fields: [markets.categoryId],
    references: [marketCategories.id],
  }),
  invitations: many(traderMarketInvitations),
  documents: many(marketDocuments),
}));

export const marketDocumentsRelations = relations(marketDocuments, ({ one }) => ({
  market: one(markets, {
    fields: [marketDocuments.marketId],
    references: [markets.id],
  }),
}));

export const traderCategoryAccessRelations = relations(traderCategoryAccess, ({ one }) => ({
  trader: one(traders, {
    fields: [traderCategoryAccess.traderId],
    references: [traders.id],
  }),
  category: one(marketCategories, {
    fields: [traderCategoryAccess.categoryId],
    references: [marketCategories.id],
  }),
}));

export const traderMarketInvitationsRelations = relations(traderMarketInvitations, ({ one }) => ({
  trader: one(traders, {
    fields: [traderMarketInvitations.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderMarketInvitations.marketId],
    references: [markets.id],
  }),
}));

// Message templates table
export const messageTemplates = pgTable("message_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"), // 'general' | 'alerts' | 'reminders' | 'documents' | 'promotions'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMessageTemplateSchema = createInsertSchema(messageTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMessageTemplate = z.infer<typeof insertMessageTemplateSchema>;
export type MessageTemplate = typeof messageTemplates.$inferSelect;

// Messages table (sent messages from organiser)
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"), // 'general' | 'alert' | 'reminder' | 'document' | 'promotion'
  recipientCount: integer("recipient_count").notNull().default(0),
  status: text("status").notNull().default("sent"), // 'sent' | 'scheduled' | 'draft'
  scheduledFor: timestamp("scheduled_for"),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Trader messages table (links messages to individual traders with read status)
export const traderMessages = pgTable("trader_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  messageId: varchar("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
  isRead: boolean("is_read").notNull().default(false),
  isAcknowledged: boolean("is_acknowledged").notNull().default(false), // For alerts
  readAt: timestamp("read_at"),
  acknowledgedAt: timestamp("acknowledged_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTraderMessageSchema = createInsertSchema(traderMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderMessage = z.infer<typeof insertTraderMessageSchema>;
export type TraderMessage = typeof traderMessages.$inferSelect;

// Message relations
export const messagesRelations = relations(messages, ({ many }) => ({
  traderMessages: many(traderMessages),
}));

export const traderMessagesRelations = relations(traderMessages, ({ one }) => ({
  trader: one(traders, {
    fields: [traderMessages.traderId],
    references: [traders.id],
  }),
  message: one(messages, {
    fields: [traderMessages.messageId],
    references: [messages.id],
  }),
}));

// Trader Applications table (for registration form submissions)
export const traderApplications = pgTable("trader_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  status: text("status").notNull().default("pending"), // 'pending' | 'saved' | 'approved' | 'rejected'
  
  // Markets selection
  selectedMarkets: text("selected_markets").array().notNull().default(sql`ARRAY[]::text[]`),
  tradingDates: text("trading_dates").notNull().default("regular"), // 'regular' | 'one-off'
  
  // Company information
  companyName: text("company_name").notNull(),
  proposedOffer: text("proposed_offer").notNull(),
  website: text("website").notNull(),
  socialMedia: text("social_media").notNull(),
  uniqueDescription: text("unique_description").notNull(),
  experience: text("experience"),
  
  // Quality & welfare
  qualityStandards: text("quality_standards").array().notNull().default(sql`ARRAY[]::text[]`),
  
  // Logistics
  powerRequirements: text("power_requirements").notNull().default("0-500w"),
  gasUsage: text("gas_usage").notNull().default("no"),
  stallPreference: text("stall_preference").notNull().default("stall"),
  vehicleDimensions: text("vehicle_dimensions"),
  
  // Contact details
  contactName: text("contact_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().unique(),
  
  // Tags (assigned by organiser during approval/save to repository)
  primaryTag: text("primary_tag"), // 'produce' | 'food' | 'crafts'
  subTags: text("sub_tags"), // JSON string of selected sub-category tags
  
  // Metadata
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTraderApplicationSchema = createInsertSchema(traderApplications).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  selectedMarkets: true,
  tradingDates: true,
  experience: true,
  qualityStandards: true,
  powerRequirements: true,
  gasUsage: true,
  stallPreference: true,
  vehicleDimensions: true,
  primaryTag: true,
  subTags: true,
});

export type InsertTraderApplication = z.infer<typeof insertTraderApplicationSchema>;
export type TraderApplication = typeof traderApplications.$inferSelect;

export const applicationMessages = pgTable("application_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  applicationId: varchar("application_id").notNull().references(() => traderApplications.id, { onDelete: "cascade" }),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  messageType: text("message_type").notNull().default("general"),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertApplicationMessageSchema = createInsertSchema(applicationMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertApplicationMessage = z.infer<typeof insertApplicationMessageSchema>;
export type ApplicationMessage = typeof applicationMessages.$inferSelect;

// Trader check-ins for market events
export const traderCheckIns = pgTable("trader_check_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  stallNumber: text("stall_number"),
  checkedInAt: timestamp("checked_in_at"),
  status: text("status").notNull().default("expected"), // 'expected' | 'checked-in' | 'no-show' | 'late'
  notes: text("notes"),
});

export const insertTraderCheckInSchema = createInsertSchema(traderCheckIns).omit({
  id: true,
});

export type InsertTraderCheckIn = z.infer<typeof insertTraderCheckInSchema>;
export type TraderCheckIn = typeof traderCheckIns.$inferSelect;

// Market incidents
export const marketIncidents = pgTable("market_incidents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'safety' | 'dispute' | 'equipment' | 'medical' | 'theft' | 'other'
  severity: text("severity").notNull().default("low"), // 'low' | 'medium' | 'high' | 'critical'
  description: text("description").notNull(),
  location: text("location"),
  actionsTaken: text("actions_taken"),
  resolved: boolean("resolved").notNull().default(false),
  reportedAt: timestamp("reported_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const insertMarketIncidentSchema = createInsertSchema(marketIncidents).omit({
  id: true,
  reportedAt: true,
  resolvedAt: true,
});

export type InsertMarketIncident = z.infer<typeof insertMarketIncidentSchema>;
export type MarketIncident = typeof marketIncidents.$inferSelect;

// Site diary entries
export const siteDiaryEntries = pgTable("site_diary_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  category: text("category").notNull().default("general"), // 'general' | 'incident' | 'weather' | 'trader' | 'maintenance' | 'safety'
  priority: text("priority").notNull().default("low"), // 'low' | 'medium' | 'high'
  content: text("content").notNull(),
  author: text("author"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertSiteDiaryEntrySchema = createInsertSchema(siteDiaryEntries).omit({
  id: true,
  createdAt: true,
});

export type InsertSiteDiaryEntry = z.infer<typeof insertSiteDiaryEntrySchema>;
export type SiteDiaryEntry = typeof siteDiaryEntries.$inferSelect;

// Market photos
export const marketPhotos = pgTable("market_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  category: text("category").notNull().default("general"), // 'setup' | 'busy' | 'packdown' | 'incident' | 'general'
  caption: text("caption"),
  url: text("url").notNull(),
  takenAt: timestamp("taken_at").notNull().defaultNow(),
});

export const insertMarketPhotoSchema = createInsertSchema(marketPhotos).omit({
  id: true,
  takenAt: true,
});

export type InsertMarketPhoto = z.infer<typeof insertMarketPhotoSchema>;
export type MarketPhoto = typeof marketPhotos.$inferSelect;

// Market checklists (opening/closing)
export const marketChecklists = pgTable("market_checklists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'opening' | 'closing'
  items: text("items").notNull().default("[]"), // JSON array of checklist items with status
  completedAt: timestamp("completed_at"),
  completedBy: text("completed_by"),
});

export const insertMarketChecklistSchema = createInsertSchema(marketChecklists).omit({
  id: true,
});

export type InsertMarketChecklist = z.infer<typeof insertMarketChecklistSchema>;
export type MarketChecklist = typeof marketChecklists.$inferSelect;

// Daily summaries (completed reports linked to events)
export const dailySummaries = pgTable("daily_summaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  
  // Attendance summary
  totalTraders: integer("total_traders").notNull().default(0),
  tradersCheckedIn: integer("traders_checked_in").notNull().default(0),
  tradersNoShow: integer("traders_no_show").notNull().default(0),
  
  // Operations
  openingChecklistComplete: boolean("opening_checklist_complete").notNull().default(false),
  closingChecklistComplete: boolean("closing_checklist_complete").notNull().default(false),
  openingTime: text("opening_time"),
  closingTime: text("closing_time"),
  
  // Counts
  incidentCount: integer("incident_count").notNull().default(0),
  photoCount: integer("photo_count").notNull().default(0),
  diaryEntryCount: integer("diary_entry_count").notNull().default(0),
  
  // Weather
  weatherConditions: text("weather_conditions"),
  temperature: text("temperature"),
  
  // Notes
  highlights: text("highlights"), // JSON array of highlight strings
  issues: text("issues"), // JSON array of issue strings
  managerNotes: text("manager_notes"),
  
  // Metadata
  submittedBy: text("submitted_by"),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
});

export const insertDailySummarySchema = createInsertSchema(dailySummaries).omit({
  id: true,
  submittedAt: true,
});

export type InsertDailySummary = z.infer<typeof insertDailySummarySchema>;
export type DailySummary = typeof dailySummaries.$inferSelect;

// Organiser notifications table (notifications for organisers from traders/system)
export const organiserNotifications = pgTable("organiser_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().default("message"), // 'message' | 'application' | 'document' | 'system'
  title: text("title").notNull(),
  content: text("content").notNull(),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "cascade" }),
  traderName: text("trader_name"),
  relatedId: varchar("related_id"), // ID of related entity (application, document, etc.)
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOrganiserNotificationSchema = createInsertSchema(organiserNotifications).omit({
  id: true,
  createdAt: true,
});

export type InsertOrganiserNotification = z.infer<typeof insertOrganiserNotificationSchema>;
export type OrganiserNotification = typeof organiserNotifications.$inferSelect;

export const organiserNotificationsRelations = relations(organiserNotifications, ({ one }) => ({
  trader: one(traders, {
    fields: [organiserNotifications.traderId],
    references: [traders.id],
  }),
}));

// Trader Notifications table - notifications for traders
export const traderNotifications = pgTable("trader_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("message"), // 'message' | 'document_approved' | 'document_rejected' | 'market_accepted' | 'market_rejected' | 'system'
  title: text("title").notNull(),
  content: text("content").notNull(),
  relatedId: varchar("related_id"), // ID of related entity (document, market, etc.)
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTraderNotificationSchema = createInsertSchema(traderNotifications).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderNotification = z.infer<typeof insertTraderNotificationSchema>;
export type TraderNotification = typeof traderNotifications.$inferSelect;

export const traderNotificationsRelations = relations(traderNotifications, ({ one }) => ({
  trader: one(traders, {
    fields: [traderNotifications.traderId],
    references: [traders.id],
  }),
}));

// Trader Interest Requests table - tracks when traders register interest in markets
export const traderInterestRequests = pgTable("trader_interest_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'rejected'
  traderMessage: text("trader_message"), // Optional message from trader when registering interest
  organiserResponse: text("organiser_response"), // Response message from organiser
  assignedStallNumber: text("assigned_stall_number"), // Stall number assigned when accepted
  createdAt: timestamp("created_at").notNull().defaultNow(),
  respondedAt: timestamp("responded_at"),
});

export const insertTraderInterestRequestSchema = createInsertSchema(traderInterestRequests).omit({
  id: true,
  createdAt: true,
  respondedAt: true,
});

export type InsertTraderInterestRequest = z.infer<typeof insertTraderInterestRequestSchema>;
export type TraderInterestRequest = typeof traderInterestRequests.$inferSelect;

export const traderInterestRequestsRelations = relations(traderInterestRequests, ({ one }) => ({
  trader: one(traders, {
    fields: [traderInterestRequests.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderInterestRequests.marketId],
    references: [markets.id],
  }),
}));

// Trader Staff Members table
export const traderStaff = pgTable("trader_staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  role: text("role"), // e.g., 'Manager', 'Server', 'Cook'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTraderStaffSchema = createInsertSchema(traderStaff).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTraderStaff = z.infer<typeof insertTraderStaffSchema>;
export type TraderStaff = typeof traderStaff.$inferSelect;

// Staff Inductions per market category
export const staffInductions = pgTable("staff_inductions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => traderStaff.id),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id),
  status: text("status").notNull().default("not_started"), // 'not_started' | 'in_progress' | 'completed'
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStaffInductionSchema = createInsertSchema(staffInductions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  completedAt: true,
});

export type InsertStaffInduction = z.infer<typeof insertStaffInductionSchema>;
export type StaffInduction = typeof staffInductions.$inferSelect;

export const traderStaffRelations = relations(traderStaff, ({ one, many }) => ({
  trader: one(traders, {
    fields: [traderStaff.traderId],
    references: [traders.id],
  }),
  inductions: many(staffInductions),
}));

export const staffInductionsRelations = relations(staffInductions, ({ one }) => ({
  staff: one(traderStaff, {
    fields: [staffInductions.staffId],
    references: [traderStaff.id],
  }),
  category: one(marketCategories, {
    fields: [staffInductions.categoryId],
    references: [marketCategories.id],
  }),
}));

// Market Broadcast Messages - messages sent by market managers to traders
export const marketBroadcasts = pgTable("market_broadcasts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  recipientGroup: text("recipient_group").notNull().default("all"), // 'all' | 'checked-in' | 'food' | 'retail' | section IDs
  recipientCount: integer("recipient_count").notNull().default(0),
  channel: text("channel").notNull().default("all"), // 'all' | 'sms' | 'push' | 'whatsapp'
  urgency: text("urgency").notNull().default("normal"), // 'normal' | 'urgent' | 'emergency'
  status: text("status").notNull().default("sent"), // 'sent' | 'delivered' | 'failed'
  sentAt: timestamp("sent_at").notNull().defaultNow(),
});

export const insertMarketBroadcastSchema = createInsertSchema(marketBroadcasts).omit({
  id: true,
  sentAt: true,
});

export type InsertMarketBroadcast = z.infer<typeof insertMarketBroadcastSchema>;
export type MarketBroadcast = typeof marketBroadcasts.$inferSelect;

export const marketBroadcastsRelations = relations(marketBroadcasts, ({ one }) => ({
  market: one(markets, {
    fields: [marketBroadcasts.marketId],
    references: [markets.id],
  }),
}));

// Trader Notes table - internal notes about traders from organisers and market managers
export const traderNotes = pgTable("trader_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default("organiser"), // 'organiser' | 'market_manager'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTraderNoteSchema = createInsertSchema(traderNotes).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderNote = z.infer<typeof insertTraderNoteSchema>;
export type TraderNote = typeof traderNotes.$inferSelect;

export const traderNotesRelations = relations(traderNotes, ({ one }) => ({
  trader: one(traders, {
    fields: [traderNotes.traderId],
    references: [traders.id],
  }),
}));

// Conversation Threads - two-way messaging between traders and organisers
export const conversationThreads = pgTable("conversation_threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  lastMessageAt: timestamp("last_message_at").notNull().defaultNow(),
  traderUnreadCount: integer("trader_unread_count").notNull().default(0),
  organiserUnreadCount: integer("organiser_unread_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertConversationThreadSchema = createInsertSchema(conversationThreads).omit({
  id: true,
  lastMessageAt: true,
  traderUnreadCount: true,
  organiserUnreadCount: true,
  createdAt: true,
});

export type InsertConversationThread = z.infer<typeof insertConversationThreadSchema>;
export type ConversationThread = typeof conversationThreads.$inferSelect;

// Conversation Messages - individual messages within a thread
export const conversationMessages = pgTable("conversation_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").notNull().references(() => conversationThreads.id, { onDelete: "cascade" }),
  senderType: text("sender_type").notNull(), // 'trader' | 'organiser'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertConversationMessageSchema = createInsertSchema(conversationMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertConversationMessage = z.infer<typeof insertConversationMessageSchema>;
export type ConversationMessage = typeof conversationMessages.$inferSelect;

export const conversationThreadsRelations = relations(conversationThreads, ({ one, many }) => ({
  trader: one(traders, {
    fields: [conversationThreads.traderId],
    references: [traders.id],
  }),
  messages: many(conversationMessages),
}));

export const conversationMessagesRelations = relations(conversationMessages, ({ one }) => ({
  thread: one(conversationThreads, {
    fields: [conversationMessages.threadId],
    references: [conversationThreads.id],
  }),
}));

// Organisation Staff Members table (organisers and market managers)
export const staffMembers = pgTable("staff_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  address: text("address"),
  nextOfKinName: text("next_of_kin_name"),
  nextOfKinPhone: text("next_of_kin_phone"),
  nextOfKinRelation: text("next_of_kin_relation"),
  role: text("role").notNull().default("market_manager"), // 'market_manager' | 'organiser'
  canApproveDocuments: boolean("can_approve_documents").notNull().default(false),
  canManageWaitlist: boolean("can_manage_waitlist").notNull().default(false),
  canManageMarkets: boolean("can_manage_markets").notNull().default(false),
  inviteToken: text("invite_token").notNull().unique(),
  inviteStatus: text("invite_status").notNull().default("pending"), // 'pending' | 'accepted'
  profileCompleted: boolean("profile_completed").notNull().default(false),
  auth0UserId: text("auth0_user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertStaffMemberSchema = createInsertSchema(staffMembers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  phone: true,
  address: true,
  nextOfKinName: true,
  nextOfKinPhone: true,
  nextOfKinRelation: true,
  role: true,
  canApproveDocuments: true,
  canManageWaitlist: true,
  canManageMarkets: true,
  inviteStatus: true,
  profileCompleted: true,
  auth0UserId: true,
});

export type InsertStaffMember = z.infer<typeof insertStaffMemberSchema>;
export type StaffMember = typeof staffMembers.$inferSelect;

// Activity logs table
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  actionType: text("action_type").notNull(),
  description: text("description").notNull(),
  actorType: text("actor_type").notNull().default("organiser"),
  actorName: text("actor_name"),
  targetType: text("target_type"),
  targetId: text("target_id"),
  targetName: text("target_name"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

// Scorecard feedback table (ratings from market managers and organisers)
export const scorecardFeedback = pgTable("scorecard_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").references(() => markets.id, { onDelete: "set null" }),
  submittedBy: text("submitted_by").notNull(), // name of the person
  submitterRole: text("submitter_role").notNull().default("market_manager"), // 'market_manager' | 'organiser'
  attitudeRating: integer("attitude_rating"), // 1-5
  presentationRating: integer("presentation_rating"), // 1-5
  rulesRating: integer("rules_rating"), // 1-5
  comment: text("comment"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertScorecardFeedbackSchema = createInsertSchema(scorecardFeedback).omit({
  id: true,
  createdAt: true,
});

export type InsertScorecardFeedback = z.infer<typeof insertScorecardFeedbackSchema>;
export type ScorecardFeedback = typeof scorecardFeedback.$inferSelect;

// Scorecard notes table (organiser-only notes/flags on traders)
export const scorecardNotes = pgTable("scorecard_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  noteType: text("note_type").notNull().default("general"), // 'general' | 'positive' | 'warning' | 'complaint'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertScorecardNoteSchema = createInsertSchema(scorecardNotes).omit({
  id: true,
  createdAt: true,
});

export type InsertScorecardNote = z.infer<typeof insertScorecardNoteSchema>;
export type ScorecardNote = typeof scorecardNotes.$inferSelect;

export const scorecardFeedbackRelations = relations(scorecardFeedback, ({ one }) => ({
  trader: one(traders, {
    fields: [scorecardFeedback.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [scorecardFeedback.marketId],
    references: [markets.id],
  }),
}));

export const scorecardNotesRelations = relations(scorecardNotes, ({ one }) => ({
  trader: one(traders, {
    fields: [scorecardNotes.traderId],
    references: [traders.id],
  }),
}));

// Trader checks (market manager compliance checklist)
export const traderChecks = pgTable("trader_checks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  checkDate: date("check_date").notNull(),
  status: text("status").notNull().default("draft"), // 'draft' | 'submitted'
  checkItems: jsonb("check_items").notNull().default(sql`'[]'::jsonb`),
  submittedAt: timestamp("submitted_at"),
  submittedBy: text("submitted_by"),
});

export const insertTraderCheckSchema = createInsertSchema(traderChecks).omit({
  id: true,
});

export type InsertTraderCheck = z.infer<typeof insertTraderCheckSchema>;
export type TraderCheck = typeof traderChecks.$inferSelect;

export const traderChecksRelations = relations(traderChecks, ({ one }) => ({
  trader: one(traders, {
    fields: [traderChecks.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderChecks.marketId],
    references: [markets.id],
  }),
}));

// Re-export chat models for AI integration
export * from "./models/chat";
