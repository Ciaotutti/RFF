// From blueprint:javascript_database
import { 
  users, traders, employees, marketEvents,
  type User, type InsertUser,
  type Trader, type InsertTrader,
  type Employee, type InsertEmployee,
  type MarketEvent, type InsertMarketEvent
} from "@shared/schema";
import { db } from "./db";
import { eq, or, ilike, sql } from "drizzle-orm";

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
  
  // Market event operations
  getAllMarketEvents(): Promise<MarketEvent[]>;
  getMarketEventById(id: string): Promise<MarketEvent | undefined>;
  createMarketEvent(event: InsertMarketEvent): Promise<MarketEvent>;
  updateMarketEvent(id: string, event: Partial<InsertMarketEvent>): Promise<MarketEvent | undefined>;
  deleteMarketEvent(id: string): Promise<boolean>;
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
}

export const storage = new DatabaseStorage();
