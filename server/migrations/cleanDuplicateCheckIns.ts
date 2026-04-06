import { db as defaultDb } from "../db";
import { sql } from "drizzle-orm";

export async function cleanDuplicateCheckIns(): Promise<void> {
  const database = defaultDb;

  await database.execute(sql`
    DELETE FROM "trader_check_ins" a USING "trader_check_ins" b
    WHERE a.id > b.id
      AND a.market_id = b.market_id
      AND a.trader_id = b.trader_id
      AND a.check_in_date = b.check_in_date
  `);

  await database.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS "trader_check_ins_market_trader_date_idx"
    ON "trader_check_ins" USING btree ("market_id", "trader_id", "check_in_date")
  `);

  console.log("[migration] Duplicate check-ins cleaned and unique index ensured");
}