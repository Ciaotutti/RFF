import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requireStaff } from "../auth";
import {
  insertTraderCheckInSchema, insertSiteDiaryEntrySchema,
  insertMarketChecklistSchema, insertDailySummarySchema, insertBombCheckSchema,
  insertEquipmentSchema, insertGearRequestSchema,
  DOCUMENT_TYPES,
  type TraderCheckIn, type SiteDiaryEntry,
  type MarketChecklist, type DailySummary, type BombCheck,
  type MarketCategory, type Market, type TraderMarketInvitation, type Trader,
  type InsertEquipment,
} from "@shared/schema";
import { sanitizeObject, validateParams, validateBody, validateQuery, idParamsSchema, marketIdParamsSchema, marketIdAndTypeParamsSchema, marketIdAndIdParamsSchema, categoryIdParamsSchema, categoryIdAndIdParamsSchema, zodUUID } from "../validation";
import { paginationSchema, photoUpload, uploadSemaphoreMiddleware } from "./shared";
import { uploadFromDisk, deleteObject, UploadValidationError } from "../objectStorage";
import { uploadLimiter } from "../rateLimit";
import { z } from "zod";
import { sanitizeLogValue } from "../utils/sanitizeLog";
import { isWithinUkDay } from "../services/ukDay";

const dateQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional(),
});

const categoryIdQuerySchema = z.object({
  categoryId: zodUUID.optional(),
});

