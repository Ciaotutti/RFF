import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, integer, jsonb, date, index, uniqueIndex, json, type AnyPgColumn } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// From blueprint:javascript_database
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Traders table
export const traders = pgTable("traders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  businessName: text("business_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull(),
  contactNames: text("contact_names").array().notNull().default(sql`ARRAY[]::text[]`),
  emails: text("emails").array().notNull().default(sql`ARRAY[]::text[]`),
  phones: text("phones").array().notNull().default(sql`ARRAY[]::text[]`),
  category: text("category").notNull(),
  status: text("status").notNull().default("pending"), // 'pending' | 'active' | 'incomplete' | 'suspended'
  markets: text("markets").array().notNull().default(sql`ARRAY[]::text[]`), // Array of market names
  
  // Business profile fields
  description: text("description"),
  logoUrl: text("logo_url"),
  websiteUrl: text("website_url"),
  instagram: text("instagram"),
  facebook: text("facebook"),
  foodSpecialization: text("food_specialization"),
  dietaryOptions: text("dietary_options").array().notNull().default(sql`ARRAY[]::text[]`),
  
  // Operational requirements
  stallSize: text("stall_size"), // 'small' | 'medium' | 'large' | 'extra-large'
  powerRequirements: text("power_requirements"), // '0-500w' | '500-1000w' | '1000-2000w' | '2000w+'
  waterRequired: boolean("water_required").default(false),
  gasUsage: boolean("gas_usage").default(false),
  vehicleDimensions: text("vehicle_dimensions"),
  
  experience: text("experience"),
  tradingDates: text("trading_dates"),
  qualityStandards: text("quality_standards").array().notNull().default(sql`ARRAY[]::text[]`),
  
  notes: text("notes"),
  
  primaryTag: text("primary_tag"), // 'produce' | 'food' | 'crafts'
  subTags: text("sub_tags"), // JSON string of selected sub-category tags
  
  auth0UserId: text("auth0_user_id"),
  inviteToken: text("invite_token"),
  encryptedInviteToken: text("encrypted_invite_token"),
  inviteExpiresAt: timestamp("invite_expires_at"),
  inviteStatus: text("invite_status").notNull().default("not_invited"), // 'not_invited' | 'pending' | 'accepted'

  // Map of field name -> original raw value, for fields that needed manual review
  // after a tolerant Excel/Word import (e.g. unparseable email/phone).
  needsReviewFields: jsonb("needs_review_fields").$type<Record<string, string>>(),

  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("traders_auth0_user_id_idx").on(table.auth0UserId),
  index("traders_invite_token_idx").on(table.inviteToken),
  index("traders_status_idx").on(table.status),
  index("traders_email_idx").on(table.email),
  index("traders_business_name_trgm_idx").using("gin", sql`${table.businessName} gin_trgm_ops`),
]);

export const insertTraderSchema = createInsertSchema(traders, {
  businessName: z.string().min(1).max(200),
  contactName: z.string().min(1).max(200),
  email: z.string().email().max(254),
  phone: z.string().max(30),
  description: z.string().max(5000).optional().nullable(),
  logoUrl: z.string().max(2048).optional().nullable(),
  websiteUrl: z.string().max(2048).optional().nullable(),
  instagram: z.string().max(200).optional().nullable(),
  facebook: z.string().max(200).optional().nullable(),
  foodSpecialization: z.string().max(200).optional().nullable(),
  status: z.enum(['pending', 'active', 'incomplete', 'suspended']),
  stallSize: z.enum(['small', 'medium', 'large', 'extra-large']).optional().nullable(),
  powerRequirements: z.enum(['0-500w', '500-1000w', '1000-2000w', '2000w+']).optional().nullable(),
  vehicleDimensions: z.string().max(200).optional().nullable(),
  experience: z.string().max(5000).optional().nullable(),
  tradingDates: z.string().max(200).optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  primaryTag: z.string().max(100).optional().nullable(),
  subTags: z.string().max(2000).optional().nullable(),
  category: z.string().min(1).max(200),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  status: true,
  markets: true,
  notes: true,
  contactNames: true,
  emails: true,
  phones: true,
  description: true,
  logoUrl: true,
  websiteUrl: true,
  instagram: true,
  facebook: true,
  foodSpecialization: true,
  dietaryOptions: true,
  stallSize: true,
  powerRequirements: true,
  waterRequired: true,
  gasUsage: true,
  vehicleDimensions: true,
  experience: true,
  tradingDates: true,
  qualityStandards: true,
  primaryTag: true,
  subTags: true,
  auth0UserId: true,
  inviteToken: true,
  inviteExpiresAt: true,
  inviteStatus: true,
  needsReviewFields: true,
});

export type InsertTrader = z.infer<typeof insertTraderSchema>;
export type Trader = typeof traders.$inferSelect;
export type TraderListItem = Pick<Trader, 'id' | 'businessName' | 'contactName' | 'email' | 'status' | 'category' | 'primaryTag' | 'dietaryOptions' | 'powerRequirements' | 'stallSize' | 'qualityStandards' | 'waterRequired' | 'gasUsage' | 'needsReviewFields'>;

// Official compliance document types
export const DOCUMENT_TYPES = [
  'insurance',
  'food_hygiene_certificate',
  'haccp',
  'risk_assessment',
  'fire_risk_assessment',
  'food_business_registration',
  'food_hygiene_rating',
  'gas_safety_certificate',
  'pat_certificate'
] as const;

export type DocumentType = typeof DOCUMENT_TYPES[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

export const DOCUMENT_TYPE_DESCRIPTIONS: Record<DocumentType, string> = {
  insurance: 'Public Liability Insurance - minimum coverage of £5m required',
  food_hygiene_certificate: 'Level 2 or higher food hygiene certification',
  haccp: 'Hazard Analysis and Critical Control Points documentation',
  risk_assessment: 'Risk assessment for your stall setup and operations',
  fire_risk_assessment: 'Fire safety risk assessment for your trading setup',
  food_business_registration: 'Food Business Registration with local authority',
  food_hygiene_rating: 'Current food hygiene rating certificate',
  gas_safety_certificate: 'Required for any gas equipment (LPG)',
  pat_certificate: 'Portable Appliance Testing certificate for electrical equipment'
};

// Document type definitions table - configurable catalogue of required document types
export const documentTypeDefinitions = pgTable("document_type_definitions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  expiryRequired: boolean("expiry_required").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("document_type_definitions_active_idx").on(table.active),
  index("document_type_definitions_sort_order_idx").on(table.sortOrder),
]);

