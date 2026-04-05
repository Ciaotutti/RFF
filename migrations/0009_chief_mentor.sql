CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
DROP INDEX "traders_business_name_idx";--> statement-breakpoint
CREATE INDEX "traders_business_name_trgm_idx" ON "traders" USING gin ("business_name" gin_trgm_ops);