function getTodayDateString(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

const GENERIC_MANAGER_LABEL = "Market Manager";

function resolveManagerName(req: { session?: { user?: { name?: string; email?: string } } }, provided: unknown): string | undefined {
  const sessionName = req.session?.user?.name || req.session?.user?.email;
  if (typeof provided === "string") {
    const trimmed = provided.trim();
    if (trimmed && trimmed !== GENERIC_MANAGER_LABEL) return trimmed;
  }
  return sessionName || (typeof provided === "string" && provided.trim() ? provided.trim() : undefined);
}

export function registerMarketManagerRoutes(app: Express): void {
  app.get("/api/markets/:marketId/check-ins", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const date = req.query.date as string | undefined;
      const checkIns = await storage.getCheckInsByMarketId(req.params.marketId, date);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching check-ins:", error);
      res.status(500).json({ error: "Failed to fetch check-ins" });
    }
  });

  const checkInBodySchema = insertTraderCheckInSchema.omit({ marketId: true }).partial({ checkInDate: true });

  app.post("/api/markets/:marketId/check-ins", requireStaff, validateParams(marketIdParamsSchema), validateBody(checkInBodySchema), async (req, res) => {
    try {
      const marketId = req.params.marketId;
      const body = { ...req.body, marketId };
      if (!body.checkInDate) {
        const market = await storage.getMarketById(marketId);
        body.checkInDate = market?.date || getTodayDateString();
      }
      const today = getTodayDateString();
      if (body.checkInDate !== today) {
        return res.status(403).json({ error: "Check-ins can only be created for today's date" });
      }
      const validatedData = sanitizeObject(insertTraderCheckInSchema.parse(body));
      const checkIn = await storage.createCheckIn(validatedData);
      io.to(`market_${checkIn.marketId}`).to("staff").emit("checkin:created", { marketId: checkIn.marketId });
      res.status(201).json(checkIn);
    } catch (error: any) {
      console.error("Error creating check-in:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to create check-in" });
    }
  });

  app.patch("/api/check-ins/:id", requireStaff, validateParams(idParamsSchema), validateBody(insertTraderCheckInSchema.partial()), async (req, res) => {
    try {
      const existing = await storage.getCheckInById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Check-in not found" });
      }
      const today = getTodayDateString();
      const checkInDate = existing.checkInDate || today;
      if (checkInDate !== today) {
        return res.status(403).json({ error: "Check-ins can only be modified on the current day" });
      }
      const validatedData = sanitizeObject(insertTraderCheckInSchema.partial().parse(req.body));
      const checkIn = await storage.updateCheckIn(req.params.id, validatedData);
      if (!checkIn) {
        return res.status(404).json({ error: "Check-in not found" });
      }
      io.to(`market_${checkIn.marketId}`).to("staff").emit("checkin:updated", { marketId: checkIn.marketId });
      res.json(checkIn);
    } catch (error: any) {
      console.error("Error updating check-in:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update check-in" });
    }
  });

  app.get("/api/markets/:marketId/diary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const entries = await storage.getDiaryEntriesByMarketId(req.params.marketId);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching diary entries:", error);
      res.status(500).json({ error: "Failed to fetch diary entries" });
    }
  });

  const diaryBodySchema = z.object({
    title: z.string().max(500).optional(),
    category: z.string().max(100).optional(),
    priority: z.string().max(50).optional(),
    content: z.string().min(1).max(10000),
    author: z.string().max(200).optional(),
    severity: z.string().max(50).optional().nullable(),
    location: z.string().max(500).optional().nullable(),
    resolved: z.union([z.boolean(), z.string()]).optional().nullable(),
  }).passthrough();

  app.post("/api/markets/:marketId/diary", requireStaff, validateParams(marketIdParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, photoUpload.single('photo'), validateBody(diaryBodySchema), async (req, res) => {
    try {
      let photoUrl: string | null = null;
      if (req.file) {
        photoUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
      }
      const body = { ...req.body };
      delete body.photoUrl;
      if (body.resolved !== undefined) {
        if (body.resolved === 'true') body.resolved = true;
        else if (body.resolved === 'false') body.resolved = false;
        else if (body.resolved === '' || body.resolved === 'null') body.resolved = null;
      }
      if (body.severity === '') body.severity = null;
      if (body.location === '') body.location = null;
      const resolvedAuthor = resolveManagerName(req, body.author);
      if (resolvedAuthor) body.author = resolvedAuthor;
      const validatedData = sanitizeObject(insertSiteDiaryEntrySchema.parse({
        ...body,
        marketId: req.params.marketId,
        photoUrl,
      }));
      const entry = await storage.createDiaryEntry(validatedData);
      io.to(`market_${req.params.marketId}`).to("staff").emit("diary:created", { marketId: req.params.marketId });
      try {
        const market = await storage.getMarketById(req.params.marketId);
        const marketName = market?.name || 'Unknown market';
        const isIncident = entry.category === 'incident';
        const isHighSeverity = entry.severity === 'high' || entry.severity === 'critical';
        const baseTitle = entry.title || entry.content.split('\n')[0].slice(0, 60);
        const titlePrefix = isIncident && isHighSeverity ? 'Incident: ' : 'Site Diary: ';
        const title = `${titlePrefix}${baseTitle} - ${marketName}`.slice(0, 500);
        const snippet = entry.content.length > 200 ? entry.content.slice(0, 200) + '…' : entry.content;
        await storage.createOrganiserNotification({
          type: 'system',
          title,
          content: snippet,
          relatedId: req.params.marketId,
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
      } catch (notifError) {
        console.error('Error creating diary notification:', notifError);
      }
      if (entry.category === "incident") {
        (async () => {
          try {
            const market = await storage.getMarketById(req.params.marketId);
            const marketName = market?.name || "Market";
            const entryTitle = entry.title || "Incident";
            const title = `Incident at ${marketName}: ${entryTitle}`;
            const excerpt = (entry.content || "").trim().replace(/\s+/g, " ").slice(0, 140);
            const severityPart = entry.severity ? `[Severity: ${entry.severity}] ` : "";
            const body = `${severityPart}${excerpt}`;
            const url = `/market-manager/${req.params.marketId}/diary`;
            const { sendPushToAllStaff } = await import("../services/pushNotifications");
            await sendPushToAllStaff(title, body, url);
          } catch (pushError) {
            console.error("[push] Failed to send incident push notification:", pushError);
          }
        })();
      }
      res.status(201).json(entry);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error creating diary entry:", error);
      res.status(400).json({ error: "Invalid diary entry data" });
    }
  });

  app.put("/api/markets/:marketId/diary/:id", requireStaff, validateParams(marketIdAndIdParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, photoUpload.single('photo'), async (req, res) => {
    try {
      const existing = await storage.getDiaryEntryById(req.params.id, req.params.marketId);
      if (!existing) {
        return res.status(404).json({ error: "Diary entry not found" });
      }
      let photoUrl: string | null | undefined = undefined;
      if (req.file) {
        photoUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
        if (existing.photoUrl?.startsWith('/objects/')) {
          await deleteObject(existing.photoUrl).catch(() => {});
        }
      } else if (req.body.removePhoto === 'true') {
        if (existing.photoUrl?.startsWith('/objects/')) {
          await deleteObject(existing.photoUrl).catch(() => {});
        }
        photoUrl = null;
      }
      const bodyData = { ...req.body };
      delete bodyData.removePhoto;
      delete bodyData.photoUrl;
      if (bodyData.resolved !== undefined) {
        if (bodyData.resolved === 'true') bodyData.resolved = true;
        else if (bodyData.resolved === 'false') bodyData.resolved = false;
        else if (bodyData.resolved === '' || bodyData.resolved === 'null') bodyData.resolved = null;
      }
      if (bodyData.severity === '') bodyData.severity = null;
      if (bodyData.location === '') bodyData.location = null;
      if (bodyData.author !== undefined) {
        const resolvedAuthor = resolveManagerName(req, bodyData.author);
        if (resolvedAuthor) bodyData.author = resolvedAuthor;
      }
      const parsed = insertSiteDiaryEntrySchema.partial().parse(bodyData);
      const validatedData = sanitizeObject({ ...parsed, ...(photoUrl !== undefined ? { photoUrl } : {}) });
      const entry = await storage.updateDiaryEntry(req.params.id, req.params.marketId, validatedData);
      if (!entry) {
        return res.status(404).json({ error: "Diary entry not found" });
      }
      io.to(`market_${req.params.marketId}`).to("staff").emit("diary:updated", { marketId: req.params.marketId });
      res.json(entry);
    } catch (error: any) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error updating diary entry:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update diary entry" });
    }
  });

  app.delete("/api/markets/:marketId/diary/:id", requireStaff, validateParams(marketIdAndIdParamsSchema), async (req, res) => {
    try {
      const existing = await storage.getDiaryEntryById(req.params.id, req.params.marketId);
      if (existing?.photoUrl?.startsWith('/objects/')) {
        await deleteObject(existing.photoUrl).catch(() => {});
      }
      const deleted = await storage.deleteDiaryEntry(req.params.id, req.params.marketId);
      if (!deleted) {
        return res.status(404).json({ error: "Diary entry not found" });
      }
      io.to(`market_${req.params.marketId}`).to("staff").emit("diary:deleted", { marketId: req.params.marketId });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting diary entry:", error);
      res.status(500).json({ error: "Failed to delete diary entry" });
    }
  });

  app.get("/api/checklists", requireStaff, validateQuery(categoryIdQuerySchema), async (req, res) => {
    try {
      const categoryId = req.query.categoryId as string | undefined;
      const checklists = await storage.getAllChecklistsWithMarketInfo(categoryId || undefined);
      res.json(checklists);
    } catch (error) {
      console.error("Error fetching all checklists:", error);
      res.status(500).json({ error: "Failed to fetch checklists" });
    }
  });

  app.get("/api/markets/:marketId/checklists", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const date = req.query.date as string | undefined;
      const checklists = await storage.getChecklistsByMarketId(req.params.marketId, date);
      res.json(checklists);
    } catch (error) {
      console.error("Error fetching checklists:", error);
      res.status(500).json({ error: "Failed to fetch checklists" });
    }
  });

  app.get("/api/markets/:marketId/checklists/:type", requireStaff, validateParams(marketIdAndTypeParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const date = req.query.date as string | undefined;
      const checklist = await storage.getChecklistByMarketAndType(req.params.marketId, req.params.type, date);
      res.json(checklist || null);
    } catch (error) {
      console.error("Error fetching checklist:", error);
      res.status(500).json({ error: "Failed to fetch checklist" });
    }
  });

  app.post("/api/markets/:marketId/checklists", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const body = { ...req.body, marketId: req.params.marketId };
      if (!body.checkDate) {
        body.checkDate = getTodayDateString();
      }
      const today = getTodayDateString();
      if (body.checkDate !== today) {
        return res.status(403).json({ error: "Checklists can only be created for today's date" });
      }
      if (body.completedAt) {
        const resolvedCompletedBy = resolveManagerName(req, body.completedBy);
        if (resolvedCompletedBy) body.completedBy = resolvedCompletedBy;
      }
      if (body.startedAt) {
        const resolvedStartedBy = resolveManagerName(req, body.startedBy);
        if (resolvedStartedBy) body.startedBy = resolvedStartedBy;
      }
      const validatedData = insertMarketChecklistSchema.parse(body);
      const checklist = await storage.createChecklist(validatedData);
      io.to(`market_${req.params.marketId}`).to("staff").emit("checklist:created", { marketId: req.params.marketId });
      res.status(201).json(checklist);
    } catch (error: unknown) {
      console.error("Error creating checklist:", error);
      if (error instanceof Error && error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid checklist data", details: (error as Error & { errors: unknown[] }).errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to create checklist" });
    }
  });

  app.patch("/api/checklists/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const existing = await storage.getChecklistById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Checklist not found" });
      }
      const today = getTodayDateString();
      const effectiveDate = existing.checkDate || today;
      if (effectiveDate !== today) {
        return res.status(403).json({ error: "Checklists can only be modified on the current day" });
      }
      const incoming = { ...req.body };
      if (incoming.completedAt) {
        const resolvedCompletedBy = resolveManagerName(req, incoming.completedBy);
        if (resolvedCompletedBy) incoming.completedBy = resolvedCompletedBy;
      }
      if (incoming.startedAt) {
        const resolvedStartedBy = resolveManagerName(req, incoming.startedBy);
        if (resolvedStartedBy) incoming.startedBy = resolvedStartedBy;
      }
      const validatedData = sanitizeObject(insertMarketChecklistSchema.partial().parse(incoming));
      if (!existing.checkDate) {
        validatedData.checkDate = today;
      }
      const checklist = await storage.updateChecklist(req.params.id, validatedData);
      if (!checklist) {
        return res.status(404).json({ error: "Checklist not found" });
      }
      io.to(`market_${checklist.marketId}`).to("staff").emit("checklist:updated", { marketId: checklist.marketId });
      res.json(checklist);
    } catch (error: unknown) {
      console.error("Error updating checklist:", error);
      if (error instanceof Error && error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: (error as Error & { errors: unknown[] }).errors });
      }
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to update checklist" });
    }
  });

  app.get("/api/daily-summaries", requireStaff, async (_req, res) => {
    try {
      const summaries = await storage.getAllDailySummaries();
      res.json(summaries);
    } catch (error) {
      console.error("Error fetching all daily summaries:", error);
      res.status(500).json({ error: "Failed to fetch daily summaries" });
    }
  });

  app.get("/api/markets/:marketId/daily-summary", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const date = req.query.date as string | undefined;
      const summary = await storage.getDailySummaryByMarketId(req.params.marketId, date);
      res.json(summary || null);
    } catch (error) {
      console.error("Error fetching daily summary:", error);
      res.status(500).json({ error: "Failed to fetch daily summary" });
    }
  });

  app.post("/api/markets/:marketId/daily-summary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const dailyBody = { ...req.body };
      const resolvedSubmittedBy = resolveManagerName(req, dailyBody.submittedBy);
      if (resolvedSubmittedBy) dailyBody.submittedBy = resolvedSubmittedBy;
      const validatedData = insertDailySummarySchema.parse({
        ...dailyBody,
        marketId: req.params.marketId
      });
      const summary = await storage.createDailySummary(validatedData);
      io.to(`market_${req.params.marketId}`).to("staff").emit("daily-summary:created", { marketId: req.params.marketId });
      res.status(201).json(summary);
    } catch (error: any) {
      console.error("Error creating daily summary:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid daily summary data", details: error.errors });
      res.status(500).json({ error: error instanceof Error ? error.message : "Failed to create daily summary" });
    }
  });

  app.patch("/api/daily-summaries/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const dailyPatchBody = { ...req.body };
      if (dailyPatchBody.submittedBy !== undefined) {
        const resolvedSubmittedBy = resolveManagerName(req, dailyPatchBody.submittedBy);
        if (resolvedSubmittedBy) dailyPatchBody.submittedBy = resolvedSubmittedBy;
      }
      const validatedData = sanitizeObject(insertDailySummarySchema.partial().parse(dailyPatchBody));
      const summary = await storage.updateDailySummary(req.params.id, validatedData);
      if (!summary) {
        return res.status(404).json({ error: "Daily summary not found" });
      }
      io.to(`market_${summary.marketId}`).to("staff").emit("daily-summary:updated", { marketId: summary.marketId });
      res.json(summary);
    } catch (error: any) {
      console.error("Error updating daily summary:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update daily summary" });
    }
  });

  app.get("/api/markets/:marketId/bomb-checks", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const checkDate = req.query.date as string | undefined;
      const checks = await storage.getBombChecksByMarketId(req.params.marketId, checkDate);
      res.json(checks);
    } catch (error) {
      console.error("Error fetching bomb checks:", error);
      res.status(500).json({ error: "Failed to fetch bomb checks" });
    }
  });

  const bombCheckBodySchema = insertBombCheckSchema.omit({ marketId: true });

  app.post("/api/markets/:marketId/bomb-checks", requireStaff, validateParams(marketIdParamsSchema), validateBody(bombCheckBodySchema), async (req, res) => {
    try {
      const bombBody = { ...req.body };
      const resolvedCheckedBy = resolveManagerName(req, bombBody.checkedBy);
      if (resolvedCheckedBy) bombBody.checkedBy = resolvedCheckedBy;
      const validatedData = sanitizeObject(insertBombCheckSchema.parse({
        ...bombBody,
        marketId: req.params.marketId,
      }));
      const check = await storage.createBombCheck(validatedData);
      io.to(`market_${req.params.marketId}`).to("staff").emit("bomb-check:created", { marketId: req.params.marketId });
      res.status(201).json(check);
    } catch (error: any) {
      console.error("Error creating bomb check:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      if (error.code === "23505") return res.status(409).json({ error: "This hour has already been checked" });
      res.status(400).json({ error: "Failed to record bomb check" });
    }
  });

  app.get("/api/markets/:marketId/summary-data", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const marketId = req.params.marketId;
      const date = req.query.date as string | undefined;
      const market = await storage.getMarketById(marketId);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }

      const effectiveDate = date || market.date;

      const safeQuery = async <T>(fn: () => Promise<T>, fallback: T, label: string): Promise<T> => {
        try {
          return await fn();
        } catch (err) {
          console.error(`Summary data: ${String(label).replace(/[\r\n]/g, " ").slice(0, 100)} query failed, using fallback:`, err);
          return fallback;
        }
      };

      const invitations = await safeQuery(() => storage.getInvitationsByMarketId(marketId), [] as TraderMarketInvitation[], "invitations");
      const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");

      if (market.status === "upcoming" || market.status === "live") {
        await Promise.all(
          acceptedInvitations.map(inv =>
            safeQuery(() => storage.ensureExpectedCheckInsForTrader(inv.traderId), undefined, `ensure check-ins ${inv.traderId}`)
          )
        );
      }

      const [checkIns, diaryEntries, allDiaryEntries, checklists, existingSummary, bombChecksList] = await Promise.all([
        safeQuery(() => storage.getCheckInsByMarketId(marketId, effectiveDate), [] as TraderCheckIn[], "check-ins"),
        safeQuery(() => storage.getDiaryEntriesByMarketId(marketId, effectiveDate), [] as SiteDiaryEntry[], "diary entries"),
        safeQuery(() => storage.getDiaryEntriesByMarketId(marketId), [] as SiteDiaryEntry[], "all diary entries"),
        safeQuery(() => storage.getChecklistsByMarketId(marketId, effectiveDate), [] as MarketChecklist[], "checklists"),
        safeQuery(() => storage.getDailySummaryByMarketId(marketId, effectiveDate), null as DailySummary | null, "existing summary"),
        safeQuery(() => storage.getBombChecksByMarketId(marketId, effectiveDate), [] as BombCheck[], "bomb checks")
      ]);

      let category = null;
      if (market.categoryId) {
        category = await safeQuery(() => storage.getMarketCategoryById(market.categoryId!), null as MarketCategory | null, "category");
      }

      const marketDays: { date: string; hasSubmittedSummary: boolean }[] = [];
      const startDate = new Date(market.date + "T00:00:00");
      const endDate = market.endDate ? new Date(market.endDate + "T00:00:00") : startDate;
      if (endDate > startDate) {
        const current = new Date(startDate);
        while (current <= endDate) {
          const dayStr = current.toISOString().split("T")[0];
          marketDays.push({ date: dayStr, hasSubmittedSummary: false });
          current.setDate(current.getDate() + 1);
        }
        const daySummaries = await Promise.all(
          marketDays.map(d => safeQuery(() => storage.getDailySummaryByMarketId(marketId, d.date), null as DailySummary | null, `day summary ${d.date}`))
        );
        marketDays.forEach((d, i) => { d.hasSubmittedSummary = !!daySummaries[i]; });
      }

      const checkInTraderIds = checkIns.map(c => c.traderId);
      const invitedTraderIds = acceptedInvitations.map(inv => inv.traderId);
      const allTraderIds = Array.from(new Set([...checkInTraderIds, ...invitedTraderIds]));
      const tradersList = await safeQuery(() => storage.getTradersByIds(allTraderIds), [] as Trader[], "traders");
      const tradersMap = Object.fromEntries(tradersList.map(t => [t.id, t]));

      const checkInsWithTraders = checkIns.map(checkIn => ({
        ...checkIn,
        trader: tradersMap[checkIn.traderId] || null
      }));

      const attendanceList = acceptedInvitations.map(inv => {
        const checkIn = checkIns.find(c => c.traderId === inv.traderId);
        const trader = tradersMap[inv.traderId];
        return {
          traderId: inv.traderId,
          traderName: trader?.businessName || "Unknown Trader",
          stallNumber: inv.stallNumber || checkIn?.stallNumber || null,
          status: checkIn?.status || "expected",
          checkedInAt: checkIn?.checkedInAt || null,
        };
      });

      // Incidents shown for this report date = incidents whose `createdAt`
      // OR `resolvedAt` falls on the report date (Europe/London day boundary).
      // This means an incident logged on day 1 and resolved on day 3 of a
      // multi-day market shows up on day 1's report (logged) and on day 3's
      // (resolved), and not on the days in between.
      const incidentEntries = allDiaryEntries.filter((e: SiteDiaryEntry) => {
        if (e.category !== "incident") return false;
        return isWithinUkDay(e.createdAt, effectiveDate)
          || isWithinUkDay(e.resolvedAt, effectiveDate);
      });

      const openingWithStart = checklists.find((c: MarketChecklist) => c.type === "opening" && c.startedAt);
      const marketStart = openingWithStart
        ? { startedAt: openingWithStart.startedAt, startedBy: openingWithStart.startedBy }
        : null;

      res.json({
        market,
        category,
        checkIns: checkInsWithTraders,
        attendanceList,
        incidents: incidentEntries,
        diaryEntries,
        checklists,
        existingSummary,
        bombChecks: bombChecksList,
        marketStart,
        marketDays
      });
    } catch (error) {
      console.error("Error fetching summary data:", error);
      res.status(500).json({ error: "Failed to fetch summary data" });
    }
  });

  app.get("/api/markets/:marketId/checklist-summary", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const marketId = req.params.marketId;
      const date = req.query.date as string | undefined;

      const [checkIns, diaryEntries] = await Promise.all([
        storage.getCheckInsByMarketId(marketId, date),
        storage.getDiaryEntriesByMarketId(marketId, date),
      ]);

      const uniqueTraderIds = new Set(
        checkIns.filter(c => c.status === 'checked-in').map(c => c.traderId)
      );
      const tradersAttended = uniqueTraderIds.size;
      const incidentEntries = diaryEntries.filter(e => e.category === "incident");

      res.json({
        tradersAttended,
        incidentsCount: incidentEntries.length,
      });
    } catch (error) {
      console.error("Error fetching checklist summary:", error);
      res.status(500).json({ error: "Failed to fetch checklist summary" });
    }
  });

  const DEFAULT_EQUIPMENT: string[] = [
    "Broom",
    "Tool Box 1",
    "Tool Box 2",
    "Long Trolley 1",
    "Long Trolley 2",
    "Long Trolley 3",
    "Electric Cables 5m",
    "Electric Cables 10m x2",
  ];

  app.get("/api/categories/:categoryId/equipment", requireStaff, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      let items = await storage.getEquipmentByMarketId(req.params.categoryId);
      if (items.length === 0) {
        const seeds: InsertEquipment[] = DEFAULT_EQUIPMENT.map((name, i) => ({
          marketId: req.params.categoryId,
          name,
          status: "yes",
          sortOrder: i,
        }));
        items = await storage.bulkCreateEquipment(seeds);
      }
      res.json(items);
    } catch (error) {
      console.error("Error fetching equipment:", error);
      res.status(500).json({ error: "Failed to fetch equipment" });
    }
  });

  app.post("/api/categories/:categoryId/equipment", requireStaff, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      const existing = await storage.getEquipmentByMarketId(req.params.categoryId);
      const validatedData = sanitizeObject(insertEquipmentSchema.parse({
        ...req.body,
        marketId: req.params.categoryId,
        sortOrder: existing.length,
      }));
      const item = await storage.createEquipment(validatedData);
      io.to("staff").emit("equipment:created", { categoryId: req.params.categoryId });
      res.status(201).json(item);
    } catch (error: any) {
      console.error("Error creating equipment:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to create equipment" });
    }
  });

  const updateEquipmentSchema = insertEquipmentSchema.pick({ status: true, notes: true, name: true }).partial();

  app.patch("/api/equipment/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(updateEquipmentSchema.parse(req.body));
      const item = await storage.updateEquipment(req.params.id, validatedData);
      if (!item) {
        return res.status(404).json({ error: "Equipment not found" });
      }
      io.to("staff").emit("equipment:updated", { equipmentId: req.params.id, categoryId: item.marketId });
      res.json(item);
    } catch (error: any) {
      console.error("Error updating equipment:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update equipment" });
    }
  });

  app.delete("/api/equipment/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const deletedItem = await storage.deleteEquipment(req.params.id);
      if (!deletedItem) {
        return res.status(404).json({ error: "Equipment not found" });
      }
      io.to("staff").emit("equipment:deleted", { equipmentId: req.params.id, categoryId: deletedItem.marketId });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting equipment:", error);
      res.status(500).json({ error: "Failed to delete equipment" });
    }
  });

  // Gear Requests
  app.get("/api/categories/:categoryId/gear-requests", requireStaff, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      const requests = await storage.getGearRequestsByMarketId(req.params.categoryId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching gear requests:", error);
      res.status(500).json({ error: "Failed to fetch gear requests" });
    }
  });

  app.post("/api/categories/:categoryId/gear-requests", requireStaff, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertGearRequestSchema.parse({
        ...req.body,
        marketId: req.params.categoryId,
        requestedBy: req.session.user?.entityId || null,
      }));
      const request = await storage.createGearRequest(validatedData);
      io.to("staff").emit("gear-request:created", { categoryId: req.params.categoryId });
      res.status(201).json(request);
    } catch (error: any) {
      console.error("Error creating gear request:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to create gear request" });
    }
  });

  const updateGearRequestSchema = insertGearRequestSchema.pick({ status: true, itemName: true, notes: true }).partial();

  app.patch("/api/categories/:categoryId/gear-requests/:id", requireStaff, validateParams(categoryIdAndIdParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(updateGearRequestSchema.parse(req.body));
      const request = await storage.updateGearRequest(req.params.id, req.params.categoryId, validatedData);
      if (!request) {
        return res.status(404).json({ error: "Gear request not found" });
      }
      io.to("staff").emit("gear-request:updated", { categoryId: req.params.categoryId });
      res.json(request);
    } catch (error: any) {
      console.error("Error updating gear request:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update gear request" });
    }
  });

  app.delete("/api/categories/:categoryId/gear-requests/:id", requireStaff, validateParams(categoryIdAndIdParamsSchema), async (req, res) => {
    try {
      const deleted = await storage.deleteGearRequest(req.params.id, req.params.categoryId);
      if (!deleted) {
        return res.status(404).json({ error: "Gear request not found" });
      }
      io.to("staff").emit("gear-request:deleted", { categoryId: req.params.categoryId });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting gear request:", error);
      res.status(500).json({ error: "Failed to delete gear request" });
    }
  });

  app.get("/api/markets/:marketId/compliance", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const marketId = req.params.marketId;
      const invitations = await storage.getInvitationsByMarketId(marketId);
      const seenTraderIds = new Set<string>();
      const acceptedInvitations = invitations.filter(inv => {
        if (inv.status !== "accepted") return false;
        if (seenTraderIds.has(inv.traderId)) return false;
        seenTraderIds.add(inv.traderId);
        return true;
      });

      const now = new Date().toISOString().split("T")[0];

      const allTraders = await storage.getAllTraders();
      const traderMap = new Map(allTraders.map(t => [t.id, t]));

      const allDocs = await storage.getAllComplianceDocuments();
      const docsByTrader = new Map<string, typeof allDocs>();
      for (const doc of allDocs) {
        const existing = docsByTrader.get(doc.traderId) || [];
        existing.push(doc);
        docsByTrader.set(doc.traderId, existing);
      }

      const traderCompliance = acceptedInvitations.map((inv) => {
          const docs = docsByTrader.get(inv.traderId) || [];
          const trader = traderMap.get(inv.traderId);

          const docsByType: Record<string, { status: string; expiryDate: string | null }> = {};
          for (const doc of docs) {
            docsByType[doc.documentType] = { status: doc.status, expiryDate: doc.expiryDate };
          }

          const documents = DOCUMENT_TYPES.map(docType => {
            const doc = docsByType[docType];
            let status: "approved" | "missing" | "pending" | "rejected" | "expired" = "missing";
            if (doc) {
              if (doc.status === "approved") {
                const isExpired = doc.expiryDate && doc.expiryDate < now;
                status = isExpired ? "expired" : "approved";
              } else if (doc.status === "pending") {
                status = "pending";
              } else if (doc.status === "rejected") {
                status = "rejected";
              }
            }
            return { documentType: docType, status };
          });

          const isCompliant = documents.every(d => d.status === "approved");

          return {
            traderId: inv.traderId,
            businessName: trader?.businessName || "Unknown",
            isCompliant,
            documents,
          };
      });

      const compliantCount = traderCompliance.filter(t => t.isCompliant).length;
      const totalCount = traderCompliance.length;

      res.json({
        compliantCount,
        totalCount,
        traders: traderCompliance,
      });
    } catch (error) {
      console.error("Error fetching market compliance:", error);
      res.status(500).json({ error: "Failed to fetch market compliance" });
    }
  });
}