export const insertDocumentTypeDefinitionSchema = createInsertSchema(documentTypeDefinitions, {
  key: z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Key must contain only lowercase letters, numbers, and underscores"),
  label: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  expiryRequired: z.boolean().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertDocumentTypeDefinition = z.infer<typeof insertDocumentTypeDefinitionSchema>;
export type DocumentTypeDefinition = typeof documentTypeDefinitions.$inferSelect;

// Per-trader custom document categories registry — tracks custom keys a trader
// has explicitly registered (so upload validation can accept their first upload
// for that key without permitting arbitrary unknown keys via the API).
export const traderCustomDocumentCategories = pgTable("trader_custom_document_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull(),
  key: text("key").notNull(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trader_custom_doc_categories_trader_idx").on(table.traderId),
  index("trader_custom_doc_categories_trader_key_unique").on(table.traderId, table.key),
]);

export const insertTraderCustomDocumentCategorySchema = createInsertSchema(traderCustomDocumentCategories, {
  traderId: z.string().min(1),
  key: z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Key must contain only lowercase letters, numbers, and underscores"),
  label: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderCustomDocumentCategory = z.infer<typeof insertTraderCustomDocumentCategorySchema>;
export type TraderCustomDocumentCategory = typeof traderCustomDocumentCategories.$inferSelect;

// Compliance documents table
export const complianceDocuments = pgTable("compliance_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  documentType: text("document_type").notNull(), // One of DOCUMENT_TYPES
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  expiryDate: text("expiry_date"), // Optional expiry date
  status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
  reviewNotes: text("review_notes"), // Feedback from organiser when approving/rejecting
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  uploadedByUserId: text("uploaded_by_user_id"), // staff member id or trader id of uploader
  uploadedByName: text("uploaded_by_name"), // display name of uploader at time of upload
  reviewedAt: timestamp("reviewed_at"),
  reviewedByUserId: text("reviewed_by_user_id"), // staff member id who approved/rejected
  reviewedByName: text("reviewed_by_name"), // display name of reviewer at time of review
  
  // AI-extracted fields
  aiExtractionStatus: text("ai_extraction_status").default("pending"), // 'pending' | 'processing' | 'completed' | 'failed'
  aiExtractionError: text("ai_extraction_error"),
  confirmedByTrader: boolean("confirmed_by_trader").default(false),
  confirmedAt: timestamp("confirmed_at"),
  
  // Insurance-specific fields
  coverageAmount: text("coverage_amount"), // e.g. "£5,000,000"
  insurerName: text("insurer_name"),
  policyNumber: text("policy_number"),
  insuredPartyName: text("insured_party_name"),
  
  // Certificate-specific fields (food hygiene, gas, PAT)
  certificateNumber: text("certificate_number"),
  issuingAuthority: text("issuing_authority"),
  hygieneRating: text("hygiene_rating"), // e.g. "5" for food hygiene
  engineerName: text("engineer_name"), // for gas safety
  
  // Common extracted fields
  issueDate: text("issue_date"),
  extractedBusinessName: text("extracted_business_name"),
  
  // Expiry alert tracking
  alert30DaySent: boolean("alert_30_day_sent").default(false),
  alert7DaySent: boolean("alert_7_day_sent").default(false),
  alertExpiredSent: boolean("alert_expired_sent").default(false),
}, (table) => [
  index("compliance_documents_trader_id_idx").on(table.traderId),
  index("compliance_documents_document_type_idx").on(table.documentType),
  index("compliance_documents_status_idx").on(table.status),
  index("compliance_documents_expiry_date_idx").on(table.expiryDate),
  index("compliance_documents_trader_type_idx").on(table.traderId, table.documentType),
]);

export const insertComplianceDocumentSchema = createInsertSchema(complianceDocuments, {
  traderId: z.string().max(100),
  documentType: z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Document type must contain only lowercase letters, numbers, and underscores"),
  fileName: z.string().max(500),
  fileUrl: z.string().max(2048),
  expiryDate: z.string().max(50).optional(),
  reviewNotes: z.string().max(5000).optional(),
  coverageAmount: z.string().max(200).optional(),
  insurerName: z.string().max(200).optional(),
  policyNumber: z.string().max(200).optional(),
  insuredPartyName: z.string().max(200).optional(),
  certificateNumber: z.string().max(200).optional(),
  issuingAuthority: z.string().max(200).optional(),
  hygieneRating: z.string().max(50).optional(),
  engineerName: z.string().max(200).optional(),
  issueDate: z.string().max(50).optional(),
  extractedBusinessName: z.string().max(200).optional(),
  uploadedByUserId: z.string().max(100).optional(),
  uploadedByName: z.string().max(200).optional(),
  reviewedByUserId: z.string().max(100).optional(),
  reviewedByName: z.string().max(200).optional(),
}).omit({
  id: true,
  uploadedAt: true,
  reviewedAt: true,
}).partial({
  expiryDate: true,
  status: true,
  reviewNotes: true,
  uploadedByUserId: true,
  uploadedByName: true,
  reviewedByUserId: true,
  reviewedByName: true,
});

export type InsertComplianceDocument = z.infer<typeof insertComplianceDocumentSchema>;
export type ComplianceDocument = typeof complianceDocuments.$inferSelect;

// Market categories table (permanent venues/brands)
export const marketCategories = pgTable("market_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description"),
  location: text("location"),
  siteContacts: text("site_contacts"),
  locked: boolean("locked").notNull().default(false),
  marketManualUrl: text("market_manual_url"),
  marketManualFileName: text("market_manual_file_name"),
  codeOfConductUrl: text("code_of_conduct_url"),
  codeOfConductFileName: text("code_of_conduct_file_name"),
  floorplanUrl: text("floorplan_url"),
  floorplanFileName: text("floorplan_file_name"),
  emergencyContacts: jsonb("emergency_contacts").$type<{ name: string; role: string; phone: string }[]>(),
  keyLocations: jsonb("key_locations").$type<{ name: string; location: string }[]>(),
  quickReference: jsonb("quick_reference").$type<{ assemblyPoint: string; evacuationSignal: string; allClearSignal: string }>(),
  // Venue-level info inherited by every event under this category (per-event override allowed)
  wifiName: text("wifi_name"),
  wifiPassword: text("wifi_password"), // encrypted at rest using enc:v1: prefix
  wasteFacilities: text("waste_facilities"),
  waterFacilities: text("water_facilities"),
  loadingBays: text("loading_bays"),
  hideFromTraderMatrixByDefault: boolean("hide_from_trader_matrix_by_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMarketCategorySchema = createInsertSchema(marketCategories, {
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  location: z.string().max(500).optional(),
  siteContacts: z.string().max(5000).optional(),
  marketManualUrl: z.string().max(2048).optional(),
  marketManualFileName: z.string().max(500).optional(),
  codeOfConductUrl: z.string().max(2048).optional(),
  codeOfConductFileName: z.string().max(500).optional(),
  floorplanUrl: z.string().max(2048).optional(),
  floorplanFileName: z.string().max(500).optional(),
  wifiName: z.string().max(200).optional().nullable(),
  wifiPassword: z.string().max(200).optional().nullable(),
  wasteFacilities: z.string().max(1000).optional().nullable(),
  waterFacilities: z.string().max(1000).optional().nullable(),
  loadingBays: z.string().max(1000).optional().nullable(),
  hideFromTraderMatrixByDefault: z.boolean().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMarketCategory = z.infer<typeof insertMarketCategorySchema>;
export type MarketCategory = typeof marketCategories.$inferSelect;

// Stalls table (stall positions within a market category/venue)
export const stalls = pgTable("stalls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  number: text("number").notNull(),
  size: text("size").notNull().default("medium"), // 'small' | 'medium' | 'large'
  status: text("status").notNull().default("available"), // 'available' | 'booked' | 'reserved' | 'blocked'
  amenities: text("amenities").array().notNull().default(sql`ARRAY[]::text[]`), // ['power', 'water']
  positionX: integer("position_x").notNull().default(0),
  positionY: integer("position_y").notNull().default(0),
  width: integer("width").notNull().default(1),
  height: integer("height").notNull().default(1),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "set null" }),
  traderName: text("trader_name"),
  category: text("category"), // food category like 'Hot Food', 'Bakery'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("stalls_trader_id_idx").on(table.traderId),
  index("stalls_category_id_idx").on(table.categoryId),
  uniqueIndex("stalls_category_number_idx").on(table.categoryId, table.number),
]);

export const insertStallSchema = createInsertSchema(stalls, {
  number: z.string().min(1).max(50),
  size: z.string().max(50),
  status: z.string().max(50),
  traderName: z.string().max(200).optional(),
  category: z.string().max(200).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertStall = z.infer<typeof insertStallSchema>;
export type Stall = typeof stalls.$inferSelect;

// Markets table (individual event dates under a category)
export const markets = pgTable("markets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organiserId: varchar("organiser_id").notNull(),
  categoryId: varchar("category_id").references(() => marketCategories.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  description: text("description"),
  location: text("location").notNull(),
  date: text("date").notNull(), // Start date (kept for backwards compatibility)
  endDate: text("end_date"), // End date for multi-day events (optional)
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  capacity: text("capacity").notNull().default("50"),
  status: text("status").notNull().default("upcoming"), // 'upcoming' | 'live' | 'completed' | 'cancelled'
  cancellationReason: text("cancellation_reason"),
  wasteFacilities: text("waste_facilities"),
  waterFacilities: text("water_facilities"),
  loadingBays: text("loading_bays"),
  keyContactDetails: text("key_contact_details"),
  wifiName: text("wifi_name"),
  wifiPassword: text("wifi_password"),
  // Shared id for events created together via Repeat / Create Series
  seriesId: varchar("series_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("markets_category_id_idx").on(table.categoryId),
  index("markets_organiser_id_idx").on(table.organiserId),
  index("markets_status_idx").on(table.status),
  index("markets_series_id_idx").on(table.seriesId),
]);

export const insertMarketSchema = createInsertSchema(markets, {
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  location: z.string().min(1).max(500),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format").optional(),
  startTime: z.string().regex(/^\d{1,2}:\d{2}$/, "Time must be HH:MM format"),
  endTime: z.string().regex(/^\d{1,2}:\d{2}$/, "Time must be HH:MM format"),
  capacity: z.string().max(20),
  cancellationReason: z.string().max(2000).optional(),
  wasteFacilities: z.string().max(1000).optional().nullable(),
  waterFacilities: z.string().max(1000).optional().nullable(),
  loadingBays: z.string().max(1000).optional().nullable(),
  keyContactDetails: z.string().max(2000).optional().nullable(),
  wifiName: z.string().max(200).optional().nullable(),
  wifiPassword: z.string().max(200).optional().nullable(),
  seriesId: z.string().max(100).optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMarket = z.infer<typeof insertMarketSchema>;
export type Market = typeof markets.$inferSelect;

// Market documents table (file uploads for emergency exits, permits, general docs)
export const MARKET_DOCUMENT_TYPES = [
  'emergency_exit_route',
  'permit_build',
  'permit_derig',
  'general',
] as const;

export type MarketDocumentType = typeof MARKET_DOCUMENT_TYPES[number];

export const MARKET_DOCUMENT_TYPE_LABELS: Record<MarketDocumentType, string> = {
  emergency_exit_route: 'Emergency Exit Route',
  permit_build: 'Permit for Build',
  permit_derig: 'Permit for De-rig',
  general: 'General Document',
};

export const marketDocuments = pgTable("market_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  documentType: text("document_type").notNull(), // One of MARKET_DOCUMENT_TYPES
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
}, (table) => [
  index("market_documents_market_id_idx").on(table.marketId),
]);

export const insertMarketDocumentSchema = createInsertSchema(marketDocuments, {
  documentType: z.string().max(100),
  fileName: z.string().max(500),
  fileUrl: z.string().max(2048),
}).omit({
  id: true,
  uploadedAt: true,
});

export type InsertMarketDocument = z.infer<typeof insertMarketDocumentSchema>;
export type MarketDocument = typeof marketDocuments.$inferSelect;

// Trader category access (links traders to market categories they have permission to)
export const traderCategoryAccess = pgTable("trader_category_access", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  primaryTag: text("primary_tag"),
  subTags: text("sub_tags"),
  grantedAt: timestamp("granted_at").notNull().defaultNow(),
}, (table) => [
  index("category_access_trader_id_idx").on(table.traderId),
  index("category_access_category_id_idx").on(table.categoryId),
]);

export const insertTraderCategoryAccessSchema = createInsertSchema(traderCategoryAccess, {
  traderId: z.string().max(100),
  categoryId: z.string().max(100),
  primaryTag: z.string().max(100).optional().nullable(),
  subTags: z.string().max(5000).optional().nullable(),
}).omit({
  id: true,
  grantedAt: true,
});

export type InsertTraderCategoryAccess = z.infer<typeof insertTraderCategoryAccessSchema>;
export type TraderCategoryAccess = typeof traderCategoryAccess.$inferSelect;

// Trader market invitations (for specific event requests/bookings)
export const traderMarketInvitations = pgTable("trader_market_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'declined'
  stallNumber: text("stall_number"),
  invitedAt: timestamp("invited_at").notNull().defaultNow(),
  respondedAt: timestamp("responded_at"),
  productsToSell: text("products_to_sell"), // What products they plan to bring
  arrivalTime: text("arrival_time"), // Planned arrival time
  staffCount: integer("staff_count"), // Number of staff attending
  assignedStaffIds: text("assigned_staff_ids").array(), // IDs of assigned staff members from trader's roster
  specialRequests: text("special_requests"), // Any special requirements or notes
  detailsSubmittedAt: timestamp("details_submitted_at"), // When trader submitted market details
}, (table) => [
  index("invitations_trader_id_idx").on(table.traderId),
  index("invitations_market_id_idx").on(table.marketId),
  index("invitations_status_idx").on(table.status),
  index("invitations_trader_status_idx").on(table.traderId, table.status),
]);

export const insertTraderMarketInvitationSchema = createInsertSchema(traderMarketInvitations, {
  stallNumber: z.string().max(50).optional(),
  productsToSell: z.string().max(2000).optional(),
  arrivalTime: z.string().max(50).optional(),
  specialRequests: z.string().max(2000).optional(),
}).omit({
  id: true,
  invitedAt: true,
  respondedAt: true,
});

export const updateInvitationDetailsSchema = z.object({
  productsToSell: z.string().max(2000).optional(),
  arrivalTime: z.string().max(50).optional(),
  staffCount: z.number().int().min(1).max(999).optional(),
  assignedStaffIds: z.array(z.string()).optional(),
  specialRequests: z.string().max(2000).optional(),
});

export type InsertTraderMarketInvitation = z.infer<typeof insertTraderMarketInvitationSchema>;
export type UpdateInvitationDetails = z.infer<typeof updateInvitationDetailsSchema>;
export type TraderMarketInvitation = typeof traderMarketInvitations.$inferSelect;

// Relations
export const tradersRelations = relations(traders, ({ many }) => ({
  categoryAccess: many(traderCategoryAccess),
  marketInvitations: many(traderMarketInvitations),
  messages: many(traderMessages),
  complianceDocuments: many(complianceDocuments),
}));

export const complianceDocumentsRelations = relations(complianceDocuments, ({ one }) => ({
  trader: one(traders, {
    fields: [complianceDocuments.traderId],
    references: [traders.id],
  }),
}));

export const marketCategoriesRelations = relations(marketCategories, ({ many }) => ({
  markets: many(markets),
  traderAccess: many(traderCategoryAccess),
  stalls: many(stalls),
}));

export const stallsRelations = relations(stalls, ({ one }) => ({
  category: one(marketCategories, {
    fields: [stalls.categoryId],
    references: [marketCategories.id],
  }),
  trader: one(traders, {
    fields: [stalls.traderId],
    references: [traders.id],
  }),
}));

export const marketsRelations = relations(markets, ({ one, many }) => ({
  category: one(marketCategories, {
    fields: [markets.categoryId],
    references: [marketCategories.id],
  }),
  invitations: many(traderMarketInvitations),
  documents: many(marketDocuments),
}));

export const marketDocumentsRelations = relations(marketDocuments, ({ one }) => ({
  market: one(markets, {
    fields: [marketDocuments.marketId],
    references: [markets.id],
  }),
}));

export const traderCategoryAccessRelations = relations(traderCategoryAccess, ({ one }) => ({
  trader: one(traders, {
    fields: [traderCategoryAccess.traderId],
    references: [traders.id],
  }),
  category: one(marketCategories, {
    fields: [traderCategoryAccess.categoryId],
    references: [marketCategories.id],
  }),
}));

export const traderMarketInvitationsRelations = relations(traderMarketInvitations, ({ one }) => ({
  trader: one(traders, {
    fields: [traderMarketInvitations.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderMarketInvitations.marketId],
    references: [markets.id],
  }),
}));

// Message templates table
export const messageTemplates = pgTable("message_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"), // 'general' | 'alerts' | 'reminders' | 'documents' | 'promotions'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMessageTemplateSchema = createInsertSchema(messageTemplates, {
  name: z.string().min(1).max(200),
  subject: z.string().min(1).max(500),
  content: z.string().min(1).max(10000),
  category: z.string().max(100),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMessageTemplate = z.infer<typeof insertMessageTemplateSchema>;
export type MessageTemplate = typeof messageTemplates.$inferSelect;

// Messages table (sent messages from organiser)
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"), // 'general' | 'alert' | 'reminder' | 'document' | 'promotion'
  recipientCount: integer("recipient_count").notNull().default(0),
  status: text("status").notNull().default("sent"), // 'sent' | 'scheduled' | 'draft'
  scheduledFor: timestamp("scheduled_for"),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(messages, {
  subject: z.string().min(1).max(500),
  content: z.string().min(1).max(10000),
  category: z.string().max(100),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Trader messages table (links messages to individual traders with read status)
export const traderMessages = pgTable("trader_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  messageId: varchar("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
  isRead: boolean("is_read").notNull().default(false),
  isAcknowledged: boolean("is_acknowledged").notNull().default(false), // For alerts
  readAt: timestamp("read_at"),
  acknowledgedAt: timestamp("acknowledged_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trader_messages_trader_id_idx").on(table.traderId),
  index("trader_messages_message_id_idx").on(table.messageId),
]);

export const insertTraderMessageSchema = createInsertSchema(traderMessages).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderMessage = z.infer<typeof insertTraderMessageSchema>;
export type TraderMessage = typeof traderMessages.$inferSelect;

// Message relations
export const messagesRelations = relations(messages, ({ many }) => ({
  traderMessages: many(traderMessages),
}));

export const traderMessagesRelations = relations(traderMessages, ({ one }) => ({
  trader: one(traders, {
    fields: [traderMessages.traderId],
    references: [traders.id],
  }),
  message: one(messages, {
    fields: [traderMessages.messageId],
    references: [messages.id],
  }),
}));

// Trader Applications table (for registration form submissions)
export const traderApplications = pgTable("trader_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  status: text("status").notNull().default("pending"), // 'pending' | 'saved' | 'approved' | 'rejected'
  applicationType: text("application_type").notNull().default("food"), // 'food' | 'craft'
  
  // Markets selection
  selectedMarkets: text("selected_markets").array().notNull().default(sql`ARRAY[]::text[]`),
  tradingDates: text("trading_dates").notNull().default("regular"), // 'regular' | 'one-off'
  tradingCommitmentConfirmed: boolean("trading_commitment_confirmed").default(false),
  
  // Company information
  companyName: text("company_name").notNull(),
  proposedOffer: text("proposed_offer").notNull(),
  website: text("website").notNull(),
  socialMedia: text("social_media").notNull(),
  uniqueDescription: text("unique_description").notNull(),
  experience: text("experience"),
  instagram: text("instagram"),
  twitter: text("twitter"),
  facebook: text("facebook"),
  
  // Quality & welfare (food)
  qualityStandards: text("quality_standards").array().notNull().default(sql`ARRAY[]::text[]`),
  
  // Logistics (food)
  powerRequirements: text("power_requirements").notNull().default("0-500w"),
  gasUsage: text("gas_usage").notNull().default("no"),
  stallPreference: text("stall_preference").notNull().default("stall"),
  vehicleDimensions: text("vehicle_dimensions"),
  
  // Craft-specific fields
  marketingDescription: text("marketing_description"),
  handmadeStatus: text("handmade_status"), // 'yes' | 'no'
  handmadeByYou: text("handmade_by_you"), // 'yes' | 'no'
  designedByYou: text("designed_by_you"), // 'yes' | 'no'
  manufacturedParts: text("manufactured_parts"),
  manufacturerDetails: text("manufacturer_details"),
  ethicalSourcing: text("ethical_sourcing"), // 'yes' | 'no'
  ethicalSourcingDetails: text("ethical_sourcing_details"),
  craftCategories: text("craft_categories").array().notNull().default(sql`ARRAY[]::text[]`),
  craftCategoryOther: text("craft_category_other"),
  boothPhotoUrl: text("booth_photo_url"),
  workImageUrl: text("work_image_url"),
  regulatoryCompliance: text("regulatory_compliance"), // 'yes' | 'no' | 'n/a'
  insuranceUploadUrl: text("insurance_upload_url"),
  insuranceCommitment: boolean("insurance_commitment").default(false),
  
  // Invoicing details
  invoiceName: text("invoice_name"),
  invoiceAddress: text("invoice_address"),
  invoiceCity: text("invoice_city"),
  invoiceCounty: text("invoice_county"),
  invoicePostcode: text("invoice_postcode"),

  // Contact details
  contactName: text("contact_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().unique(),
  
  // Other
  otherQuestions: text("other_questions"),
  
  // Tags (assigned by organiser during approval/save to repository)
  primaryTag: text("primary_tag"), // 'produce' | 'food' | 'crafts'
  subTags: text("sub_tags"), // JSON string of selected sub-category tags
  marketCategoryIds: text("market_category_ids").array().notNull().default(sql`ARRAY[]::text[]`),
  
  // Metadata
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("trader_applications_status_idx").on(table.status),
  index("trader_applications_email_idx").on(table.email),
  index("trader_applications_type_idx").on(table.applicationType),
]);

export const insertTraderApplicationSchema = createInsertSchema(traderApplications, {
  applicationType: z.enum(['food', 'craft']).optional(),
  companyName: z.string().min(1).max(200),
  proposedOffer: z.string().min(1).max(5000),
  website: z.string().max(2048),
  socialMedia: z.string().max(500),
  uniqueDescription: z.string().min(1).max(5000),
  experience: z.string().max(5000).optional(),
  contactName: z.string().min(1).max(200),
  phone: z.string().max(30),
  email: z.string().email().max(254),
  powerRequirements: z.string().max(50).optional(),
  gasUsage: z.string().max(10).optional(),
  stallPreference: z.string().max(50).optional(),
  vehicleDimensions: z.string().max(200).optional(),
  invoiceName: z.string().max(200).optional(),
  invoiceAddress: z.string().max(500).optional(),
  invoiceCity: z.string().max(200).optional(),
  invoiceCounty: z.string().max(200).optional(),
  invoicePostcode: z.string().max(20).optional(),
  tradingDates: z.string().max(200).optional(),
  primaryTag: z.string().max(100).optional(),
  subTags: z.string().max(2000).optional(),
  instagram: z.string().max(500).optional(),
  twitter: z.string().max(500).optional(),
  facebook: z.string().max(500).optional(),
  marketingDescription: z.string().max(5000).optional(),
  handmadeStatus: z.enum(['yes', 'no']).optional(),
  handmadeByYou: z.enum(['yes', 'no']).optional(),
  designedByYou: z.enum(['yes', 'no']).optional(),
  manufacturedParts: z.string().max(5000).optional(),
  manufacturerDetails: z.string().max(5000).optional(),
  ethicalSourcing: z.enum(['yes', 'no']).optional(),
  ethicalSourcingDetails: z.string().max(5000).optional(),
  craftCategoryOther: z.string().max(500).optional(),
  boothPhotoUrl: z.string().max(2048).optional(),
  workImageUrl: z.string().max(2048).optional(),
  regulatoryCompliance: z.enum(['yes', 'no', 'n/a']).optional(),
  insuranceUploadUrl: z.string().max(2048).optional(),
  otherQuestions: z.string().max(5000).optional(),
}).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  applicationType: true,
  selectedMarkets: true,
  tradingDates: true,
  tradingCommitmentConfirmed: true,
  experience: true,
  qualityStandards: true,
  powerRequirements: true,
  gasUsage: true,
  stallPreference: true,
  vehicleDimensions: true,
  invoiceName: true,
  invoiceAddress: true,
  invoiceCity: true,
  invoiceCounty: true,
  invoicePostcode: true,
  primaryTag: true,
  subTags: true,
  marketCategoryIds: true,
  instagram: true,
  twitter: true,
  facebook: true,
  marketingDescription: true,
  handmadeStatus: true,
  handmadeByYou: true,
  designedByYou: true,
  manufacturedParts: true,
  manufacturerDetails: true,
  ethicalSourcing: true,
  ethicalSourcingDetails: true,
  craftCategories: true,
  craftCategoryOther: true,
  boothPhotoUrl: true,
  workImageUrl: true,
  regulatoryCompliance: true,
  insuranceUploadUrl: true,
  insuranceCommitment: true,
  otherQuestions: true,
});

export type InsertTraderApplication = z.infer<typeof insertTraderApplicationSchema>;
export type TraderApplication = typeof traderApplications.$inferSelect;
export type TraderApplicationListItem = Pick<TraderApplication, 'id' | 'companyName' | 'email' | 'status' | 'createdAt'>;

export const applicationMessages = pgTable("application_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  applicationId: varchar("application_id").notNull().references(() => traderApplications.id, { onDelete: "cascade" }),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  content: text("content").notNull(),
  messageType: text("message_type").notNull().default("general"),
  sentAt: timestamp("sent_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("application_messages_application_id_idx").on(table.applicationId),
]);

export const insertApplicationMessageSchema = createInsertSchema(applicationMessages, {
  contactName: z.string().min(1).max(200),
  email: z.string().email().max(254),
  subject: z.string().min(1).max(500),
  content: z.string().min(1).max(10000),
  messageType: z.string().max(100),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertApplicationMessage = z.infer<typeof insertApplicationMessageSchema>;
export type ApplicationMessage = typeof applicationMessages.$inferSelect;

// Trader check-ins for market events
export const traderCheckIns = pgTable("trader_check_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  stallNumber: text("stall_number"),
  checkedInAt: timestamp("checked_in_at"),
  status: text("status").notNull().default("expected"), // 'expected' | 'checked-in' | 'no-show' | 'late'
  notes: text("notes"),
  checkInDate: text("check_in_date"),
}, (table) => [
  index("trader_check_ins_market_id_idx").on(table.marketId),
  index("trader_check_ins_trader_id_idx").on(table.traderId),
  index("trader_check_ins_market_date_idx").on(table.marketId, table.checkInDate),
  index("trader_check_ins_date_idx").on(table.checkInDate),
  uniqueIndex("trader_check_ins_market_trader_date_idx").on(table.marketId, table.traderId, table.checkInDate),
]);

export const insertTraderCheckInSchema = createInsertSchema(traderCheckIns, {
  stallNumber: z.string().max(50).optional(),
  status: z.string().max(50),
  notes: z.string().max(5000).optional(),
  checkedInAt: z.coerce.date().optional().nullable(),
  checkInDate: z.string().max(20),
}).omit({
  id: true,
});

export type InsertTraderCheckIn = z.infer<typeof insertTraderCheckInSchema>;
export type TraderCheckIn = typeof traderCheckIns.$inferSelect;

// Site diary entries (also used for incidents)
export const siteDiaryEntries = pgTable("site_diary_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  title: text("title"),
  category: text("category").notNull().default("general"),
  priority: text("priority").notNull().default("low"),
  content: text("content").notNull(),
  author: text("author"),
  severity: text("severity"),
  location: text("location"),
  resolved: boolean("resolved"),
  resolvedAt: timestamp("resolved_at"),
  photoUrl: text("photo_url"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("site_diary_entries_market_id_idx").on(table.marketId),
  index("site_diary_entries_market_created_idx").on(table.marketId, table.createdAt),
]);

export const insertSiteDiaryEntrySchema = createInsertSchema(siteDiaryEntries, {
  title: z.string().max(500).optional(),
  category: z.string().max(100),
  priority: z.string().max(50),
  content: z.string().min(1).max(10000),
  author: z.string().max(200).optional(),
  severity: z.string().max(50).optional().nullable(),
  location: z.string().max(500).optional().nullable(),
  resolved: z.boolean().optional().nullable(),
  photoUrl: z.string().max(2000).optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  resolvedAt: true,
});

export type InsertSiteDiaryEntry = z.infer<typeof insertSiteDiaryEntrySchema>;
export type SiteDiaryEntry = typeof siteDiaryEntries.$inferSelect;

// Market photos
export const marketPhotos = pgTable("market_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  category: text("category").notNull().default("general"), // 'setup' | 'busy' | 'packdown' | 'incident' | 'general'
  caption: text("caption"),
  url: text("url").notNull(),
  takenAt: timestamp("taken_at").notNull().defaultNow(),
}, (table) => [
  index("market_photos_market_id_idx").on(table.marketId),
]);

export const insertMarketPhotoSchema = createInsertSchema(marketPhotos, {
  category: z.string().max(100),
  caption: z.string().max(1000).optional(),
  url: z.string().max(2048),
}).omit({
  id: true,
  takenAt: true,
});

export type InsertMarketPhoto = z.infer<typeof insertMarketPhotoSchema>;
export type MarketPhoto = typeof marketPhotos.$inferSelect;

// Market checklists (opening/closing)
export const marketChecklists = pgTable("market_checklists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'opening' | 'closing' | 'packdown'
  checkDate: text("checklist_date"), // YYYY-MM-DD — nullable for legacy rows
  items: text("items").notNull().default("[]"), // JSON array of checklist items with status
  completedAt: timestamp("completed_at"),
  completedBy: text("completed_by"),
  startedAt: timestamp("started_at"),
  startedBy: text("started_by"),
}, (table) => [
  index("market_checklists_market_id_idx").on(table.marketId),
  uniqueIndex("market_checklists_market_date_idx").on(table.marketId, table.type, table.checkDate),
]);

export const insertMarketChecklistSchema = createInsertSchema(marketChecklists, {
  type: z.string().max(50),
  checkDate: z.string().max(10).optional().nullable(),
  items: z.string().max(50000),
  completedBy: z.string().max(200).optional(),
  completedAt: z.coerce.date().optional(),
  startedBy: z.string().max(200).optional(),
  startedAt: z.coerce.date().optional(),
}).omit({
  id: true,
});

export type InsertMarketChecklist = z.infer<typeof insertMarketChecklistSchema>;
export type MarketChecklist = typeof marketChecklists.$inferSelect;

// Daily summaries (completed reports linked to events)
export const dailySummaries = pgTable("daily_summaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  summaryDate: text("summary_date"),
  
  // Attendance summary
  totalTraders: integer("total_traders").notNull().default(0),
  tradersCheckedIn: integer("traders_checked_in").notNull().default(0),
  tradersNoShow: integer("traders_no_show").notNull().default(0),
  
  // Operations
  openingChecklistComplete: boolean("opening_checklist_complete").notNull().default(false),
  closingChecklistComplete: boolean("closing_checklist_complete").notNull().default(false),
  packdownChecklistComplete: boolean("packdown_checklist_complete").notNull().default(false),
  openingTime: text("opening_time"),
  closingTime: text("closing_time"),
  
  // Counts
  incidentCount: integer("incident_count").notNull().default(0),
  photoCount: integer("photo_count").notNull().default(0),
  diaryEntryCount: integer("diary_entry_count").notNull().default(0),
  bombCheckCount: integer("bomb_check_count").notNull().default(0),
  
  // Weather
  weatherConditions: text("weather_conditions"),
  temperature: text("temperature"),
  
  // Notes
  highlights: text("highlights"), // JSON array of highlight strings
  issues: text("issues"), // JSON array of issue strings
  managerNotes: text("manager_notes"),
  
  // Metadata
  submittedBy: text("submitted_by"),
  submittedAt: timestamp("submitted_at").notNull().defaultNow(),
}, (table) => [
  index("daily_summaries_market_id_idx").on(table.marketId),
  index("daily_summaries_summary_date_idx").on(table.summaryDate),
]);

