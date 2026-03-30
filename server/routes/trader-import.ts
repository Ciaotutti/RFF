import type { Express } from "express";
import { storage } from "../storage";
import { requireOrganiser } from "../auth";
import { z } from "zod";
import { sanitizeString } from "../validation";
import { hashToken } from "../utils/tokenHash";
import { sendTraderInviteEmail } from "../resend";
import multer from "multer";

const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = file.originalname.toLowerCase();
    if (!name.endsWith(".docx")) {
      return cb(new Error("Only .docx files are supported for trader import."));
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
  [key: string]: string;
}

function normaliseKey(raw: string): string {
  return raw.toLowerCase().replace(/[\s_\-\/]+/g, "").replace(/[^a-z0-9]/g, "");
}

const KEY_MAP: Record<string, keyof ParsedTraderRow> = {
  businessname: "businessName",
  business: "businessName",
  tradername: "businessName",
  trader: "businessName",
  name: "businessName",
  contactname: "contactName",
  contact: "contactName",
  fullname: "contactName",
  ownername: "contactName",
  owner: "contactName",
  email: "email",
  emailaddress: "email",
  emailaddr: "email",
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

function extractRowsFromTable(rows: Array<string[]>): ParsedTraderRow[] {
  if (rows.length < 2) return [];

  const headers = rows[0].map(h => h.trim());
  const result: ParsedTraderRow[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    if (cells.every(c => !c.trim())) continue;

    const entry: Partial<ParsedTraderRow> = {};
    headers.forEach((header, idx) => {
      const val = (cells[idx] || "").trim();
      if (!val) return;
      const mapped = mapKey(header);
      if (mapped) {
        entry[mapped] = val;
      }
    });

    if (entry.businessName || entry.email) {
      result.push({
        businessName: entry.businessName || "",
        contactName: entry.contactName || "",
        email: entry.email || "",
        phone: entry.phone || "",
        category: entry.category || "",
      });
    }
  }

  return result;
}

function extractRowsFromText(lines: string[]): ParsedTraderRow[] {
  const result: ParsedTraderRow[] = [];
  let current: Partial<ParsedTraderRow> = {};
  let hasContent = false;

  const flush = () => {
    if (hasContent && (current.businessName || current.email)) {
      result.push({
        businessName: current.businessName || "",
        contactName: current.contactName || "",
        email: current.email || "",
        phone: current.phone || "",
        category: current.category || "",
      });
    }
    current = {};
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
        current[mapped] = val;
        hasContent = true;
      }
    }
  }

  flush();
  return result;
}

export function registerTraderImportRoutes(app: Express): void {
  app.post("/api/traders/import/parse", requireOrganiser, importUpload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const mammoth = await import("mammoth");
      const result = await mammoth.default.convertToHtml({ buffer: req.file.buffer });
      const html = result.value;

      const { JSDOM } = await import("jsdom") as any;
      let dom: any;
      try {
        dom = new JSDOM(html);
      } catch (_e) {
        return res.status(500).json({ error: "Failed to parse document HTML" });
      }

      const document = dom.window.document;
      const parsedRows: ParsedTraderRow[] = [];

      const tables = document.querySelectorAll("table");
      for (const table of Array.from(tables) as Element[]) {
        const tableRows: string[][] = [];
        const rows = table.querySelectorAll("tr");
        for (const row of Array.from(rows) as Element[]) {
          const cells = row.querySelectorAll("td, th");
          tableRows.push(Array.from(cells as NodeListOf<Element>).map((c: Element) => c.textContent?.trim() || ""));
        }
        const extracted = extractRowsFromTable(tableRows);
        parsedRows.push(...extracted);
      }

      if (parsedRows.length === 0) {
        const bodyText = document.body?.textContent || "";
        const lines = bodyText.split("\n");
        const extracted = extractRowsFromText(lines);
        parsedRows.push(...extracted);
      }

      res.json({ traders: parsedRows, warnings: result.messages.map((m: any) => m.message) });
    } catch (error) {
      console.error("Error parsing trader import file:", error);
      res.status(500).json({ error: "Failed to parse document" });
    }
  });

  const bulkImportSchema = z.object({
    traders: z.array(z.object({
      businessName: z.string().min(1),
      contactName: z.string().default(""),
      email: z.string().email(),
      phone: z.string().default(""),
      category: z.string().default("General"),
    })).min(1).max(500),
  });

  app.post("/api/traders/import/bulk", requireOrganiser, async (req, res) => {
    try {
      const { traders: rows } = bulkImportSchema.parse(req.body);

      const created: { id: string; name: string }[] = [];
      const skippedDuplicates: string[] = [];
      const errors: string[] = [];

      for (const row of rows) {
        try {
          const email = row.email.toLowerCase().trim();
          const emailCheck = await storage.isEmailInUse(email);
          if (emailCheck.inUse) {
            skippedDuplicates.push(row.businessName || email);
            continue;
          }

          const trader = await storage.createTrader({
            businessName: sanitizeString(row.businessName),
            contactName: sanitizeString(row.contactName || row.businessName),
            email,
            phone: sanitizeString(row.phone || ""),
            category: sanitizeString(row.category || "General"),
            status: "pending",
            inviteStatus: "not_invited",
            markets: [],
            contactNames: row.contactName ? [sanitizeString(row.contactName)] : [],
            emails: [],
            phones: [],
            dietaryOptions: [],
            qualityStandards: [],
          });
          created.push({ id: trader.id, name: row.businessName || email });
        } catch (rowErr) {
          console.error("Error creating trader row:", rowErr);
          errors.push(row.businessName || row.email);
        }
      }

      res.json({
        created: created.length,
        skipped: skippedDuplicates.length,
        errors: errors.length,
        createdTraders: created,
        createdNames: created.map(c => c.name),
        skippedNames: skippedDuplicates,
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
    traderIds: z.array(z.string().min(1)).min(1).max(500),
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
          await storage.updateTrader(trader.id, {
            inviteToken: hashToken(rawInviteToken),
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
          console.error(`Error sending invite to trader ${traderId}:`, err);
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
