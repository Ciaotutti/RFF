import type { Express } from "express";
import { storage } from "../storage";
import { requiresAuth, requireOrganiser, requireStaff, enforceTraderScope } from "../auth";
import { expensiveOpLimiter, uploadLimiter } from "../rateLimit";
import { insertTraderSchema, insertTraderNoteSchema } from "@shared/schema";
import { z } from "zod";
import { sanitizeString, sanitizeObject, validateParams, validateQuery, idParamsSchema, traderIdParamsSchema } from "../validation";
import { isTraderRole, denyAccess, hasExpiredDocuments, paginationSchema, upload, uploadSemaphoreMiddleware } from "./shared";
import { uploadFromDisk, deleteObject, UploadValidationError } from "../objectStorage";
import { logSecurityEventFromRequest } from "../security-audit";

const issueLogQuerySchema = z.object({
  type: z.string().max(100).regex(/^[a-zA-Z0-9_,]+$/, "Invalid type filter").optional(),
});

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
      const { inviteToken, encryptedInviteToken, auth0UserId, ...safeTrader } = trader;
      res.json(safeTrader);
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
      const { inviteToken, encryptedInviteToken, auth0UserId, ...safeTrader } = trader;
      res.status(201).json(safeTrader);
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
      if (validatedData.status) {
        logSecurityEventFromRequest(req, "role_status_change", `Trader ${req.params.id} status changed to ${validatedData.status}`, "trader", req.params.id);
      }
      const { inviteToken, encryptedInviteToken, auth0UserId, ...safeTrader } = trader;
      res.json(safeTrader);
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
      const safeTraders = traders.map((t) => {
        const { inviteToken, encryptedInviteToken, auth0UserId, ...rest } = t as Record<string, unknown>;
        return rest;
      });
      res.json(safeTraders);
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

      const sanitizedTraders = traders.map(({ inviteToken, encryptedInviteToken, auth0UserId, ...rest }) => rest);

      res.json({
        traders: sanitizedTraders,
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

  app.get("/api/traders/:id/issue-photos", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const photos = await storage.getIssuePhotosByTraderId(req.params.id);
      res.json(photos);
    } catch (error) {
      console.error("Error fetching issue photos:", error);
      res.status(500).json({ error: "Failed to fetch issue photos" });
    }
  });

  app.post("/api/traders/:id/issue-photos", requireStaff, validateParams(idParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, upload.array('photos', 3), async (req, res) => {
    try {
      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "No files uploaded" });
      }

      const trader = await storage.getTraderById(req.params.id);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }

      const metaSchema = z.object({
        traderNoteId: z.string().optional(),
        scorecardNoteId: z.string().optional(),
        captions: z.string().optional(),
      });
      const meta = metaSchema.parse(req.body);

      if (meta.traderNoteId) {
        const notes = await storage.getTraderNotes(req.params.id);
        if (!notes.find(n => n.id === meta.traderNoteId)) {
          return res.status(400).json({ error: "Note does not belong to this trader" });
        }
      }
      if (meta.scorecardNoteId) {
        const sNotes = await storage.getScorecardNotesByTraderId(req.params.id);
        if (!sNotes.find(n => n.id === meta.scorecardNoteId)) {
          return res.status(400).json({ error: "Scorecard note does not belong to this trader" });
        }
      }

      let captions: string[] = [];
      if (meta.captions) {
        try { captions = JSON.parse(meta.captions); } catch { captions = []; }
      }

      const uploadedPhotos = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const fileUrl = await uploadFromDisk(file.path!, file.originalname, file.mimetype);
        const photo = await storage.createIssuePhoto({
          traderId: req.params.id,
          traderNoteId: meta.traderNoteId || null,
          scorecardNoteId: meta.scorecardNoteId || null,
          fileUrl,
          fileName: file.originalname,
          caption: captions[i] || null,
          uploadedBy: req.session.user?.name || 'Staff',
        });
        uploadedPhotos.push(photo);
      }

      res.status(201).json(uploadedPhotos);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error uploading issue photos:", error);
      res.status(500).json({ error: "Failed to upload photos" });
    }
  });

  app.delete("/api/traders/issue-photos/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const photo = await storage.getIssuePhotoById(req.params.id);
      if (!photo) {
        return res.status(404).json({ error: "Photo not found" });
      }

      if (photo.fileUrl?.startsWith('/objects/')) {
        try { await deleteObject(photo.fileUrl); } catch (e) { /* ignore */ }
      }

      const deleted = await storage.deleteIssuePhoto(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Photo not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting issue photo:", error);
      res.status(500).json({ error: "Failed to delete photo" });
    }
  });

  app.get("/api/traders/:id/issue-log", requireStaff, validateParams(idParamsSchema), validateQuery(issueLogQuerySchema), async (req, res) => {
    try {
      const typeFilter = req.query.type as string | undefined;

      const trader = await storage.getTraderById(req.params.id);
      const traderMarketIds = trader?.markets || [];
      const allMarkets = await storage.getAllMarkets();
      const matchedMarketIds = allMarkets
        .filter(m => traderMarketIds.includes(m.name))
        .map(m => m.id);

      const [notes, scorecardNotesData, incidents, photos] = await Promise.all([
        storage.getTraderNotes(req.params.id),
        storage.getScorecardNotesByTraderId(req.params.id),
        storage.getIncidentDiaryEntriesByMarketIds(matchedMarketIds),
        storage.getIssuePhotosByTraderId(req.params.id),
      ]);

      const photosByNoteId = new Map<string, typeof photos>();
      const photosByScorecardNoteId = new Map<string, typeof photos>();
      const standalonePhotos: typeof photos = [];
      for (const photo of photos) {
        if (photo.traderNoteId) {
          if (!photosByNoteId.has(photo.traderNoteId)) photosByNoteId.set(photo.traderNoteId, []);
          photosByNoteId.get(photo.traderNoteId)!.push(photo);
        } else if (photo.scorecardNoteId) {
          if (!photosByScorecardNoteId.has(photo.scorecardNoteId)) photosByScorecardNoteId.set(photo.scorecardNoteId, []);
          photosByScorecardNoteId.get(photo.scorecardNoteId)!.push(photo);
        } else {
          standalonePhotos.push(photo);
        }
      }

      type IssueLogEntry = {
        id: string;
        type: string;
        category: string;
        content: string;
        severity?: string;
        authorName: string;
        createdAt: string;
        photos: typeof photos;
        resolved?: boolean;
        marketId?: string;
      };

      let entries: IssueLogEntry[] = [];

      for (const note of notes) {
        entries.push({
          id: note.id,
          type: 'note',
          category: 'general',
          content: note.content,
          authorName: note.authorName,
          createdAt: new Date(note.createdAt).toISOString(),
          photos: photosByNoteId.get(note.id) || [],
        });
      }

      for (const sn of scorecardNotesData) {
        entries.push({
          id: sn.id,
          type: 'scorecard_note',
          category: sn.noteType,
          content: sn.content,
          authorName: sn.authorName,
          createdAt: new Date(sn.createdAt).toISOString(),
          photos: photosByScorecardNoteId.get(sn.id) || [],
        });
      }

      for (const inc of incidents) {
        entries.push({
          id: inc.id,
          type: 'incident',
          category: 'incident',
          severity: inc.severity || undefined,
          content: inc.content,
          authorName: inc.author || 'Market Manager',
          createdAt: new Date(inc.createdAt).toISOString(),
          photos: [],
          resolved: inc.resolved || false,
          marketId: inc.marketId,
        });
      }

      for (const photo of standalonePhotos) {
        entries.push({
          id: `photo-${photo.id}`,
          type: 'photo',
          category: 'general',
          content: photo.caption || 'Photo evidence uploaded',
          authorName: photo.uploadedBy,
          createdAt: new Date(photo.createdAt).toISOString(),
          photos: [photo],
        });
      }

      if (typeFilter) {
        const filters = typeFilter.split(',');
        entries = entries.filter(e => {
          return filters.some(f => e.type === f || e.category === f);
        });
      }

      entries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json(entries);
    } catch (error) {
      console.error("Error fetching issue log:", error);
      res.status(500).json({ error: "Failed to fetch issue log" });
    }
  });
}