export const insertDailySummarySchema = createInsertSchema(dailySummaries, {
  openingTime: z.string().max(20).nullable().optional(),
  closingTime: z.string().max(20).nullable().optional(),
  weatherConditions: z.string().max(200).nullable().optional(),
  temperature: z.string().max(50).nullable().optional(),
  highlights: z.string().max(10000).nullable().optional(),
  issues: z.string().max(10000).nullable().optional(),
  managerNotes: z.string().max(10000).nullable().optional(),
  submittedBy: z.string().max(200).nullable().optional(),
  summaryDate: z.string().max(20).nullable().optional(),
}).omit({
  id: true,
  submittedAt: true,
});

export type InsertDailySummary = z.infer<typeof insertDailySummarySchema>;
export type DailySummary = typeof dailySummaries.$inferSelect;

// Organiser notifications table (notifications for organisers from traders/system)
export const organiserNotifications = pgTable("organiser_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().default("message"), // 'message' | 'application' | 'document' | 'system'
  title: text("title").notNull(),
  content: text("content").notNull(),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "cascade" }),
  traderName: text("trader_name"),
  relatedId: varchar("related_id"), // ID of related entity (application, document, etc.)
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("organiser_notifications_trader_id_idx").on(table.traderId),
  index("organiser_notifications_created_at_idx").on(table.createdAt),
]);

