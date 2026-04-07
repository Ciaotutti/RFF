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
  extraEmails: string[];
  extraPhones: string[];
  extras: Record<string, string>;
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

    const mapped: Partial<Pick<ParsedTraderRow, "businessName" | "contactName" | "email" | "phone" | "category">> = {};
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

    if (mapped.businessName || mapped.email) {
      const rawEmail = mapped.email || "";
      const rawPhone = mapped.phone || "";

      const emailParts = rawEmail.split(/[;\n\r]+/).map(e => e.trim()).filter(Boolean);
      const phoneParts = rawPhone.split(/[;\n\r]+/).map(p => p.trim()).filter(Boolean);

      result.push({
        businessName: mapped.businessName || "",
        contactName: mapped.contactName || "",
        email: emailParts[0] || "",
        phone: phoneParts[0] || "",
        category: mapped.category || "",
        extraEmails: emailParts.slice(1),
        extraPhones: phoneParts.slice(1),
        extras,
      });
    }
  }

  return { rows: result, extraColumns: Array.from(extraColumnSet) };
}

function extractRowsFromText(lines: string[]): ExtractResult {
  const result: ParsedTraderRow[] = [];
  const extraColumnSet = new Set<string>();
  let currentMapped: Partial<Pick<ParsedTraderRow, "businessName" | "contactName" | "email" | "phone" | "category">> = {};
  let currentExtras: Record<string, string> = {};
  let hasContent = false;

  const flush = () => {
    if (hasContent && (currentMapped.businessName || currentMapped.email)) {
      const rawEmail = currentMapped.email || "";
      const rawPhone = currentMapped.phone || "";
      const emailParts = rawEmail.split(/[;\n\r]+/).map(e => e.trim()).filter(Boolean);
      const phoneParts = rawPhone.split(/[;\n\r]+/).map(p => p.trim()).filter(Boolean);

      result.push({
        businessName: currentMapped.businessName || "",
        contactName: currentMapped.contactName || "",
        email: emailParts[0] || "",
        phone: phoneParts[0] || "",
        category: currentMapped.category || "",
        extraEmails: emailParts.slice(1),
        extraPhones: phoneParts.slice(1),
        extras: currentExtras,
      });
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

        const tableRows: string[][] = [];
        let rowCount = 0;
        worksheet.eachRow((row) => {
          const cells: string[] = [];
          row.eachCell({ includeEmpty: true }, (cell) => {
            let val = "";
            const cv = cell.value;
            if (cv && typeof cv === "object" && "richText" in cv) {
              val = (cv as { richText: Array<{ text: string }> }).richText
                .map((rt) => rt.text)
                .join("\n");
            } else {
              val = cell.text !== undefined ? String(cell.text) : "";
            }
            val = val.trim();
            cells.push(val);
          });
          tableRows.push(cells);
          rowCount++;
        });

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

  const bulkImportRowSchema = z.object({
    businessName: z.string().min(1).max(500),
    contactName: z.string().max(500).default(""),
    email: zodEmail,
    phone: zodPhone.or(z.literal("")).default(""),
    category: z.string().max(200).default("General"),
    extraEmails: z.array(zodEmail).default([]),
    extraPhones: z.array(zodPhone.or(z.literal(""))).default([]),
  });

  const bulkImportSchema = z.object({
    traders: z.array(z.any()).min(1).max(500),
    marketCategoryIds: z.array(z.string()).optional().default([]),
  });

  app.post("/api/traders/import/bulk", requireOrganiser, async (req, res) => {
    try {
      const parsed = bulkImportSchema.parse(req.body);
      const rawRows = parsed.traders;
      const marketCategoryIds = [...new Set(parsed.marketCategoryIds)];

      const created: { id: string; name: string }[] = [];
      const skippedDuplicates: string[] = [];
      const errors: string[] = [];
      const validationErrors: string[] = [];

      const validRows: { row: z.infer<typeof bulkImportRowSchema>; email: string }[] = [];
      for (const rawRow of rawRows) {
        const rowResult = bulkImportRowSchema.safeParse(rawRow);
        if (!rowResult.success) {
          const name = typeof rawRow?.businessName === 'string' ? rawRow.businessName : (typeof rawRow?.email === 'string' ? rawRow.email : 'Unknown');
          validationErrors.push(name);
          continue;
        }
        validRows.push({ row: rowResult.data, email: rowResult.data.email.toLowerCase().trim() });
      }

      if (validRows.length > 0) {
        const allEmails = validRows.map(v => v.email);
        const usedEmails = await storage.checkEmailsInUse(allEmails);

        const tradersToCreate: { data: Parameters<typeof storage.createTrader>[0]; name: string }[] = [];
        for (const { row, email } of validRows) {
          if (usedEmails.has(email)) {
            skippedDuplicates.push(row.businessName || email);
            continue;
          }
          usedEmails.add(email);

          const categoryText = sanitizeString(row.category || "General");
          const inferredTag = inferPrimaryTag(categoryText);

          tradersToCreate.push({
            data: {
              businessName: sanitizeString(row.businessName),
              contactName: sanitizeString(row.contactName || row.businessName),
              email,
              phone: sanitizeString(row.phone || ""),
              category: categoryText,
              primaryTag: inferredTag || undefined,
              status: "active",
              inviteStatus: "accepted",
              markets: [],
              contactNames: row.contactName ? [sanitizeString(row.contactName)] : [],
              emails: (row.extraEmails || []).map(e => e.trim()).filter(Boolean),
              phones: (row.extraPhones || []).map(p => p.trim()).filter(Boolean),
              dietaryOptions: [],
              qualityStandards: [],
            },
            name: row.businessName || email,
          });
        }

        if (tradersToCreate.length > 0) {
          try {
            const createdTraders = await storage.bulkCreateTraders(tradersToCreate.map(t => t.data));
            for (let i = 0; i < createdTraders.length; i++) {
              created.push({ id: createdTraders[i].id, name: tradersToCreate[i].name });
            }

            if (marketCategoryIds.length > 0 && createdTraders.length > 0) {
              try {
                for (const trader of createdTraders) {
                  for (const categoryId of marketCategoryIds) {
                    await storage.createCategoryAccess({
                      traderId: trader.id,
                      categoryId,
                    });
                  }
                }
              } catch (accessErr) {
                console.error("Error creating category access for imported traders:", accessErr);
              }
            }
          } catch (bulkErr) {
            console.error("Error bulk creating traders:", bulkErr);
            for (const t of tradersToCreate) {
              errors.push(t.name);
            }
          }
        }
      }

      if (created.length > 0) {
        const names = created.map(c => c.name);
        const preview = names.length <= 3
          ? names.join(", ")
          : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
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
        skipped: skippedDuplicates.length,
        errors: errors.length,
        validationErrors: validationErrors.length,
        createdTraders: created,
        createdNames: created.map(c => c.name),
        skippedNames: skippedDuplicates,
        errorNames: errors,
        validationErrorNames: validationErrors,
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
