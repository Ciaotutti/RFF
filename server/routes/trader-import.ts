import type { Express } from "express";
import { storage } from "../storage";
import { requireOrganiser } from "../auth";
import { z } from "zod";
import { sanitizeString, zodEmail, zodPhone, zodUUID } from "../validation";
import { hashToken, encryptToken } from "../utils/tokenHash";
import { sendTraderInviteEmail } from "../resend";
import { logActivity } from "./shared";
import multer from "multer";
import type { PrimaryTag } from "@shared/tagConstants";
import type { InsertTrader } from "@shared/schema";
import { extractEmails, extractPhones, restoreLeadingZeroForNumericPhone } from "../utils/traderImportParse";

function inferPrimaryTag(category: string): PrimaryTag | null {
  if (!category) return null;
  const lower = category.toLowerCase().trim();

  const exactMap: Record<string, PrimaryTag> = {
    produce: "produce",
    food: "food",
    "street food": "food",
    crafts: "crafts",
    craft: "crafts",
  };
  if (exactMap[lower]) return exactMap[lower];

  const produceKeywords = [
    "fruit", "veg", "meat", "poultry", "seafood", "fish", "dairy", "egg",
    "bakery", "bread", "grain", "drink", "juice", "coffee", "honey", "jam",
    "sauce", "spice", "pantry", "sweet", "dessert", "organic", "artisan",
    "grower", "producer", "alcohol", "beer", "wine", "spirits",
  ];
  const foodKeywords = [
    "burger", "sandwich", "bbq", "grill", "pizza", "flatbread", "taco",
    "wrap", "burrito", "noodle", "pasta", "rice", "curry", "salad",
    "vegan", "plant-based", "smoothie", "cocktail", "food truck",
    "pop-up", "street food", "kitchen", "catering",
  ];
  const craftsKeywords = [
    "art", "paint", "illustrat", "photo", "sculpt", "jewel", "resin",
    "bead", "metal", "clay", "textile", "weav", "knit", "crochet",
    "embroid", "quilt", "ceramic", "wood", "glass", "candle",
    "apparel", "leather", "hat", "bag", "bath", "body", "plant",
    "vintage", "handmade",
  ];

  const score = (keywords: string[]) =>
    keywords.filter((k) => lower.includes(k)).length;

  const scores: [PrimaryTag, number][] = [
    ["produce", score(produceKeywords)],
    ["food", score(foodKeywords)],
    ["crafts", score(craftsKeywords)],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  if (scores[0][1] > 0) return scores[0][0];

  return null;
}

const IMPORT_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

import path from "path";
import os from "os";
import fs from "fs";

const importTmpDir = path.join(os.tmpdir(), 'rff-imports');
if (!fs.existsSync(importTmpDir)) {
  fs.mkdirSync(importTmpDir, { recursive: true });
}

const importUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, importTmpDir),
    filename: (_req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `import-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = file.originalname.toLowerCase();
    if (!name.endsWith(".docx") && !name.endsWith(".xlsx")) {
      return cb(new Error("Only .docx and .xlsx files are supported for trader import."));
    }
    if (!IMPORT_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error("Invalid file MIME type. Only .docx and .xlsx MIME types are allowed."));
    }
    cb(null, true);
  },
});

interface ParsedTraderRow {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  stallSize: string;
  powerRequirements: string;
  description: string;
  extraEmails: string[];
  extraPhones: string[];
  extras: Record<string, string>;
  // Map of field name -> original raw value, for fields the parser couldn't
  // confidently interpret (e.g. malformed email, junk phone). The frontend
  // shows these in the preview as "needs review" and the import writes them
  // onto the trader record so they show up in the organiser views.
  needsReviewFields: Record<string, string>;
}

/**
 * Build a ParsedTraderRow from the mapped fields a single source row resolved
 * to. Uses the liberal email/phone parsers so messy values still produce a
 * trader (the bad value is preserved as needs-review).
 */
function buildParsedRow(
  mapped: Partial<Pick<ParsedTraderRow, "businessName" | "contactName" | "email" | "phone" | "category" | "stallSize" | "powerRequirements" | "description">>,
  extras: Record<string, string>,
): ParsedTraderRow | null {
  const rawEmail = mapped.email || "";
  const rawPhone = mapped.phone || "";
  const rawBusiness = (mapped.businessName || "").trim();
  const rawContact = (mapped.contactName || "").trim();
  const rawStallSize = (mapped.stallSize || "").trim();
  const rawPower = (mapped.powerRequirements || "").trim();
  const rawDescription = (mapped.description || "").trim();

  const emails = extractEmails(rawEmail);
  const phones = extractPhones(rawPhone);

  // Truly empty rows (no values in any column at all) are still dropped here
  // so a blank trailing row in a spreadsheet doesn't appear as "cannot
  // process". Anything with at least one non-empty value — including
  // category-only or junk rows — is kept and will be classified by the
  // server's prepare step so the organiser sees it in the preview/summary.
  const anyValue = rawBusiness || rawContact || rawEmail.trim() || rawPhone.trim() ||
    (mapped.category || "").trim() || rawStallSize || rawPower || rawDescription ||
    Object.values(extras).some(v => (v || "").trim());
  if (!anyValue) {
    return null;
  }

  const needsReviewFields: Record<string, string> = {};
  if (emails.needsReview) needsReviewFields.email = rawEmail.trim();
  if (phones.needsReview) needsReviewFields.phone = rawPhone.trim();

  return {
    businessName: rawBusiness,
    contactName: rawContact,
    email: emails.primary,
    phone: phones.primary,
    category: (mapped.category || "").trim(),
    stallSize: rawStallSize,
    powerRequirements: rawPower,
    description: rawDescription,
    extraEmails: emails.extras,
    extraPhones: phones.extras,
    extras,
    needsReviewFields,
  };
}

function normaliseKey(raw: string): string {
  return raw.toLowerCase().replace(/[\s_\-\/]+/g, "").replace(/[^a-z0-9]/g, "");
}

const KEY_MAP: Record<string, keyof ParsedTraderRow> = {
  businessname: "businessName",
  business: "businessName",
  tradername: "businessName",
  trader: "businessName",
  company: "businessName",
  companyname: "businessName",
  contactname: "contactName",
  contact: "contactName",
  name: "contactName",
  fullname: "contactName",
  ownername: "contactName",
  owner: "contactName",
  email: "email",
  emailaddress: "email",
  emailaddr: "email",
  contactemail: "email",
  phone: "phone",
  phonenumber: "phone",
  mobile: "phone",
  mobilenumber: "phone",
  telephone: "phone",
  tel: "phone",
  category: "category",
  type: "category",
  tradetype: "category",
  businesstype: "category",
  foodtype: "category",
  businessmodel: "category",
  model: "category",
  producertype: "category",
  stall: "stallSize",
  stallsize: "stallSize",
  pitchsize: "stallSize",
  standsize: "stallSize",
  space: "stallSize",
  power: "powerRequirements",
  powerrequirement: "powerRequirements",
  powerrequirements: "powerRequirements",
  electricity: "powerRequirements",
  kw: "powerRequirements",
  description: "description",
  productdescription: "description",
  descriptionofproduct: "description",
  descriptionofproductservice: "description",
  products: "description",
  productservice: "description",
  offering: "description",
};

function mapKey(raw: string): keyof ParsedTraderRow | null {
  const normalised = normaliseKey(raw);
  return KEY_MAP[normalised] || null;
}

interface ExtractResult {
  rows: ParsedTraderRow[];
  extraColumns: string[];
}

function extractRowsFromTable(rows: Array<string[]>): ExtractResult {
  if (rows.length < 2) return { rows: [], extraColumns: [] };

  const headers = rows[0].map(h => h.trim());
  const result: ParsedTraderRow[] = [];
  const extraColumnSet = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    if (cells.every(c => !c.trim())) continue;

    const mapped: Partial<Pick<ParsedTraderRow, "businessName" | "contactName" | "email" | "phone" | "category" | "stallSize" | "powerRequirements" | "description">> = {};
    const extras: Record<string, string> = {};

    headers.forEach((header, idx) => {
      const val = (cells[idx] || "").trim();
      if (!val) return;
      const mappedKey = mapKey(header);
      if (mappedKey) {
        mapped[mappedKey as keyof typeof mapped] = val;
      } else if (header) {
        extras[header] = val;
        extraColumnSet.add(header);
      }
    });

    const built = buildParsedRow(mapped, extras);
    if (built) result.push(built);
  }

  return { rows: result, extraColumns: Array.from(extraColumnSet) };
}

function extractRowsFromText(lines: string[]): ExtractResult {
  const result: ParsedTraderRow[] = [];
  const extraColumnSet = new Set<string>();
  let currentMapped: Partial<Pick<ParsedTraderRow, "businessName" | "contactName" | "email" | "phone" | "category" | "stallSize" | "powerRequirements" | "description">> = {};
  let currentExtras: Record<string, string> = {};
  let hasContent = false;

  const flush = () => {
    if (hasContent) {
      const built = buildParsedRow(currentMapped, currentExtras);
      if (built) result.push(built);
    }
    currentMapped = {};
    currentExtras = {};
    hasContent = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }

    const colonIdx = trimmed.indexOf(":");
    if (colonIdx > 0) {
      const rawKey = trimmed.substring(0, colonIdx).trim();
      const val = trimmed.substring(colonIdx + 1).trim();
      if (!val) continue;

      const mapped = mapKey(rawKey);
      if (mapped) {
        currentMapped[mapped as keyof typeof currentMapped] = val;
        hasContent = true;
      } else {
        currentExtras[rawKey] = val;
        extraColumnSet.add(rawKey);
        hasContent = true;
      }
    }
  }

  flush();
  return { rows: result, extraColumns: Array.from(extraColumnSet) };
}

function yieldToEventLoop(): Promise<void> {
  return new Promise(resolve => setImmediate(resolve));
}

export function registerTraderImportRoutes(app: Express): void {
  app.post("/api/traders/import/parse", requireOrganiser, importUpload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const fileName = req.file.originalname.toLowerCase();

      const filePath = req.file.path!;
      const cleanupFile = () => { fs.unlink(filePath, () => {}); };

      if (fileName.endsWith(".xlsx")) {
        const ExcelJS = await import("exceljs");
        const workbook = new ExcelJS.default.Workbook();
        await workbook.xlsx.readFile(filePath);

        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
          return res.status(400).json({ error: "No worksheets found in the Excel file" });
        }

        // We track whether each cell originated from a numeric Excel value
        // so we can apply the UK leading-0 restoration only to phone columns
        // that came in as numbers (Excel strips leading zeros from numeric
        // cells). Text-typed cells are passed through untouched even if they
        // happen to be 10 digits long.
        const typedRows: Array<Array<{ text: string; isNumber: boolean }>> = [];
        let rowCount = 0;
        worksheet.eachRow((row) => {
          const cells: Array<{ text: string; isNumber: boolean }> = [];
          row.eachCell({ includeEmpty: true }, (cell) => {
            let val = "";
            const cv = cell.value;
            let isNumber = false;
            if (cv && typeof cv === "object" && "richText" in cv) {
              val = (cv as { richText: Array<{ text: string }> }).richText
                .map((rt) => rt.text)
                .join("\n");
            } else if (typeof cv === "number") {
              isNumber = true;
              // Use the raw numeric value rather than the formatted text so
              // any thousand separators applied by a cell format don't leak
              // through (e.g. "7,912,345,678").
              val = String(cv);
            } else {
              val = cell.text !== undefined ? String(cell.text) : "";
            }
            val = val.trim();
            cells.push({ text: val, isNumber });
          });
          typedRows.push(cells);
          rowCount++;
        });

        // Restore the leading 0 on phone-mapped columns whose cells were
        // numeric. We only touch cells in columns whose header maps to
        // `phone`, so numeric values in other columns (e.g. category codes)
        // are left alone.
        if (typedRows.length >= 2) {
          const headers = typedRows[0].map(c => c.text);
          const phoneColumnIndexes = new Set<number>();
          headers.forEach((h, idx) => {
            if (mapKey(h) === "phone") phoneColumnIndexes.add(idx);
          });
          if (phoneColumnIndexes.size > 0) {
            const phoneIdxArr = Array.from(phoneColumnIndexes);
            for (let i = 1; i < typedRows.length; i++) {
              for (const idx of phoneIdxArr) {
                const c = typedRows[i][idx];
                if (c?.isNumber) {
                  c.text = restoreLeadingZeroForNumericPhone(c.text);
                }
              }
            }
          }
        }

        const tableRows: string[][] = typedRows.map(row => row.map(c => c.text));

        if (rowCount > 50) {
          await yieldToEventLoop();
        }

        const { rows: parsedRows, extraColumns } = extractRowsFromTable(tableRows);

        cleanupFile();
        return res.json({ traders: parsedRows, extraColumns, warnings: [] });
      }

      await yieldToEventLoop();

      const mammoth = await import("mammoth");
      const fileBuffer = fs.readFileSync(filePath);
      cleanupFile();
      const result = await mammoth.default.convertToHtml({ buffer: fileBuffer });
      const html = result.value;

      await yieldToEventLoop();

      const { JSDOM } = await import("jsdom") as any;
      let dom: any;
      try {
        dom = new JSDOM(html);
      } catch (_e) {
        return res.status(500).json({ error: "Failed to parse document HTML" });
      }

      await yieldToEventLoop();

      const document = dom.window.document;
      const parsedRows: ParsedTraderRow[] = [];
      const allExtraColumns = new Set<string>();

      const tables = document.querySelectorAll("table");
      for (const table of Array.from(tables) as Element[]) {
        const tableRows: string[][] = [];
        const rows = table.querySelectorAll("tr");
        for (const row of Array.from(rows) as Element[]) {
          const cells = row.querySelectorAll("td, th");
          tableRows.push(Array.from(cells as NodeListOf<Element>).map((c: Element) => c.textContent?.trim() || ""));
        }
        const { rows: extracted, extraColumns } = extractRowsFromTable(tableRows);
        parsedRows.push(...extracted);
        extraColumns.forEach(c => allExtraColumns.add(c));
        await yieldToEventLoop();
      }

      if (parsedRows.length === 0) {
        const bodyText = document.body?.textContent || "";
        const lines = bodyText.split("\n");
        const { rows: extracted, extraColumns } = extractRowsFromText(lines);
        parsedRows.push(...extracted);
        extraColumns.forEach(c => allExtraColumns.add(c));
      }

      res.json({ traders: parsedRows, extraColumns: Array.from(allExtraColumns), warnings: result.messages.map((m: any) => m.message) });
    } catch (error) {
      console.error("Error parsing trader import file:", error);
      res.status(500).json({ error: "Failed to parse document" });
    }
  });

  // ---------------------------------------------------------------------------
  // Tolerant import flow: prepare (categorise) + bulk (write).
  // ---------------------------------------------------------------------------

  // Liberal row schema — every field is optional so a malformed row still
  // comes through and gets categorised server-side.
  const liberalRowSchema = z.object({
    businessName: z.string().max(500).optional().default(""),
    contactName: z.string().max(500).optional().default(""),
    email: z.string().max(500).optional().default(""),
    phone: z.string().max(500).optional().default(""),
    category: z.string().max(200).optional().default(""),
    stallSize: z.string().max(200).optional().default(""),
    powerRequirements: z.string().max(200).optional().default(""),
    description: z.string().max(2000).optional().default(""),
    extraEmails: z.array(z.string().max(500)).optional().default([]),
    extraPhones: z.array(z.string().max(500)).optional().default([]),
    needsReviewFields: z.record(z.string()).optional().default({}),
  });
  type LiberalRow = z.infer<typeof liberalRowSchema>;
  type Disposition = "create" | "create_review" | "match_existing" | "cannot_process";

  interface CategorisedRow {
    index: number;
    businessName: string;
    contactName: string;
    email: string;
    phone: string;
    category: string;
    stallSize: string;
    powerRequirements: string;
    description: string;
    extraEmails: string[];
    extraPhones: string[];
    needsReviewFields: Record<string, string>;
    disposition: Disposition;
    reasons: string[];
    matchedTraderId?: string;
    matchedTraderName?: string;
  }

  async function categoriseRows(rawRows: unknown[]): Promise<{
    rows: CategorisedRow[];
    existingByEmail: Map<string, { id: string; name: string }>;
  }> {
    const parsedRows: LiberalRow[] = rawRows.map(r => {
      const result = liberalRowSchema.safeParse(r);
      const base = result.success ? result.data : liberalRowSchema.parse({});
      // Re-run liberal extraction so that bulk-write payloads stay normalised
      // even if the client edited the email/phone field into a multi-value
      // string (e.g. "a@x.com, b@x.com" or "0712 345 / 0799 999").
      const emails = extractEmails(base.email);
      const phones = extractPhones(base.phone);
      // Backstop the leading-0 restoration on the bulk-save path so values
      // coming from the preview (or a client that bypassed it entirely) are
      // corrected one more time before being written to the database. The
      // helper is a no-op for anything that isn't a bare 10-digit UK number
      // starting with 7/1/2.
      const phonePrimary = restoreLeadingZeroForNumericPhone(phones.primary || base.phone);
      const phoneExtras = Array.from(new Set(
        [...(base.extraPhones || []), ...phones.extras].map(p => restoreLeadingZeroForNumericPhone(p))
      ));
      return {
        ...base,
        email: emails.primary || base.email,
        phone: phonePrimary,
        extraEmails: Array.from(new Set([...(base.extraEmails || []), ...emails.extras])),
        extraPhones: phoneExtras,
      };
    });

    const candidateEmails = parsedRows
      .map(r => r.email.trim().toLowerCase())
      .filter(e => e && /.+@.+\..+/.test(e));
    const existing = await storage.getTradersByEmails(candidateEmails);
    const existingByEmail = new Map<string, { id: string; name: string }>();
    for (const t of existing) {
      existingByEmail.set(t.email.toLowerCase(), { id: t.id, name: t.businessName || t.email });
    }

    // Map of in-batch email -> first index in this upload that introduces it.
    // Used so duplicate rows within the same upload are reported as
    // match_existing (pointing at the earlier row) instead of being silently
    // skipped or dropped from the summary.
    const inBatchFirstIndex = new Map<string, number>();
    const inBatchFirstName = new Map<string, string>();

    const rows: CategorisedRow[] = parsedRows.map((row, index) => {
      const email = row.email.trim().toLowerCase();
      const needsReview = { ...(row.needsReviewFields || {}) };
      const reasons: string[] = [];
      const hasBusinessName = !!row.businessName.trim();
      const hasContactName = !!row.contactName.trim();
      const hasPhone = !!row.phone.trim();
      const validEmail = !!email && /.+@.+\..+/.test(email);
      const hasAnyIdentifier = hasBusinessName || hasContactName || hasPhone || validEmail || !!row.email.trim();

      const stallSize = (row.stallSize || "").trim();
      const powerRequirements = (row.powerRequirements || "").trim();
      const description = (row.description || "").trim();

      if (validEmail && existingByEmail.has(email)) {
        const match = existingByEmail.get(email)!;
        return {
          index,
          businessName: row.businessName.trim() || match.name,
          contactName: row.contactName.trim(),
          email,
          phone: row.phone.trim(),
          category: row.category.trim(),
          stallSize,
          powerRequirements,
          description,
          extraEmails: row.extraEmails.filter(Boolean),
          extraPhones: row.extraPhones.filter(Boolean),
          needsReviewFields: needsReview,
          disposition: "match_existing",
          reasons: ["Matches an existing trader — will grant category access"],
          matchedTraderId: match.id,
          matchedTraderName: match.name,
        };
      }

      // Only "cannot process" when we have no identifying information at all.
      if (!hasAnyIdentifier) {
        return {
          index,
          businessName: "",
          contactName: "",
          email: "",
          phone: "",
          category: row.category.trim(),
          stallSize,
          powerRequirements,
          description,
          extraEmails: row.extraEmails.filter(Boolean),
          extraPhones: row.extraPhones.filter(Boolean),
          needsReviewFields: needsReview,
          disposition: "cannot_process",
          reasons: ["Row is empty"],
        };
      }

      if (validEmail && inBatchFirstIndex.has(email)) {
        const firstIdx = inBatchFirstIndex.get(email)!;
        const firstName = inBatchFirstName.get(email)!;
        return {
          index,
          businessName: row.businessName.trim() || firstName,
          contactName: row.contactName.trim(),
          email,
          phone: row.phone.trim(),
          category: row.category.trim(),
          stallSize,
          powerRequirements,
          description,
          extraEmails: row.extraEmails.filter(Boolean),
          extraPhones: row.extraPhones.filter(Boolean),
          needsReviewFields: needsReview,
          disposition: "match_existing",
          reasons: [`Duplicate of row ${firstIdx + 1} in this upload`],
          matchedTraderName: firstName,
        };
      }

      // Build the working values for a create/create_review row.
      const businessName = hasBusinessName
        ? row.businessName.trim()
        : (validEmail ? email : (hasContactName ? row.contactName.trim() : row.phone.trim()));

      if (validEmail) {
        inBatchFirstIndex.set(email, index);
        inBatchFirstName.set(email, businessName);
      }

      if (!hasBusinessName) needsReview.businessName = "(missing)";
      if (!validEmail) needsReview.email = row.email.trim() || "(missing)";
      if (!hasPhone) {
        // phone isn't required, don't flag for review
      }

      const willReview = Object.keys(needsReview).length > 0;
      if (willReview) {
        if (needsReview.email) reasons.push("Email needs review");
        if (needsReview.phone) reasons.push("Phone needs review");
        if (needsReview.businessName) reasons.push("Business name missing");
      }

      return {
        index,
        businessName,
        contactName: row.contactName.trim(),
        email: validEmail ? email : "",
        phone: row.phone.trim(),
        category: row.category.trim(),
        stallSize,
        powerRequirements,
        description,
        extraEmails: row.extraEmails.filter(Boolean),
        extraPhones: row.extraPhones.filter(Boolean),
        needsReviewFields: needsReview,
        disposition: willReview ? "create_review" : "create",
        reasons,
      };
    });

    return { rows, existingByEmail };
  }

  app.post("/api/traders/import/prepare", requireOrganiser, async (req, res) => {
    try {
      const body = z.object({ traders: z.array(z.any()).min(1).max(500) }).parse(req.body);
      const { rows } = await categoriseRows(body.traders);
      const summary = {
        total: rows.length,
        toCreate: rows.filter(r => r.disposition === "create").length,
        toCreateReview: rows.filter(r => r.disposition === "create_review").length,
        toMatchExisting: rows.filter(r => r.disposition === "match_existing").length,
        cannotProcess: rows.filter(r => r.disposition === "cannot_process").length,
      };
      res.json({ rows, summary });
    } catch (error: any) {
      console.error("Error preparing trader import:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid prepare payload", details: error.errors });
      }
      res.status(500).json({ error: "Failed to prepare import" });
    }
  });

  const bulkImportSchema = z.object({
    traders: z.array(z.any()).min(1).max(500),
    marketCategoryIds: z.array(z.string()).optional().default([]),
  });

  app.post("/api/traders/import/bulk", requireOrganiser, async (req, res) => {
    try {
      const parsed = bulkImportSchema.parse(req.body);
      const marketCategoryIds = Array.from(new Set(parsed.marketCategoryIds));
      const { rows: categorised, existingByEmail } = await categoriseRows(parsed.traders);

      const created: { id: string; name: string; needsReview: boolean }[] = [];
      const matched: { id: string; name: string; grantedCategoryIds: string[] }[] = [];
      const cannotProcess: { name: string; reasons: string[] }[] = [];
      const errors: string[] = [];

      const tradersToCreate: { row: CategorisedRow; data: InsertTrader }[] = [];
      for (const row of categorised) {
        if (row.disposition !== "create" && row.disposition !== "create_review") continue;
        const categoryText = sanitizeString(row.category || "General");
        const inferredTag = inferPrimaryTag(categoryText);
        const sanitisedNeedsReview: Record<string, string> = {};
        for (const [k, v] of Object.entries(row.needsReviewFields)) {
          sanitisedNeedsReview[k] = sanitizeString(v).slice(0, 500);
        }
        const data: InsertTrader = {
          businessName: sanitizeString(row.businessName),
          contactName: sanitizeString(row.contactName || row.businessName),
          email: row.email || `needs-review+${row.index}-${Date.now()}@import.local`,
          phone: sanitizeString(row.phone || ""),
          category: categoryText,
          primaryTag: inferredTag || undefined,
          status: "active",
          inviteStatus: "accepted",
          markets: [],
          contactNames: row.contactName ? [sanitizeString(row.contactName)] : [],
          emails: row.extraEmails.map(e => sanitizeString(e)).filter(Boolean),
          phones: row.extraPhones.map(p => sanitizeString(p)).filter(Boolean),
          dietaryOptions: [],
          qualityStandards: [],
          // The schema constrains stallSize/powerRequirements to a few enum
          // values for the trader-facing form, but the DB column is plain
          // text and spreadsheet values are free-form (e.g. "3m x 3m",
          // "16A"). Cast to bypass the enum check so the raw value lands
          // in the column and the organiser can curate it later.
          stallSize: (row.stallSize ? sanitizeString(row.stallSize).slice(0, 200) : undefined) as InsertTrader["stallSize"],
          powerRequirements: (row.powerRequirements ? sanitizeString(row.powerRequirements).slice(0, 200) : undefined) as InsertTrader["powerRequirements"],
          description: row.description ? sanitizeString(row.description).slice(0, 2000) : undefined,
          needsReviewFields: Object.keys(sanitisedNeedsReview).length > 0 ? sanitisedNeedsReview : undefined,
        };
        tradersToCreate.push({ row, data });
      }

      if (tradersToCreate.length > 0) {
        try {
          const createdTraders = await storage.bulkCreateTraders(tradersToCreate.map(t => t.data));
          for (let i = 0; i < createdTraders.length; i++) {
            const r = tradersToCreate[i].row;
            created.push({
              id: createdTraders[i].id,
              name: r.businessName || createdTraders[i].email,
              needsReview: r.disposition === "create_review",
            });
            if (marketCategoryIds.length > 0) {
              for (const categoryId of marketCategoryIds) {
                try {
                  await storage.createCategoryAccess({ traderId: createdTraders[i].id, categoryId });
                } catch (accessErr) {
                  console.error("Error granting category access to imported trader:", accessErr);
                }
              }
            }
          }
        } catch (bulkErr) {
          console.error("Error bulk creating traders:", bulkErr);
          for (const t of tradersToCreate) errors.push(t.row.businessName || t.data.email);
        }
      }

      // Track which in-batch new traders were created so duplicate rows
      // pointing at them get a real id in the summary.
      const inBatchCreatedByEmail = new Map<string, { id: string; name: string }>();
      for (const c of created) {
        const original = tradersToCreate.find(t => t.row.businessName === c.name || t.data.email === c.name);
        if (original?.data.email) inBatchCreatedByEmail.set(original.data.email.toLowerCase(), c);
      }

      for (const row of categorised) {
        if (row.disposition !== "match_existing") continue;
        const existing = existingByEmail.get(row.email);
        if (existing) {
          const granted: string[] = [];
          if (marketCategoryIds.length > 0) {
            const currentAccess = await storage.getCategoryAccessByTraderId(existing.id).catch(() => [] as { categoryId: string }[]);
            const currentSet = new Set(currentAccess.map(a => a.categoryId));
            for (const categoryId of marketCategoryIds) {
              if (currentSet.has(categoryId)) continue;
              try {
                await storage.createCategoryAccess({ traderId: existing.id, categoryId });
                granted.push(categoryId);
              } catch (err) {
                console.error("Error granting category access to existing trader:", err);
              }
            }
          }
          // Fill in any newly-imported operational fields (stall size,
          // power requirements, description) on the existing trader if those
          // are currently empty — never overwrite curated data.
          try {
            const updates: Partial<InsertTrader> = {};
            const fullTrader = await storage.getTraderById(existing.id);
            if (fullTrader) {
              if (row.stallSize && !fullTrader.stallSize) {
                updates.stallSize = sanitizeString(row.stallSize).slice(0, 200) as InsertTrader["stallSize"];
              }
              if (row.powerRequirements && !fullTrader.powerRequirements) {
                updates.powerRequirements = sanitizeString(row.powerRequirements).slice(0, 200) as InsertTrader["powerRequirements"];
              }
              if (row.description && !fullTrader.description) {
                updates.description = sanitizeString(row.description).slice(0, 2000);
              }
              if (Object.keys(updates).length > 0) {
                await storage.updateTrader(existing.id, updates);
              }
            }
          } catch (updateErr) {
            console.error("Error backfilling fields on matched trader:", updateErr);
          }
          matched.push({ id: existing.id, name: existing.name, grantedCategoryIds: granted });
        } else {
          // In-batch duplicate: still report it in the summary so the preview
          // and final result are consistent. Point at the trader created from
          // the original (earlier) row when available.
          const inBatchOriginal = row.email ? inBatchCreatedByEmail.get(row.email) : undefined;
          matched.push({
            id: inBatchOriginal?.id || `inbatch-${row.index}`,
            name: row.matchedTraderName || row.businessName || row.email || `Row ${row.index + 1}`,
            grantedCategoryIds: [],
          });
        }
      }

      for (const row of categorised) {
        if (row.disposition === "cannot_process") {
          cannotProcess.push({
            name: row.businessName || row.email || `Row ${row.index + 1}`,
            reasons: row.reasons,
          });
        }
      }

      if (created.length > 0) {
        const names = created.map(c => c.name);
        const preview = names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
        await logActivity({
          actionType: "traders_imported",
          description: `${created.length} trader${created.length !== 1 ? "s" : ""} imported via spreadsheet: ${preview}`,
          actorType: "organiser",
          targetType: "trader",
          targetName: `${created.length} traders`,
        });
      }

      res.json({
        created: created.length,
        createdReview: created.filter(c => c.needsReview).length,
        matchedExisting: matched.length,
        cannotProcess: cannotProcess.length,
        errors: errors.length,
        createdTraders: created,
        matchedTraders: matched,
        cannotProcessRows: cannotProcess,
        errorNames: errors,
      });
    } catch (error: any) {
      console.error("Error bulk importing traders:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid trader data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to import traders" });
    }
  });

  const bulkInviteSchema = z.object({
    traderIds: z.array(zodUUID).min(1).max(500),
  });

  app.post("/api/traders/import/bulk-invite", requireOrganiser, async (req, res) => {
    try {
      const { traderIds } = bulkInviteSchema.parse(req.body);

      const crypto = await import("crypto");
      const sent: string[] = [];
      const failed: string[] = [];
      const alreadyAccepted: string[] = [];

      for (const traderId of traderIds) {
        try {
          const trader = await storage.getTraderById(traderId);
          if (!trader) {
            failed.push(traderId);
            continue;
          }
          if (trader.inviteStatus === "accepted") {
            alreadyAccepted.push(trader.businessName);
            continue;
          }

          const rawInviteToken = crypto.randomBytes(32).toString("hex");
          const inviteExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
          await storage.updateTrader(trader.id, {
            inviteToken: hashToken(rawInviteToken),
            encryptedInviteToken: encryptToken(rawInviteToken),
            inviteExpiresAt,
            inviteStatus: "pending",
          });

          await sendTraderInviteEmail({
            to: trader.email,
            traderName: trader.contactName,
            businessName: trader.businessName,
            inviteToken: rawInviteToken,
          });

          sent.push(trader.businessName);
        } catch (err) {
          console.error(`Error sending invite to trader ${String(traderId).replace(/[\r\n]/g, " ").slice(0, 100)}:`, err);
          failed.push(traderId);
        }
      }

      res.json({
        sent: sent.length,
        failed: failed.length,
        alreadyAccepted: alreadyAccepted.length,
        sentNames: sent,
        failedNames: failed,
        alreadyAcceptedNames: alreadyAccepted,
      });
    } catch (error: any) {
      console.error("Error bulk sending invites:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to send invites" });
    }
  });
}