export const insertOrganiserNotificationSchema = createInsertSchema(organiserNotifications, {
  type: z.string().max(100),
  title: z.string().min(1).max(500),
  content: z.string().min(1).max(5000),
  traderName: z.string().max(200).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertOrganiserNotification = z.infer<typeof insertOrganiserNotificationSchema>;
export type OrganiserNotification = typeof organiserNotifications.$inferSelect;
export type OrganiserNotificationWithRead = OrganiserNotification & {
  isRead: boolean;
  readAt: Date | null;
};

export const organiserNotificationRecipients = pgTable("organiser_notification_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  notificationId: varchar("notification_id").notNull().references(() => organiserNotifications.id, { onDelete: "cascade" }),
  staffMemberId: varchar("staff_member_id").notNull().references(() => staffMembers.id, { onDelete: "cascade" }),
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("organiser_notif_recipients_notif_staff_uidx").on(table.notificationId, table.staffMemberId),
  index("organiser_notif_recipients_staff_unread_idx").on(table.staffMemberId, table.isRead),
]);

export type OrganiserNotificationRecipient = typeof organiserNotificationRecipients.$inferSelect;
export type InsertOrganiserNotificationRecipient = typeof organiserNotificationRecipients.$inferInsert;

export const organiserNotificationsRelations = relations(organiserNotifications, ({ one, many }) => ({
  trader: one(traders, {
    fields: [organiserNotifications.traderId],
    references: [traders.id],
  }),
  recipients: many(organiserNotificationRecipients),
}));

export const organiserNotificationRecipientsRelations = relations(organiserNotificationRecipients, ({ one }) => ({
  notification: one(organiserNotifications, {
    fields: [organiserNotificationRecipients.notificationId],
    references: [organiserNotifications.id],
  }),
  staffMember: one(staffMembers, {
    fields: [organiserNotificationRecipients.staffMemberId],
    references: [staffMembers.id],
  }),
}));

// Trader Notifications table - notifications for traders
export const traderNotifications = pgTable("trader_notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("message"), // 'message' | 'document_approved' | 'document_rejected' | 'market_accepted' | 'market_rejected' | 'system'
  title: text("title").notNull(),
  content: text("content").notNull(),
  relatedId: varchar("related_id"), // ID of related entity (document, market, etc.)
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trader_notifications_trader_id_idx").on(table.traderId),
]);

