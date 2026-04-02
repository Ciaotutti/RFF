ALTER TABLE "market_incidents" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "market_incidents" CASCADE;--> statement-breakpoint
ALTER TABLE "daily_summaries" ADD COLUMN "summary_date" text;--> statement-breakpoint
ALTER TABLE "market_checklists" ADD COLUMN "checklist_date" text;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD COLUMN "severity" text;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD COLUMN "resolved" boolean;--> statement-breakpoint
ALTER TABLE "site_diary_entries" ADD COLUMN "resolved_at" timestamp;--> statement-breakpoint
ALTER TABLE "staff_members" ADD COLUMN "encrypted_invite_token" text;--> statement-breakpoint
ALTER TABLE "trader_check_ins" ADD COLUMN "check_in_date" text;--> statement-breakpoint
CREATE UNIQUE INDEX "market_checklists_market_date_idx" ON "market_checklists" USING btree ("market_id","type","checklist_date");--> statement-breakpoint
CREATE INDEX "trader_check_ins_market_date_idx" ON "trader_check_ins" USING btree ("market_id","check_in_date");