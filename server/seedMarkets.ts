import { db } from "./db";
import { markets } from "@shared/schema";

export const REGISTRATION_MARKET_NAMES = [
  "Euston",
  "Kings Cross",
  "Canopy Market",
  "Greenwich",
  "Elephant Park Market",
  "Duke of York Square",
];

export async function seedRegistrationMarkets() {
  const existing = await db.select({ name: markets.name }).from(markets);
  const existingNames = new Set(existing.map(m => m.name));

  const toInsert = REGISTRATION_MARKET_NAMES.filter(name => !existingNames.has(name));

  if (toInsert.length === 0) {
    return;
  }

  await db.insert(markets).values(
    toInsert.map(name => ({
      organiserId: "00000000-0000-0000-0000-000000000001",
      name,
      location: "London",
      date: "2026-01-01",
      startTime: "09:00",
      endTime: "17:00",
      capacity: "50",
      status: "upcoming",
    }))
  );

  console.log(`[seed] Inserted ${toInsert.length} registration markets: ${toInsert.join(", ")}`);
}
