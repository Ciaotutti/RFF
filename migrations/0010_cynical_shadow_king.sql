ALTER TABLE "daily_summaries" ADD COLUMN "packdown_checklist_complete" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "site_checks_template" ADD COLUMN "packdown_template" jsonb;--> statement-breakpoint
ALTER TABLE "staff_members" ADD COLUMN "invite_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "traders" ADD COLUMN "encrypted_invite_token" text;--> statement-breakpoint
ALTER TABLE "traders" ADD COLUMN "invite_expires_at" timestamp;--> statement-breakpoint
CREATE INDEX "gear_requests_market_created_idx" ON "gear_requests" USING btree ("market_id","created_at");--> statement-breakpoint
CREATE INDEX "site_diary_entries_market_created_idx" ON "site_diary_entries" USING btree ("market_id","created_at");--> statement-breakpoint
CREATE INDEX "trader_check_ins_date_idx" ON "trader_check_ins" USING btree ("check_in_date");