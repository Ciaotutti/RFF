import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp } from "drizzle-orm/pg-core";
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

// Markets table (created by organisers)
export const markets = pgTable("markets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organiserId: varchar("organiser_id").notNull(), // ID of the organiser who created this market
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

// Trader market invitations (links traders to markets they're invited to)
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
  marketInvitations: many(traderMarketInvitations),
}));

export const employeesRelations = relations(employees, ({ one }) => ({
  trader: one(traders, {
    fields: [employees.traderId],
    references: [traders.id],
  }),
}));

export const marketsRelations = relations(markets, ({ many }) => ({
  invitations: many(traderMarketInvitations),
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