export const insertTraderNotificationSchema = createInsertSchema(traderNotifications, {
  type: z.string().max(100),
  title: z.string().min(1).max(500),
  content: z.string().min(1).max(5000),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderNotification = z.infer<typeof insertTraderNotificationSchema>;
export type TraderNotification = typeof traderNotifications.$inferSelect;

export const traderNotificationsRelations = relations(traderNotifications, ({ one }) => ({
  trader: one(traders, {
    fields: [traderNotifications.traderId],
    references: [traders.id],
  }),
}));

// Trader Interest Requests table - tracks when traders register interest in markets
export const traderInterestRequests = pgTable("trader_interest_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // 'pending' | 'accepted' | 'rejected'
  traderMessage: text("trader_message"), // Optional message from trader when registering interest
  organiserResponse: text("organiser_response"), // Response message from organiser
  assignedStallNumber: text("assigned_stall_number"), // Stall number assigned when accepted
  createdAt: timestamp("created_at").notNull().defaultNow(),
  respondedAt: timestamp("responded_at"),
}, (table) => [
  index("interest_requests_trader_id_idx").on(table.traderId),
  index("interest_requests_market_id_idx").on(table.marketId),
  index("interest_requests_status_idx").on(table.status),
]);

export const insertTraderInterestRequestSchema = createInsertSchema(traderInterestRequests, {
  traderMessage: z.string().max(2000).optional(),
  organiserResponse: z.string().max(2000).optional(),
  assignedStallNumber: z.string().max(50).optional(),
  status: z.string().max(50),
}).omit({
  id: true,
  createdAt: true,
  respondedAt: true,
});

export type InsertTraderInterestRequest = z.infer<typeof insertTraderInterestRequestSchema>;
export type TraderInterestRequest = typeof traderInterestRequests.$inferSelect;

export const traderInterestRequestsRelations = relations(traderInterestRequests, ({ one }) => ({
  trader: one(traders, {
    fields: [traderInterestRequests.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderInterestRequests.marketId],
    references: [markets.id],
  }),
}));

// Trader Staff Members table
export const traderStaff = pgTable("trader_staff", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  role: text("role"), // e.g., 'Manager', 'Server', 'Cook'
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("trader_staff_trader_id_idx").on(table.traderId),
]);

