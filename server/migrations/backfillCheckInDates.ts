import { eq, isNull } from "drizzle-orm";
import { traderCheckIns, markets } from "@shared/schema";
import type * as schema from "@shared/schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export async function backfillCheckInDates(db: NodePgDatabase<typeof schema>) {
  const rows = await db
    .select({ id: traderCheckIns.id, marketId: traderCheckIns.marketId })
    .from(traderCheckIns)
    .where(isNull(traderCheckIns.checkInDate));

  if (rows.length === 0) return;

  console.log(`[migration] Backfilling checkInDate for ${rows.length} check-in records...`);

  for (const row of rows) {
    const [market] = await db
      .select({ date: markets.date })
      .from(markets)
      .where(eq(markets.id, row.marketId));

    if (market?.date) {
      await db
        .update(traderCheckIns)
        .set({ checkInDate: market.date })
        .where(eq(traderCheckIns.id, row.id));
    }
  }

  console.log(`[migration] checkInDate backfill complete for ${rows.length} records`);
}
