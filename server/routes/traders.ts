import type { Express } from "express";
import { storage } from "../storage";
import { requiresAuth, requireOrganiser, requireStaff, enforceTraderScope } from "../auth";
import { expensiveOpLimiter } from "../rateLimit";
import { insertTraderSchema, insertTraderNoteSchema } from "@shared/schema";
import { z } from "zod";
import { sanitizeString, sanitizeObject, validateParams, idParamsSchema, traderIdParamsSchema } from "../validation";
import { isTraderRole, denyAccess, hasExpiredDocuments, paginationSchema } from "./shared";

export function registerTraderRoutes(app: Express): void {
  app.get("/api/traders", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const traders = await storage.getAllTradersForList(limit, offset);
      res.json(traders);
    } catch (error) {
      console.error("Error fetching traders:", error);
      res.status(500).json({ error: "Failed to fetch traders" });
    }
  });

  app.get("/api/traders/:id", requiresAuth, validateParams(idParamsSchema), enforceTraderScope("id"), async (req, res) => {
    try {
      const trader = await storage.getTraderById(req.params.id);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.json(trader);
    } catch (error) {
      console.error("Error fetching trader:", error);
      res.status(500).json({ error: "Failed to fetch trader" });
    }
  });

  app.post("/api/traders", requireOrganiser, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderSchema.parse(req.body));

      const emailCheck = await storage.isEmailInUse(validatedData.email);
      if (emailCheck.inUse) {
        return res.status(409).json({ error: `This email is already in use by an existing ${emailCheck.usedBy}.` });
      }

      const trader = await storage.createTrader({ ...validatedData, email: validatedData.email.toLowerCase() });
      res.status(201).json(trader);
    } catch (error: any) {
      console.error("Error creating trader:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to create trader" });
    }
  });

  app.patch("/api/traders/:id", requiresAuth, validateParams(idParamsSchema), enforceTraderScope("id"), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).status;
        delete (validatedData as any).inviteStatus;
        delete (validatedData as any).auth0UserId;
        delete (validatedData as any).inviteToken;
        delete (validatedData as any).role;
      }
      const trader = await storage.updateTrader(req.params.id, validatedData);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.json(trader);
    } catch (error: any) {
      console.error("Error updating trader:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update trader" });
    }
  });

  app.delete("/api/traders/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteTrader(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Trader not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting trader:", error);
      res.status(500).json({ error: "Failed to delete trader" });
    }
  });

  app.get("/api/traders/search/:query", requireStaff, async (req, res) => {
    try {
      const rawQuery = req.params.query;
      if (rawQuery.length > 200) {
        return res.status(400).json({ error: "Search query too long (max 200 characters)" });
      }
      const query = sanitizeString(rawQuery);
      const traders = await storage.searchTraders(query);
      res.json(traders);
    } catch (error) {
      console.error("Error searching traders:", error);
      res.status(500).json({ error: "Failed to search traders" });
    }
  });

  app.get("/api/traders/:traderId/compliance-status", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const result = await hasExpiredDocuments(req.params.traderId);
      res.json(result);
    } catch (error) {
      console.error("Error checking compliance status:", error);
      res.status(500).json({ error: "Failed to check compliance status" });
    }
  });

  app.get("/api/traders/:traderId/check-ins", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const checkIns = await storage.getCheckInsByTraderId(req.params.traderId);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching trader check-ins:", error);
      res.status(500).json({ error: "Failed to fetch trader check-ins" });
    }
  });

  app.get("/api/traders/export/xlsx", requireOrganiser, expensiveOpLimiter, async (_req, res) => {
    try {
      const ExcelJS = await import("exceljs");
      const [allTraders, allCategoryAccess, categories] = await Promise.all([
        storage.getAllTraders(),
        storage.getAllCategoryAccess(),
        storage.getAllMarketCategories()
      ]);

      const categoryMap = new Map(categories.map(c => [c.id, c.name]));
      const accessByTrader = new Map<string, string[]>();
      for (const a of allCategoryAccess) {
        if (!accessByTrader.has(a.traderId)) accessByTrader.set(a.traderId, []);
        const name = categoryMap.get(a.categoryId);
        if (name) accessByTrader.get(a.traderId)!.push(name);
      }

      const rows = allTraders.map(t => ({
        'Business Name': t.businessName,
        'Contact Name(s)': t.contactNames?.length ? t.contactNames.join('; ') : t.contactName,
        'Email(s)': t.emails?.length ? t.emails.join('; ') : t.email,
        'Phone(s)': t.phones?.length ? t.phones.join('; ') : t.phone,
        'Category': t.category,
        'Primary Tag': t.primaryTag || '',
        'Status': t.status,
        'Market Access': (accessByTrader.get(t.id) || []).join('; ') || 'None',
        'Markets Count': (accessByTrader.get(t.id) || []).length,
      }));

      const wb = new ExcelJS.Workbook();
      const ws = wb.addWorksheet('Trader Matrix');

      const columns = [
        'Business Name', 'Contact Name(s)', 'Email(s)', 'Phone(s)',
        'Category', 'Primary Tag', 'Status', 'Market Access', 'Markets Count'
      ];
      ws.columns = columns.map(header => ({ header, key: header }));
      for (const row of rows) {
        ws.addRow(row);
      }

      const buf = await wb.xlsx.writeBuffer();

      const date = new Date().toISOString().split('T')[0];
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="trader-matrix-${date}.xlsx"`);
      res.send(Buffer.from(buf));
    } catch (error) {
      console.error("Error exporting trader matrix:", error);
      res.status(500).json({ error: "Failed to export" });
    }
  });

  app.get("/api/traders/export/data", requireOrganiser, expensiveOpLimiter, async (_req, res) => {
    try {
      const [traders, allDocuments, allCategoryAccess, allInvitations, marketCategories] = await Promise.all([
        storage.getAllTraders(),
        storage.getAllComplianceDocuments(),
        storage.getAllCategoryAccess(),
        storage.getAllInvitations(),
        storage.getAllMarketCategories()
      ]);

      const documentsByTrader = new Map<string, Map<string, { status: string; expiryDate?: string | null }>>();
      for (const doc of allDocuments) {
        if (!documentsByTrader.has(doc.traderId)) {
          documentsByTrader.set(doc.traderId, new Map());
        }
        documentsByTrader.get(doc.traderId)!.set(doc.documentType, {
          status: doc.status,
          expiryDate: doc.expiryDate
        });
      }

      const categoryAccessByTrader = new Map<string, Set<string>>();
      for (const access of allCategoryAccess) {
        if (!categoryAccessByTrader.has(access.traderId)) {
          categoryAccessByTrader.set(access.traderId, new Set());
        }
        categoryAccessByTrader.get(access.traderId)!.add(access.categoryId);
      }

      const attendedCountByTrader = new Map<string, number>();
      for (const invitation of allInvitations) {
        if (invitation.status === 'accepted') {
          attendedCountByTrader.set(
            invitation.traderId,
            (attendedCountByTrader.get(invitation.traderId) || 0) + 1
          );
        }
      }

      res.json({
        traders,
        documentsByTrader: Object.fromEntries(
          Array.from(documentsByTrader.entries()).map(([k, v]) => [k, Object.fromEntries(v)])
        ),
        categoryAccessByTrader: Object.fromEntries(
          Array.from(categoryAccessByTrader.entries()).map(([k, v]) => [k, Array.from(v)])
        ),
        attendedCountByTrader: Object.fromEntries(attendedCountByTrader),
        marketCategories
      });
    } catch (error) {
      console.error("Error fetching export data:", error);
      res.status(500).json({ error: "Failed to fetch export data" });
    }
  });

  app.get("/api/traders/:id/notes", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const notes = await storage.getTraderNotes(req.params.id);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching trader notes:", error);
      res.status(500).json({ error: "Failed to fetch notes" });
    }
  });

  app.post("/api/traders/:id/notes", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const noteSchema = z.object({
        authorName: z.string().min(1, "Author name is required").max(200),
        authorRole: z.string().max(50).optional(),
        content: z.string().min(1, "Note content is required").max(5000),
      });
      const validated = noteSchema.parse(req.body);
      const note = await storage.createTraderNote({
        traderId: req.params.id,
        authorName: sanitizeString(validated.authorName),
        authorRole: validated.authorRole || 'organiser',
        content: sanitizeString(validated.content),
      });
      res.status(201).json(note);
    } catch (error) {
      console.error("Error creating trader note:", error);
      res.status(500).json({ error: "Failed to create note" });
    }
  });
}
