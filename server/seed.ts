import { validateEnv } from "./env";
validateEnv();

import { db } from "./db";
import { traders } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  try {
    console.log("Seeding traders...");
    await db.insert(traders).values({
      businessName: "Example Trader",
      contactName: "Example Contact",
      email: "example@trader.com",
      phone: "07700000000",
      category: "food",
      status: "active",
      markets: [],
    }).onConflictDoNothing();
    console.log("Seeded example trader");

    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  } finally {
    process.exit(0);
  }
}

seed();
