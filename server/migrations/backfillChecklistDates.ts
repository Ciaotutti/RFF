import { eq, isNull } from "drizzle-orm";
import { marketChecklists } from "@shared/schema";
import type * as schema from "@shared/schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export async function backfillChecklistDates(db: NodePgDatabase<typeof schema>) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });

  const rows = await db
    .select({ id: marketChecklists.id })
    .from(marketChecklists)
    .where(isNull(marketChecklists.checkDate));

  if (rows.length === 0) return;

  console.log(`[migration] Backfilling checklist_date for ${rows.length} checklist records...`);

  for (const row of rows) {
    await db
      .update(marketChecklists)
      .set({ checkDate: today })
      .where(eq(marketChecklists.id, row.id));
  }

  console.log(`[migration] checklist_date backfill complete for ${rows.length} records`);
}
