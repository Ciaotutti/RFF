import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, integer } from "drizzle-orm/pg-core";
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
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  category: text("category").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'active' | 'incomplete' | 'suspended'
  markets: text("markets").array().notNull().default(sql`ARRAY[]::text[]`), // Array of market names
  
  // Documents
  induction: boolean("induction").notNull().default(false),
  healthSafety: boolean("health_safety").notNull().default(false),
  rams: boolean("rams").notNull().default(false),
  ramsStatus: text("rams_status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
  pli: boolean("pli").notNull().default(false),
  pliExpiry: text("pli_expiry"),
  pliStatus: text("pli_status").notNull().default("pending"), // 'pending' | 'valid' | 'expired' | 'rejected'
  
  notes: text("notes"),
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
  induction: true,
  healthSafety: true,
  rams: true,
  ramsStatus: true,
  pli: true,
  pliExpiry: true,
  pliStatus: true,
  notes: true,
});

export type InsertTrader = z.infer<typeof insertTraderSchema>;
export type Trader = typeof traders.$inferSelect;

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
  date: text("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  capacity: text("capacity").notNull().default("50"),
  status: text("status").notNull().default("upcoming"), // 'upcoming' | 'live' | 'completed' | 'cancelled'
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
});

export const insertTraderMarketInvitationSchema = createInsertSchema(traderMarketInvitations).omit({
  id: true,
  invitedAt: true,
  respondedAt: true,
});

export type InsertTraderMarketInvitation = z.infer<typeof insertTraderMarketInvitationSchema>;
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
  email: text("email").notNull(),
  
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
});

export type InsertTraderApplication = z.infer<typeof insertTraderApplicationSchema>;
export type TraderApplication = typeof traderApplications.$inferSelect;
