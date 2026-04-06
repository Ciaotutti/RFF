DELETE FROM "trader_check_ins" a USING "trader_check_ins" b
WHERE a.id > b.id
  AND a.market_id = b.market_id
  AND a.trader_id = b.trader_id
  AND a.check_in_date = b.check_in_date;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "trader_check_ins_market_trader_date_idx" ON "trader_check_ins" USING btree ("market_id","trader_id","check_in_date");