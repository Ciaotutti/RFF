CREATE TABLE "bomb_checks" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market_id" varchar NOT NULL,
	"check_date" date NOT NULL,
	"check_hour" text NOT NULL,
	"checked_by" text,
	"checked_at" timestamp DEFAULT now() NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "hs_checklist_template" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" varchar,
	"template" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
CREATE TABLE "site_checks_template" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" varchar,
	"opening_template" jsonb NOT NULL,
	"closing_template" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
ALTER TABLE "daily_summaries" ADD COLUMN "bomb_check_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bomb_checks" ADD CONSTRAINT "bomb_checks_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hs_checklist_template" ADD CONSTRAINT "hs_checklist_template_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_checks_template" ADD CONSTRAINT "site_checks_template_category_id_market_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."market_categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bomb_checks_market_id_idx" ON "bomb_checks" USING btree ("market_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bomb_checks_market_date_hour_idx" ON "bomb_checks" USING btree ("market_id","check_date","check_hour");--> statement-breakpoint
ALTER TABLE "calendar_events" ADD CONSTRAINT "calendar_events_parent_event_id_calendar_events_id_fk" FOREIGN KEY ("parent_event_id") REFERENCES "public"."calendar_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "compliance_documents_document_type_idx" ON "compliance_documents" USING btree ("document_type");--> statement-breakpoint
CREATE INDEX "market_incidents_resolved_idx" ON "market_incidents" USING btree ("resolved");--> statement-breakpoint
CREATE UNIQUE INDEX "stalls_category_number_idx" ON "stalls" USING btree ("category_id","number");--> statement-breakpoint
CREATE INDEX "invitations_status_idx" ON "trader_market_invitations" USING btree ("status");