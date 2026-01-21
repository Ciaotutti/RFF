import { db } from "./db";
import { traders, employees, marketEvents } from "@shared/schema";
import { mockTraders, mockEvents } from "../client/src/lib/mockData";

async function seed() {
  console.log("Seeding database...");

  try {
    // Seed traders
    console.log("Seeding traders...");
    for (const mockTrader of mockTraders) {
      await db.insert(traders).values({
        businessName: mockTrader.businessName,
        contactName: mockTrader.contactName,
        email: mockTrader.email,
        phone: mockTrader.phone,
        category: mockTrader.category,
        status: mockTrader.status,
        markets: mockTrader.markets,
        induction: mockTrader.documents.induction,
        healthSafety: mockTrader.documents.healthSafety,
        rams: mockTrader.documents.rams,
        ramsStatus: mockTrader.documents.ramsStatus,
        pli: mockTrader.documents.pli,
        pliExpiry: mockTrader.documents.pliExpiry || null,
        pliStatus: mockTrader.documents.pliStatus,
        notes: mockTrader.notes || null,
      }).onConflictDoNothing();
    }
    console.log(`✓ Seeded ${mockTraders.length} traders`);

    // Seed market events
    console.log("Seeding market events...");
    for (const event of mockEvents) {
      await db.insert(marketEvents).values({
        marketId: event.marketId,
        name: event.name,
        location: event.location,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        status: event.status,
      }).onConflictDoNothing();
    }
    console.log(`✓ Seeded ${mockEvents.length} market events`);

    console.log("✅ Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

seed();
