import { getDb } from "../db";
import { documentTypeDefinitions } from "@shared/schema";
import { sql } from "drizzle-orm";

const SEED_DOCUMENT_TYPES = [
  { key: 'insurance', label: 'Insurance', description: 'Public Liability Insurance - minimum coverage of £5m required', expiryRequired: true, sortOrder: 10 },
  { key: 'food_hygiene_certificate', label: 'Food Hygiene Certificate', description: 'Level 2 or higher food hygiene certification', expiryRequired: true, sortOrder: 20 },
  { key: 'haccp', label: 'HACCP', description: 'Hazard Analysis and Critical Control Points documentation', expiryRequired: false, sortOrder: 30 },
  { key: 'risk_assessment', label: 'Risk Assessment', description: 'Risk assessment for your stall setup and operations', expiryRequired: false, sortOrder: 40 },
  { key: 'fire_risk_assessment', label: 'Fire Risk Assessment', description: 'Fire safety risk assessment for your trading setup', expiryRequired: false, sortOrder: 50 },
  { key: 'food_business_registration', label: 'Food Business Registration', description: 'Food Business Registration with local authority', expiryRequired: false, sortOrder: 60 },
  { key: 'food_hygiene_rating', label: 'Food Hygiene Rating', description: 'Current food hygiene rating certificate', expiryRequired: false, sortOrder: 70 },
  { key: 'gas_safety_certificate', label: 'Gas Safety Certificate', description: 'Required for any gas equipment (LPG)', expiryRequired: true, sortOrder: 80 },
  { key: 'pat_certificate', label: 'PAT Certificate', description: 'Portable Appliance Testing certificate for electrical equipment', expiryRequired: true, sortOrder: 90 },
];

export async function ensureDocumentTypeDefinitionsTable(): Promise<void> {
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS document_type_definitions (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      key text NOT NULL UNIQUE,
      label text NOT NULL,
      description text NOT NULL DEFAULT '',
      expiry_required boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true,
      sort_order integer NOT NULL DEFAULT 0,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    );
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS document_type_definitions_active_idx ON document_type_definitions(active);`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS document_type_definitions_sort_order_idx ON document_type_definitions(sort_order);`);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS trader_custom_document_categories (
      id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
      trader_id varchar NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
      key text NOT NULL,
      label text NOT NULL,
      description text NOT NULL DEFAULT '',
      created_at timestamp NOT NULL DEFAULT now(),
      UNIQUE (trader_id, key)
    );
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS trader_custom_document_categories_trader_idx ON trader_custom_document_categories(trader_id);`);
}

export async function seedDocumentTypeDefinitions(): Promise<void> {
  const db = getDb();
  const existing = await db.select().from(documentTypeDefinitions).limit(1);
  if (existing.length > 0) return;
  await db.insert(documentTypeDefinitions).values(SEED_DOCUMENT_TYPES);
  console.log(`[seed] Seeded ${SEED_DOCUMENT_TYPES.length} document type definitions`);
}
