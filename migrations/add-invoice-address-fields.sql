ALTER TABLE "trader_applications" ADD COLUMN IF NOT EXISTS "invoice_address" text;
ALTER TABLE "trader_applications" ADD COLUMN IF NOT EXISTS "invoice_city" text;
ALTER TABLE "trader_applications" ADD COLUMN IF NOT EXISTS "invoice_county" text;
ALTER TABLE "trader_applications" ADD COLUMN IF NOT EXISTS "invoice_postcode" text;