export const insertTraderStaffSchema = createInsertSchema(traderStaff, {
  name: z.string().min(1).max(200),
  email: z.string().email().max(254).optional(),
  phone: z.string().max(30).optional(),
  role: z.string().max(100).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTraderStaff = z.infer<typeof insertTraderStaffSchema>;
export type TraderStaff = typeof traderStaff.$inferSelect;

// Staff Inductions per market category
export const staffInductions = pgTable("staff_inductions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  staffId: varchar("staff_id").notNull().references(() => traderStaff.id),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id),
  status: text("status").notNull().default("not_started"), // 'not_started' | 'in_progress' | 'completed'
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("staff_inductions_staff_id_idx").on(table.staffId),
  index("staff_inductions_category_id_idx").on(table.categoryId),
]);

export const insertStaffInductionSchema = createInsertSchema(staffInductions, {
  status: z.string().max(50),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  completedAt: true,
});

export type InsertStaffInduction = z.infer<typeof insertStaffInductionSchema>;
export type StaffInduction = typeof staffInductions.$inferSelect;

export const traderStaffRelations = relations(traderStaff, ({ one, many }) => ({
  trader: one(traders, {
    fields: [traderStaff.traderId],
    references: [traders.id],
  }),
  inductions: many(staffInductions),
}));

export const staffInductionsRelations = relations(staffInductions, ({ one }) => ({
  staff: one(traderStaff, {
    fields: [staffInductions.staffId],
    references: [traderStaff.id],
  }),
  category: one(marketCategories, {
    fields: [staffInductions.categoryId],
    references: [marketCategories.id],
  }),
}));

// Market Broadcast Messages - messages sent by market managers to traders
export const marketBroadcasts = pgTable("market_broadcasts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  recipientGroup: text("recipient_group").notNull().default("all"), // 'all' | 'checked-in' | 'food' | 'retail' | section IDs
  recipientCount: integer("recipient_count").notNull().default(0),
  channel: text("channel").notNull().default("all"), // 'all' | 'sms' | 'push' | 'whatsapp'
  urgency: text("urgency").notNull().default("normal"), // 'normal' | 'urgent' | 'emergency'
  status: text("status").notNull().default("sent"), // 'sent' | 'delivered' | 'failed'
  sentAt: timestamp("sent_at").notNull().defaultNow(),
}, (table) => [
  index("market_broadcasts_market_id_idx").on(table.marketId),
]);

export const insertMarketBroadcastSchema = createInsertSchema(marketBroadcasts, {
  message: z.string().min(1).max(5000),
  recipientGroup: z.string().max(100),
  channel: z.string().max(50),
  urgency: z.string().max(50),
  status: z.string().max(50),
}).omit({
  id: true,
  sentAt: true,
});

export type InsertMarketBroadcast = z.infer<typeof insertMarketBroadcastSchema>;
export type MarketBroadcast = typeof marketBroadcasts.$inferSelect;

export const marketBroadcastsRelations = relations(marketBroadcasts, ({ one }) => ({
  market: one(markets, {
    fields: [marketBroadcasts.marketId],
    references: [markets.id],
  }),
}));

// Trader Notes table - internal notes about traders from organisers and market managers
export const traderNotes = pgTable("trader_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default("organiser"), // 'organiser' | 'market_manager'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trader_notes_trader_id_idx").on(table.traderId),
]);

