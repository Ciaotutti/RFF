CREATE TABLE IF NOT EXISTS "equipment" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'yes' NOT NULL,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "gear_requests" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"item_name" text NOT NULL,
	"notes" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by" varchar,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"fulfilled_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "trader_issue_photos" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trader_id" varchar NOT NULL,
	"trader_note_id" varchar,
	"scorecard_note_id" varchar,
	"file_url" text NOT NULL,
	"file_name" text NOT NULL,
	"caption" text,
	"uploaded_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'equipment_market_id_market_categories_id_fk') THEN
    ALTER TABLE "equipment" ADD CONSTRAINT "equipment_market_id_market_categories_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gear_requests_market_id_market_categories_id_fk') THEN
    ALTER TABLE "gear_requests" ADD CONSTRAINT "gear_requests_market_id_market_categories_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'gear_requests_requested_by_staff_members_id_fk') THEN
    ALTER TABLE "gear_requests" ADD CONSTRAINT "gear_requests_requested_by_staff_members_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."staff_members"("id") ON DELETE set null ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trader_issue_photos_trader_id_traders_id_fk') THEN
    ALTER TABLE "trader_issue_photos" ADD CONSTRAINT "trader_issue_photos_trader_id_traders_id_fk" FOREIGN KEY ("trader_id") REFERENCES "public"."traders"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trader_issue_photos_trader_note_id_trader_notes_id_fk') THEN
    ALTER TABLE "trader_issue_photos" ADD CONSTRAINT "trader_issue_photos_trader_note_id_trader_notes_id_fk" FOREIGN KEY ("trader_note_id") REFERENCES "public"."trader_notes"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'trader_issue_photos_scorecard_note_id_scorecard_notes_id_fk') THEN
    ALTER TABLE "trader_issue_photos" ADD CONSTRAINT "trader_issue_photos_scorecard_note_id_scorecard_notes_id_fk" FOREIGN KEY ("scorecard_note_id") REFERENCES "public"."scorecard_notes"("id") ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "equipment_market_id_idx" ON "equipment" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "gear_requests_market_id_idx" ON "gear_requests" USING btree ("market_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trader_issue_photos_trader_id_idx" ON "trader_issue_photos" USING btree ("trader_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trader_issue_photos_trader_note_id_idx" ON "trader_issue_photos" USING btree ("trader_note_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "trader_issue_photos_scorecard_note_id_idx" ON "trader_issue_photos" USING btree ("scorecard_note_id");--> statement-breakpoint
DELETE FROM "trader_check_ins" a USING "trader_check_ins" b
WHERE a.id > b.id
  AND a.market_id = b.market_id
  AND a.trader_id = b.trader_id
  AND a.check_in_date = b.check_in_date;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "trader_check_ins_market_trader_date_idx" ON "trader_check_ins" USING btree ("market_id","trader_id","check_in_date");