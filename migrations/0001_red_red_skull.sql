CREATE TABLE IF NOT EXISTS "auth_tokens" (
        "token" varchar(64) PRIMARY KEY NOT NULL,
        "session_id" varchar NOT NULL,
        "user_agent" varchar NOT NULL,
        "expires_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "application_type" text DEFAULT 'food' NOT NULL;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "trading_commitment_confirmed" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "instagram" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "twitter" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "facebook" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "marketing_description" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "handmade_status" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "handmade_by_you" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "designed_by_you" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "manufactured_parts" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "manufacturer_details" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "ethical_sourcing" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "ethical_sourcing_details" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "craft_categories" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "craft_category_other" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "booth_photo_url" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "work_image_url" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "regulatory_compliance" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "insurance_upload_url" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "insurance_commitment" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "invoice_name" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "invoice_address" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "invoice_city" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "invoice_county" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "invoice_postcode" text;--> statement-breakpoint
ALTER TABLE "trader_applications" ADD COLUMN "other_questions" text;--> statement-breakpoint
ALTER TABLE "trader_category_access" ADD COLUMN "primary_tag" text;--> statement-breakpoint
ALTER TABLE "trader_category_access" ADD COLUMN "sub_tags" text;--> statement-breakpoint
CREATE INDEX "trader_applications_type_idx" ON "trader_applications" USING btree ("application_type");