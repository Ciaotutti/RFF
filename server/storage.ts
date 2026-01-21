// From blueprint:javascript_database
import { 
  users, traders, employees, marketEvents, markets, traderMarketInvitations,
  type User, type InsertUser,
  type Trader, type InsertTrader,
  type Employee, type InsertEmployee,
  type MarketEvent, type InsertMarketEvent,
  type Market, type InsertMarket,
  type TraderMarketInvitation, type InsertTraderMarketInvitation
} from "@shared/schema";
import { db } from "./db";
import { eq, or, ilike, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Trader operations
  getAllTraders(): Promise<Trader[]>;
  getTraderById(id: string): Promise<Trader | undefined>;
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
  
  // Market operations (new unified system)
  getAllMarkets(): Promise<Market[]>;
  getMarketById(id: string): Promise<Market | undefined>;
  getMarketsByOrganiserId(organiserId: string): Promise<Market[]>;
  createMarket(market: InsertMarket): Promise<Market>;
  updateMarket(id: string, market: Partial<InsertMarket>): Promise<Market | undefined>;
  deleteMarket(id: string): Promise<boolean>;
  
  // Trader market invitation operations
  getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]>;
  getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]>;
  getMarketsForTrader(traderId: string): Promise<Market[]>;
  createInvitation(invitation: InsertTraderMarketInvitation): Promise<TraderMarketInvitation>;
  updateInvitation(id: string, invitation: Partial<InsertTraderMarketInvitation>): Promise<TraderMarketInvitation | undefined>;
  deleteInvitation(id: string): Promise<boolean>;
  deleteInvitationByTraderAndMarket(traderId: string, marketId: string): Promise<boolean>;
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

  async createTrader(trader: InsertTrader): Promise<Trader> {
    const [newTrader] = await db.insert(traders).values(trader).returning();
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

  // Market operations (new unified system)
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

  // Trader market invitation operations
  async getInvitationsByTraderId(traderId: string): Promise<TraderMarketInvitation[]> {
    return await db.select().from(traderMarketInvitations).where(eq(traderMarketInvitations.traderId, traderId));
  }

  async getInvitationsByMarketId(marketId: string): Promise<TraderMarketInvitation[]> {
    return await db.select().from(traderMarketInvitations).where(eq(traderMarketInvitations.marketId, marketId));
  }

  async getMarketsForTrader(traderId: string): Promise<Market[]> {
    const invitations = await this.getInvitationsByTraderId(traderId);
    if (invitations.length === 0) {
      return [];
    }
    const marketIds = invitations.map(inv => inv.marketId);
    return await db.select().from(markets).where(inArray(markets.id, marketIds)).orderBy(markets.date);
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
}

export const storage = new DatabaseStorage();