export const insertTraderNoteSchema = createInsertSchema(traderNotes, {
  authorName: z.string().min(1).max(200),
  authorRole: z.string().max(50),
  content: z.string().min(1).max(5000),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderNote = z.infer<typeof insertTraderNoteSchema>;
export type TraderNote = typeof traderNotes.$inferSelect;

export const traderNotesRelations = relations(traderNotes, ({ one }) => ({
  trader: one(traders, {
    fields: [traderNotes.traderId],
    references: [traders.id],
  }),
}));

export const traderIssuePhotos = pgTable("trader_issue_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  traderNoteId: varchar("trader_note_id").references(() => traderNotes.id, { onDelete: "cascade" }),
  scorecardNoteId: varchar("scorecard_note_id").references(() => scorecardNotes.id, { onDelete: "cascade" }),
  fileUrl: text("file_url").notNull(),
  fileName: text("file_name").notNull(),
  caption: text("caption"),
  uploadedBy: text("uploaded_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("trader_issue_photos_trader_id_idx").on(table.traderId),
  index("trader_issue_photos_trader_note_id_idx").on(table.traderNoteId),
  index("trader_issue_photos_scorecard_note_id_idx").on(table.scorecardNoteId),
]);

export const insertTraderIssuePhotoSchema = createInsertSchema(traderIssuePhotos, {
  fileUrl: z.string().min(1),
  fileName: z.string().min(1).max(500),
  caption: z.string().max(1000).optional().nullable(),
  uploadedBy: z.string().min(1).max(200),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertTraderIssuePhoto = z.infer<typeof insertTraderIssuePhotoSchema>;
export type TraderIssuePhoto = typeof traderIssuePhotos.$inferSelect;

// Conversation Threads - two-way messaging between traders and organisers
export const conversationThreads = pgTable("conversation_threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  lastMessageAt: timestamp("last_message_at").notNull().defaultNow(),
  traderUnreadCount: integer("trader_unread_count").notNull().default(0),
  organiserUnreadCount: integer("organiser_unread_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("conversation_threads_trader_id_idx").on(table.traderId),
]);

export const insertConversationThreadSchema = createInsertSchema(conversationThreads, {
  subject: z.string().min(1).max(500),
}).omit({
  id: true,
  lastMessageAt: true,
  traderUnreadCount: true,
  organiserUnreadCount: true,
  createdAt: true,
});

export type InsertConversationThread = z.infer<typeof insertConversationThreadSchema>;
export type ConversationThread = typeof conversationThreads.$inferSelect;

// Conversation Messages - individual messages within a thread
export const conversationMessages = pgTable("conversation_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").notNull().references(() => conversationThreads.id, { onDelete: "cascade" }),
  senderType: text("sender_type").notNull(), // 'trader' | 'organiser'
  senderName: text("sender_name"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("conversation_messages_thread_id_idx").on(table.threadId),
  index("conversation_messages_thread_created_idx").on(table.threadId, table.createdAt),
]);

export const insertConversationMessageSchema = createInsertSchema(conversationMessages, {
  senderType: z.string().max(50),
  senderName: z.string().max(200).nullish(),
  content: z.string().min(1).max(10000),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertConversationMessage = z.infer<typeof insertConversationMessageSchema>;
export type ConversationMessage = typeof conversationMessages.$inferSelect;

export const conversationThreadsRelations = relations(conversationThreads, ({ one, many }) => ({
  trader: one(traders, {
    fields: [conversationThreads.traderId],
    references: [traders.id],
  }),
  messages: many(conversationMessages),
}));

export const conversationMessagesRelations = relations(conversationMessages, ({ one }) => ({
  thread: one(conversationThreads, {
    fields: [conversationMessages.threadId],
    references: [conversationThreads.id],
  }),
}));

// Organisation Staff Members table (organisers and market managers)
export const staffMembers = pgTable("staff_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  address: text("address"),
  nextOfKinName: text("next_of_kin_name"),
  nextOfKinPhone: text("next_of_kin_phone"),
  nextOfKinRelation: text("next_of_kin_relation"),
  role: text("role").notNull().default("market_manager"), // 'market_manager' | 'organiser'
  canApproveDocuments: boolean("can_approve_documents").notNull().default(false),
  canManageWaitlist: boolean("can_manage_waitlist").notNull().default(false),
  canManageMarkets: boolean("can_manage_markets").notNull().default(false),
  inviteToken: text("invite_token").unique(),
  encryptedInviteToken: text("encrypted_invite_token"),
  inviteExpiresAt: timestamp("invite_expires_at"),
  inviteStatus: text("invite_status").notNull().default("pending"), // 'pending' | 'accepted'
  profileCompleted: boolean("profile_completed").notNull().default(false),
  auth0UserId: text("auth0_user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("staff_members_email_idx").on(table.email),
  index("staff_members_auth0_user_id_idx").on(table.auth0UserId),
  index("staff_members_invite_token_idx").on(table.inviteToken),
]);

export const insertStaffMemberSchema = createInsertSchema(staffMembers, {
  name: z.string().min(1).max(200),
  email: z.string().email().max(254),
  phone: z.string().max(30).optional(),
  address: z.string().max(500).optional(),
  nextOfKinName: z.string().max(200).optional(),
  nextOfKinPhone: z.string().max(30).optional(),
  nextOfKinRelation: z.string().max(100).optional(),
  role: z.string().max(50).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial({
  phone: true,
  address: true,
  nextOfKinName: true,
  nextOfKinPhone: true,
  nextOfKinRelation: true,
  role: true,
  canApproveDocuments: true,
  canManageWaitlist: true,
  canManageMarkets: true,
  inviteStatus: true,
  inviteExpiresAt: true,
  profileCompleted: true,
  auth0UserId: true,
});

export type InsertStaffMember = z.infer<typeof insertStaffMemberSchema>;
export type StaffMember = typeof staffMembers.$inferSelect;

// Activity logs table
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  actionType: text("action_type").notNull(),
  description: text("description").notNull(),
  actorType: text("actor_type").notNull().default("organiser"),
  actorName: text("actor_name"),
  targetType: text("target_type"),
  targetId: text("target_id"),
  targetName: text("target_name"),
  metadata: text("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("activity_logs_created_at_idx").on(table.createdAt),
]);

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;

// Scorecard feedback table (ratings from market managers and organisers)
export const scorecardFeedback = pgTable("scorecard_feedback", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  marketId: varchar("market_id").references(() => markets.id, { onDelete: "set null" }),
  submittedBy: text("submitted_by").notNull(), // name of the person
  submitterRole: text("submitter_role").notNull().default("market_manager"), // 'market_manager' | 'organiser'
  attitudeRating: integer("attitude_rating"), // 1-5
  presentationRating: integer("presentation_rating"), // 1-5
  rulesRating: integer("rules_rating"), // 1-5
  overallQualityRating: integer("overall_quality_rating"), // 1-5
  produceRating: integer("produce_rating"), // 1-5
  comment: text("comment"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("scorecard_feedback_trader_id_idx").on(table.traderId),
  index("scorecard_feedback_market_id_idx").on(table.marketId),
  index("scorecard_feedback_trader_market_idx").on(table.traderId, table.marketId),
]);

export const insertScorecardFeedbackSchema = createInsertSchema(scorecardFeedback, {
  submittedBy: z.string().min(1).max(200),
  submitterRole: z.string().max(50),
  comment: z.string().max(5000).optional(),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertScorecardFeedback = z.infer<typeof insertScorecardFeedbackSchema>;
export type ScorecardFeedback = typeof scorecardFeedback.$inferSelect;

// Scorecard notes table (organiser-only notes/flags on traders)
export const scorecardNotes = pgTable("scorecard_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  noteType: text("note_type").notNull().default("general"), // 'general' | 'positive' | 'warning' | 'complaint'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("scorecard_notes_trader_id_idx").on(table.traderId),
]);

export const insertScorecardNoteSchema = createInsertSchema(scorecardNotes, {
  authorName: z.string().min(1).max(200),
  noteType: z.string().max(50),
  content: z.string().min(1).max(5000),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertScorecardNote = z.infer<typeof insertScorecardNoteSchema>;
export type ScorecardNote = typeof scorecardNotes.$inferSelect;

export const scorecardFeedbackRelations = relations(scorecardFeedback, ({ one }) => ({
  trader: one(traders, {
    fields: [scorecardFeedback.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [scorecardFeedback.marketId],
    references: [markets.id],
  }),
}));

export const scorecardNotesRelations = relations(scorecardNotes, ({ one }) => ({
  trader: one(traders, {
    fields: [scorecardNotes.traderId],
    references: [traders.id],
  }),
}));

// Trader checks (market manager compliance checklist)
export const traderChecks = pgTable("trader_checks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  checkDate: date("check_date").notNull(),
  status: text("status").notNull().default("draft"), // 'draft' | 'submitted'
  checkType: text("check_type").notNull().default("full"), // 'full' | 'visual'
  checkItems: jsonb("check_items").notNull().default(sql`'[]'::jsonb`),
  visualCheckNotes: text("visual_check_notes"),
  submittedAt: timestamp("submitted_at"),
  submittedBy: text("submitted_by"),
}, (table) => [
  index("trader_checks_market_id_idx").on(table.marketId),
  index("trader_checks_trader_id_idx").on(table.traderId),
  uniqueIndex("trader_checks_market_trader_date_idx").on(table.marketId, table.traderId, table.checkDate),
]);

export const traderCheckItemSchema = z.object({
  checkId: z.string(),
  category: z.string(),
  label: z.string(),
  response: z.enum(["yes", "no", "na"]).nullable(),
  notes: z.string().default(""),
});

export const insertTraderCheckSchema = createInsertSchema(traderChecks, {
  status: z.enum(["draft", "submitted"]),
  checkType: z.enum(["full", "visual"]).default("full"),
  checkItems: z.array(traderCheckItemSchema),
  visualCheckNotes: z.string().max(5000).optional(),
  submittedBy: z.string().max(200).optional(),
}).omit({
  id: true,
});

export type InsertTraderCheck = z.infer<typeof insertTraderCheckSchema>;
export type TraderCheck = typeof traderChecks.$inferSelect;

export const traderChecksRelations = relations(traderChecks, ({ one }) => ({
  trader: one(traders, {
    fields: [traderChecks.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderChecks.marketId],
    references: [markets.id],
  }),
}));

// Shift sign-ins (market manager & security staff sign-in/out tracking)
export const shiftSignIns = pgTable("shift_sign_ins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  personName: text("person_name").notNull(),
  role: text("role").notNull(),
  signInTime: text("sign_in_time").notNull(),
  signOutTime: text("sign_out_time"),
  signedInBy: text("signed_in_by").notNull(),
  signInDate: text("sign_in_date").notNull().default(sql`CURRENT_DATE`),
  lateNotes: text("late_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("shift_sign_ins_market_id_idx").on(table.marketId),
]);

export const insertShiftSignInSchema = createInsertSchema(shiftSignIns, {
  personName: z.string().min(1).max(200),
  role: z.string().min(1).max(100),
  signInTime: z.string().min(1).max(10),
  signedInBy: z.string().max(200),
  signInDate: z.string().max(20).optional(),
  lateNotes: z.string().max(2000).optional(),
}).omit({
  id: true,
  signOutTime: true,
  createdAt: true,
});

export type InsertShiftSignIn = z.infer<typeof insertShiftSignInSchema>;
export type ShiftSignIn = typeof shiftSignIns.$inferSelect;

export const shiftSignInsRelations = relations(shiftSignIns, ({ one }) => ({
  market: one(markets, {
    fields: [shiftSignIns.marketId],
    references: [markets.id],
  }),
}));

// Trader check issues (multi-day issue tracking for market managers)
export const traderCheckIssues = pgTable("trader_check_issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  traderId: varchar("trader_id").notNull().references(() => traders.id, { onDelete: "cascade" }),
  checkItemId: text("check_item_id").notNull(),
  category: text("category").notNull(),
  label: text("label").notNull(),
  status: text("status").notNull().default("open"), // 'open' | 'resolved' | 'escalated'
  flaggedDate: date("flagged_date").notNull(),
  flaggedNotes: text("flagged_notes"),
  resolvedDate: date("resolved_date"),
  resolvedBy: text("resolved_by"),
  resolutionNotes: text("resolution_notes"),
  escalationNotes: text("escalation_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("trader_check_issues_market_id_idx").on(table.marketId),
  index("trader_check_issues_trader_id_idx").on(table.traderId),
  index("trader_check_issues_status_idx").on(table.status),
  index("trader_check_issues_flagged_date_idx").on(table.flaggedDate),
]);

export const insertTraderCheckIssueSchema = createInsertSchema(traderCheckIssues, {
  status: z.string().max(50),
  category: z.string().max(200),
  label: z.string().max(1000),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertTraderCheckIssue = z.infer<typeof insertTraderCheckIssueSchema>;
export type TraderCheckIssue = typeof traderCheckIssues.$inferSelect;

export const traderCheckIssuesRelations = relations(traderCheckIssues, ({ one }) => ({
  trader: one(traders, {
    fields: [traderCheckIssues.traderId],
    references: [traders.id],
  }),
  market: one(markets, {
    fields: [traderCheckIssues.marketId],
    references: [markets.id],
  }),
}));

// Push subscriptions table - stores Web Push API subscriptions for traders and staff
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "cascade" }),
  staffMemberId: varchar("staff_member_id").references(() => staffMembers.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("push_subscriptions_trader_id_idx").on(table.traderId),
  index("push_subscriptions_staff_member_id_idx").on(table.staffMemberId),
  index("push_subscriptions_endpoint_idx").on(table.endpoint),
]);

export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions, {
  endpoint: z.string().min(1).max(2000),
  p256dh: z.string().min(1).max(500),
  auth: z.string().min(1).max(500),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;
export type PushSubscription = typeof pushSubscriptions.$inferSelect;

// Native device push tokens (Capacitor mobile app — APNs / FCM).
// Web push uses `pushSubscriptions` above; this is the native equivalent.
export const devicePushTokens = pgTable("device_push_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  traderId: varchar("trader_id").references(() => traders.id, { onDelete: "cascade" }),
  staffMemberId: varchar("staff_member_id").references(() => staffMembers.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  platform: text("platform").notNull(), // 'ios' | 'android'
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("device_push_tokens_trader_id_idx").on(table.traderId),
  index("device_push_tokens_staff_member_id_idx").on(table.staffMemberId),
  index("device_push_tokens_token_idx").on(table.token),
]);

export const insertDevicePushTokenSchema = createInsertSchema(devicePushTokens, {
  token: z.string().min(1).max(4096),
  platform: z.enum(['ios', 'android']),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertDevicePushToken = z.infer<typeof insertDevicePushTokenSchema>;
export type DevicePushToken = typeof devicePushTokens.$inferSelect;

// Calendar events table (non-market events added by organisers)
export const calendarEvents = pgTable("calendar_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  visibility: text("visibility").notNull().default("everyone"),
  recurrenceType: text("recurrence_type").notNull().default("none"),
  recurrenceEndDate: text("recurrence_end_date"),
  parentEventId: varchar("parent_event_id").references((): AnyPgColumn => calendarEvents.id, { onDelete: "cascade" }),
  excludedDates: text("excluded_dates").array().notNull().default(sql`ARRAY[]::text[]`),
  createdBy: varchar("created_by").references(() => staffMembers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("calendar_events_start_date_idx").on(table.startDate),
  index("calendar_events_visibility_idx").on(table.visibility),
  index("calendar_events_parent_event_id_idx").on(table.parentEventId),
]);

export const insertCalendarEventSchema = createInsertSchema(calendarEvents, {
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  startDate: z.string().max(50),
  endDate: z.string().max(50),
  visibility: z.enum(["organisers_only", "everyone"]),
  recurrenceType: z.enum(["none", "weekly", "fortnightly", "monthly"]),
  recurrenceEndDate: z.string().max(50).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  excludedDates: true,
});

export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;
export type CalendarEvent = typeof calendarEvents.$inferSelect;

// Password reset tokens
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  token: text("token").unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("password_reset_tokens_token_idx").on(table.token),
  index("password_reset_tokens_email_idx").on(table.email),
]);

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;

export const authTokens = pgTable("auth_tokens", {
  token: varchar("token", { length: 64 }).primaryKey(),
  sessionId: varchar("session_id").notNull(),
  userAgent: varchar("user_agent").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export type AuthToken = typeof authTokens.$inferSelect;

export const sessionTable = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire", { precision: 6 }).notNull(),
}, (table) => [
  index("IDX_session_expire").on(table.expire),
]);

export const migrations = pgTable("_migrations", {
  name: text("name").primaryKey(),
  executedAt: timestamp("executed_at").notNull().defaultNow(),
});

// H&S Checklist Template
export const hsChecklistTemplate = pgTable("hs_checklist_template", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").references(() => marketCategories.id, { onDelete: "cascade" }),
  template: jsonb("template").notNull().$type<{ category: string; items: string[] }[]>(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  updatedBy: text("updated_by"),
}, (table) => [
  index("hs_checklist_template_category_id_idx").on(table.categoryId),
]);

export const insertHsChecklistTemplateSchema = createInsertSchema(hsChecklistTemplate, {
  updatedBy: z.string().max(200).optional(),
}).omit({
  id: true,
  updatedAt: true,
});

export type InsertHsChecklistTemplate = z.infer<typeof insertHsChecklistTemplateSchema>;
export type HsChecklistTemplate = typeof hsChecklistTemplate.$inferSelect;

// Site Checks Template (Opening & Closing)
export const siteChecksTemplate = pgTable("site_checks_template", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").references(() => marketCategories.id, { onDelete: "cascade" }),
  openingTemplate: jsonb("opening_template").notNull().$type<{ category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[]>(),
  closingTemplate: jsonb("closing_template").notNull().$type<{ category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[]>(),
  packdownTemplate: jsonb("packdown_template").$type<{ category: string; items: { id: string; label: string; requiresNote?: boolean }[] }[]>(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  updatedBy: text("updated_by"),
}, (table) => [
  index("site_checks_template_category_id_idx").on(table.categoryId),
]);

export const insertSiteChecksTemplateSchema = createInsertSchema(siteChecksTemplate, {
  updatedBy: z.string().max(200).optional(),
}).omit({
  id: true,
  updatedAt: true,
});

export type InsertSiteChecksTemplate = z.infer<typeof insertSiteChecksTemplateSchema>;
export type SiteChecksTemplate = typeof siteChecksTemplate.$inferSelect;

// Hourly bomb checks table
export const bombChecks = pgTable("bomb_checks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => markets.id, { onDelete: "cascade" }),
  checkDate: date("check_date").notNull(),
  checkHour: text("check_hour").notNull(),
  checkedBy: text("checked_by"),
  checkedAt: timestamp("checked_at").notNull().defaultNow(),
  note: text("note"),
}, (table) => [
  index("bomb_checks_market_id_idx").on(table.marketId),
  uniqueIndex("bomb_checks_market_date_hour_idx").on(table.marketId, table.checkDate, table.checkHour),
]);

export const insertBombCheckSchema = createInsertSchema(bombChecks, {
  checkDate: z.string().max(20),
  checkHour: z.string().max(10),
  checkedBy: z.string().max(200).optional(),
  note: z.string().max(2000).optional(),
}).omit({
  id: true,
  checkedAt: true,
});

export type InsertBombCheck = z.infer<typeof insertBombCheckSchema>;
export type BombCheck = typeof bombChecks.$inferSelect;

// Equipment tracking table (per market category)
export const equipment = pgTable("equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status").notNull().default("yes"), // 'yes' | 'missing' | 'broken'
  notes: text("notes"),
  sortOrder: integer("sort_order").notNull().default(0),
}, (table) => [
  index("equipment_market_id_idx").on(table.marketId),
]);

export const insertEquipmentSchema = createInsertSchema(equipment, {
  name: z.string().min(1).max(200),
  status: z.enum(["yes", "missing", "broken"]).default("yes"),
  notes: z.string().max(2000).optional(),
}).omit({
  id: true,
});

export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type Equipment = typeof equipment.$inferSelect;

// Gear supply requests table (per market category)
export const gearRequests = pgTable("gear_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  marketId: varchar("market_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  itemName: text("item_name").notNull(),
  notes: text("notes"),
  status: text("status").notNull().default("pending"), // 'pending' | 'fulfilled'
  requestedBy: varchar("requested_by").references(() => staffMembers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  fulfilledAt: timestamp("fulfilled_at"),
}, (table) => [
  index("gear_requests_market_id_idx").on(table.marketId),
  index("gear_requests_market_created_idx").on(table.marketId, table.createdAt),
]);

export const insertGearRequestSchema = createInsertSchema(gearRequests, {
  itemName: z.string().min(1).max(200),
  notes: z.string().max(2000).optional(),
  status: z.enum(["pending", "fulfilled"]).optional().default("pending"),
}).omit({
  id: true,
  createdAt: true,
  fulfilledAt: true,
});

export type InsertGearRequest = z.infer<typeof insertGearRequestSchema>;
export type GearRequest = typeof gearRequests.$inferSelect;

// Security audit log table
export const securityAuditLogs = pgTable("security_audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventType: text("event_type").notNull(),
  userId: text("user_id"),
  userRole: text("user_role"),
  ipAddress: text("ip_address"),
  details: text("details"),
  resourceType: text("resource_type"),
  resourceId: text("resource_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("security_audit_logs_event_type_idx").on(table.eventType),
  index("security_audit_logs_created_at_idx").on(table.createdAt),
  index("security_audit_logs_user_id_idx").on(table.userId),
]);

export const insertSecurityAuditLogSchema = createInsertSchema(securityAuditLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertSecurityAuditLog = z.infer<typeof insertSecurityAuditLogSchema>;
export type SecurityAuditLog = typeof securityAuditLogs.$inferSelect;

// Market Planner tables
export const marketPlannerDays = pgTable("market_planner_days", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  date: text("date").notNull(),
  externalEvents: text("external_events").default(""),
  marketEvents: text("market_events").default(""),
  notes1: text("notes1").default(""),
  notes2: text("notes2").default(""),
  notTrading: text("not_trading").default(""),
  ll1: text("ll1").default(""),
  ll2: text("ll2").default(""),
  customColumnData: jsonb("custom_column_data").$type<Record<string, string>>().default(sql`'{}'::jsonb`),
}, (table) => [
  index("market_planner_days_category_year_idx").on(table.categoryId, table.year),
  uniqueIndex("market_planner_days_category_date_idx").on(table.categoryId, table.date),
]);

export const insertMarketPlannerDaySchema = createInsertSchema(marketPlannerDays, {
  categoryId: z.string().min(1),
  year: z.number().int().min(2020).max(2050),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  externalEvents: z.string().max(2000).optional(),
  marketEvents: z.string().max(2000).optional(),
  notes1: z.string().max(2000).optional(),
  notes2: z.string().max(2000).optional(),
  notTrading: z.string().max(2000).optional(),
  ll1: z.string().max(2000).optional(),
  ll2: z.string().max(2000).optional(),
  customColumnData: z.record(z.string(), z.string().max(2000)).optional(),
}).omit({
  id: true,
});

export type InsertMarketPlannerDay = z.infer<typeof insertMarketPlannerDaySchema>;
export type MarketPlannerDay = typeof marketPlannerDays.$inferSelect;

export interface PlannerCustomColumn {
  id: string;
  name: string;
  position: number;
}

export const marketPlannerSettings = pgTable("market_planner_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  guestColumnCount: integer("guest_column_count").notNull().default(1),
  customColumns: jsonb("custom_columns").$type<PlannerCustomColumn[]>().default(sql`'[]'::jsonb`),
}, (table) => [
  uniqueIndex("market_planner_settings_category_idx").on(table.categoryId),
]);

export type MarketPlannerSettings = typeof marketPlannerSettings.$inferSelect;

export const marketPlannerNotes = pgTable("market_planner_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => marketCategories.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull().default(""),
  createdBy: text("created_by"),
  updatedBy: text("updated_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => [
  index("market_planner_notes_category_year_idx").on(table.categoryId, table.year),
]);

export const insertMarketPlannerNoteSchema = createInsertSchema(marketPlannerNotes, {
  categoryId: z.string().min(1),
  year: z.number().int().min(2020).max(2050),
  subject: z.string().min(1).max(500),
  body: z.string().max(10000).optional(),
  createdBy: z.string().max(200).optional(),
  updatedBy: z.string().max(200).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMarketPlannerNote = z.infer<typeof insertMarketPlannerNoteSchema>;
export type MarketPlannerNote = typeof marketPlannerNotes.$inferSelect;

// Re-export chat models for AI integration
export * from "./models/chat";
