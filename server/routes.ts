import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { io } from "./index";
import { requiresAuth, requireOrganiser, requireStaff, enforceTraderScope, verifyAuth0Credentials } from "./auth";
import { authLimiter, uploadLimiter, expensiveOpLimiter, reauthLimiter, inviteTokenLimiter } from "./rateLimit";
import { 
  insertTraderSchema, insertMarketSchema, 
  insertTraderMarketInvitationSchema, insertMarketCategorySchema, insertTraderCategoryAccessSchema, 
  insertStallSchema, insertMessageTemplateSchema, insertTraderApplicationSchema,
  insertTraderCheckInSchema, insertMarketIncidentSchema, insertSiteDiaryEntrySchema, 
  insertMarketChecklistSchema, insertDailySummarySchema,
  insertComplianceDocumentSchema, DOCUMENT_TYPES, insertTraderInterestRequestSchema,
  updateInvitationDetailsSchema, insertTraderStaffSchema, insertStaffInductionSchema,
  DocumentType, insertStaffMemberSchema,
  insertScorecardFeedbackSchema, insertScorecardNoteSchema,
  insertTraderNoteSchema, insertOrganiserNotificationSchema,
  insertTraderNotificationSchema, insertMarketBroadcastSchema
} from "@shared/schema";
import { parseDocument, isDocumentExpiringSoon, isDocumentExpired } from "./services/documentParser";
import { sendStaffInviteEmail, sendTraderInviteEmail } from "./resend";
import { createAuth0User, getAuth0UserByEmail } from "./auth0Management";
import { z } from "zod";
import type { Request } from "express";
import {
  sanitizeString, sanitizeObject, zodUUID, zodEmail, zodSafeString,
  validateBody, validateParams, validateFilename, ALLOWED_MIME_TYPES,
  zodErrorHandler, idParamsSchema, traderIdParamsSchema, marketIdParamsSchema,
  threadIdParamsSchema, categoryIdParamsSchema, staffIdParamsSchema,
  organiserIdParamsSchema, traderIdAndMarketIdParamsSchema,
  traderIdAndCategoryIdParamsSchema, marketIdAndDocIdParamsSchema,
  marketIdAndTraderIdParamsSchema, idAndDocumentTypeParamsSchema,
  marketIdAndTypeParamsSchema, tokenParamsSchema, UUID_REGEX
} from "./validation";

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});
import { parseISO, isToday, isBefore, startOfDay } from "date-fns";
import type { Request, Response } from "express";

function isTraderRole(req: Request): boolean {
  return req.session.user?.role === "trader";
}

function getSessionTraderId(req: Request): string | undefined {
  return req.session.user?.role === "trader" ? req.session.user.entityId : undefined;
}

function denyAccess(res: Response): void {
  res.status(403).json({ error: "Access denied" });
}

function computeMarketStatus(market: { status: string; date: string; endDate?: string | null }): string {
  if (market.status === 'cancelled') return 'cancelled';
  const today = startOfDay(new Date());
  const eventDate = startOfDay(parseISO(market.date));
  const finalDate = market.endDate ? startOfDay(parseISO(market.endDate)) : eventDate;
  if (isToday(eventDate) || isToday(finalDate) || (today >= eventDate && today <= finalDate)) return 'live';
  if (isBefore(finalDate, today)) return 'completed';
  return 'upcoming';
}

function withAutoStatus<T extends { status: string; date: string; endDate?: string | null }>(market: T): T {
  return { ...market, status: computeMarketStatus(market) };
}

async function hasExpiredDocuments(traderId: string): Promise<{ hasExpired: boolean; expiredDocs: string[] }> {
  const docs = await storage.getDocumentsByTraderId(traderId);
  const expiredDocs: string[] = [];
  const DOCUMENT_TYPE_LABELS: Record<string, string> = {
    insurance: 'Insurance', food_hygiene_certificate: 'Food Hygiene Certificate',
    haccp: 'HACCP', risk_assessment: 'Risk Assessment', fire_risk_assessment: 'Fire Risk Assessment',
    food_business_registration: 'Food Business Registration', food_hygiene_rating: 'Food Hygiene Rating',
    gas_safety_certificate: 'Gas Safety Certificate', pat_certificate: 'PAT Certificate'
  };
  for (const doc of docs) {
    if (doc.expiryDate && isDocumentExpired(doc.expiryDate)) {
      expiredDocs.push(DOCUMENT_TYPE_LABELS[doc.documentType] || doc.documentType);
    }
  }
  return { hasExpired: expiredDocs.length > 0, expiredDocs };
}

const documentConfirmSchema = z.object({
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expiryDate must be in YYYY-MM-DD format").optional().nullable(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "issueDate must be in YYYY-MM-DD format").optional().nullable(),
  extractedBusinessName: z.string().optional().nullable(),
  coverageAmount: z.string().optional().nullable(),
  insurerName: z.string().optional().nullable(),
  policyNumber: z.string().optional().nullable(),
  insuredPartyName: z.string().optional().nullable(),
  certificateNumber: z.string().optional().nullable(),
  issuingAuthority: z.string().optional().nullable(),
  hygieneRating: z.string().optional().nullable(),
  engineerName: z.string().optional().nullable(),
});

import type { InsertActivityLog } from "@shared/schema";

async function logActivity(data: Omit<InsertActivityLog, 'actorType'> & { actorType?: string }) {
  try {
    await storage.createActivityLog({
      actionType: data.actionType,
      description: data.description,
      actorType: data.actorType || 'organiser',
      actorName: data.actorName || null,
      targetType: data.targetType || null,
      targetId: data.targetId || null,
      targetName: data.targetName || null,
      metadata: data.metadata || null,
    });
  } catch (err) {
    console.error("Failed to write activity log:", err);
  }
}

import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage_config = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `doc-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({ 
  storage: storage_config,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, DOCX allowed.'));
    }
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Invalid file MIME type. File content does not match expected type.'));
    }
    cb(null, true);
  }
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/push/vapid-key", (_req, res) => {
    const vapidKey = process.env.VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      return res.status(503).json({ error: "Push notifications not configured" });
    }
    res.json({ publicKey: vapidKey });
  });

  app.post("/api/push/subscribe", requiresAuth, async (req, res) => {
    try {
      const { subscription } = req.body;
      if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return res.status(400).json({ error: "Invalid subscription data" });
      }

      const user = req.session.user;
      if (!user?.role || !user?.entityId) {
        return res.status(400).json({ error: "Unable to determine user role" });
      }

      const data: any = {
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
      };

      if (user.role === 'trader') {
        data.traderId = user.entityId;
      } else if (user.role === 'organiser' || user.role === 'market_manager') {
        data.staffMemberId = user.entityId;
      } else {
        return res.status(400).json({ error: "Unable to determine user role" });
      }

      await storage.savePushSubscription(data);
      res.json({ success: true });
    } catch (error) {
      console.error("Error saving push subscription:", error);
      res.status(500).json({ error: "Failed to save subscription" });
    }
  });

  app.delete("/api/push/unsubscribe", requiresAuth, async (req, res) => {
    try {
      const { endpoint } = req.body;
      if (!endpoint) {
        return res.status(400).json({ error: "Endpoint required" });
      }
      const user = req.session.user;
      if (!user?.entityId || !user?.role) {
        return res.status(400).json({ error: "Unable to determine user" });
      }
      await storage.deletePushSubscriptionForUser(endpoint, user.entityId, user.role);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing push subscription:", error);
      res.status(500).json({ error: "Failed to remove subscription" });
    }
  });

  app.get("/api/auth/setup-available", async (_req, res) => {
    try {
      const staffList = await storage.getAllStaffMembers();
      const hasAuth0User = staffList.some(s => s.auth0UserId);
      res.json({ available: !hasAuth0User });
    } catch (error) {
      console.error("Error checking setup availability:", error);
      res.json({ available: false });
    }
  });

  app.post("/api/auth/setup", authLimiter, async (req, res) => {
    try {
      const staffList = await storage.getAllStaffMembers();
      const hasAuth0User = staffList.some(s => s.auth0UserId);
      if (hasAuth0User) {
        return res.status(403).json({ error: "Setup has already been completed. Please sign in." });
      }

      const setupSchema = z.object({
        name: z.string().min(1, "Name is required").max(200),
        email: z.string().email("Valid email is required").max(254),
        password: z.string().min(8, "Password must be at least 8 characters").max(128),
      });
      const parsed = setupSchema.parse(req.body);
      const name = sanitizeString(parsed.name);
      const email = parsed.email.toLowerCase().trim();
      const password = parsed.password;

      const emailCheck = await storage.isEmailInUse(email);
      if (emailCheck.inUse) {
        return res.status(409).json({ error: `This email is already in use by an existing ${emailCheck.usedBy}.` });
      }

      let auth0UserId: string | undefined;
      try {
        const auth0Result = await createAuth0User({ email, password, name });
        auth0UserId = auth0Result.user_id;
      } catch (auth0Error: any) {
        console.error("Failed to create Auth0 user during setup:", auth0Error);
        const message = auth0Error?.message || auth0Error?.error_description || auth0Error?.body?.message || "Failed to create account";
        const statusCode = auth0Error?.statusCode || 0;
        if (statusCode === 409 || message.includes("already exists") || message.includes("The user already exists")) {
          const existing = await getAuth0UserByEmail(email);
          if (existing) {
            auth0UserId = existing.user_id;
          } else {
            return res.status(500).json({ error: "Account exists in Auth0 but could not be retrieved. Please try again." });
          }
        } else {
          return res.status(500).json({ error: "Failed to create account. Please try again." });
        }
      }

      const crypto = await import("crypto");
      const inviteToken = crypto.randomBytes(32).toString("hex");

      const newStaff = await storage.createStaffMember({
        name,
        email,
        inviteToken,
        role: "organiser",
        canApproveDocuments: true,
        canManageWaitlist: true,
        canManageMarkets: true,
        inviteStatus: "accepted",
        profileCompleted: true,
        auth0UserId,
      });

      req.session.user = {
        sub: auth0UserId || email,
        email,
        name,
        role: "organiser" as const,
        entityId: newStaff.id,
      };

      res.json({ success: true, user: req.session.user });
    } catch (error: any) {
      console.error("Setup error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Please fill in all fields correctly." });
      }
      res.status(500).json({ error: "Setup failed" });
    }
  });

  // Activity log routes
  app.get("/api/activity-logs", requireOrganiser, async (req, res) => {
    try {
      const paginationSchema = z.object({
        limit: z.coerce.number().int().min(1).max(200).default(50),
        offset: z.coerce.number().int().min(0).default(0),
        traderId: z.string().uuid().optional(),
      });
      const { limit, offset, traderId } = paginationSchema.parse(req.query);
      if (traderId) {
        const logs = await storage.getActivityLogsByTraderId(traderId);
        return res.json({ logs, total: logs.length });
      }
      const [logs, count] = await Promise.all([
        storage.getActivityLogs(limit, offset),
        storage.getActivityLogCount()
      ]);
      res.json({ logs, total: count });
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ error: "Failed to fetch activity logs" });
    }
  });

  // Trader routes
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
    } catch (error) {
      console.error("Error creating trader:", error);
      res.status(400).json({ error: "Invalid trader data" });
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

  // Market categories routes (market brands/venues)
  app.get("/api/market-categories", requiresAuth, async (_req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching market categories:", error);
      res.status(500).json({ error: "Failed to fetch market categories" });
    }
  });

  app.get("/api/market-categories/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching market category:", error);
      res.status(500).json({ error: "Failed to fetch market category" });
    }
  });

  app.post("/api/market-categories", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketCategorySchema.parse(req.body));
      const category = await storage.createMarketCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating market category:", error);
      res.status(400).json({ error: "Invalid market category data" });
    }
  });

  app.patch("/api/market-categories/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketCategorySchema.partial().parse(req.body));
      const category = await storage.updateMarketCategory(req.params.id, validatedData);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.json(category);
    } catch (error: any) {
      console.error("Error updating market category:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update market category" });
    }
  });

  app.delete("/api/market-categories/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteMarketCategory(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Market category not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market category:", error);
      res.status(500).json({ error: "Failed to delete market category" });
    }
  });

  app.post("/api/market-categories/:id/upload-document", requireStaff, validateParams(idParamsSchema), uploadLimiter, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const { documentType } = req.body;
      if (!documentType || !['market_manual', 'code_of_conduct'].includes(documentType)) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        return res.status(400).json({ error: "documentType must be 'market_manual' or 'code_of_conduct'" });
      }

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        return res.status(404).json({ error: "Market category not found" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      const fileName = req.file.originalname;

      const oldUrl = documentType === 'market_manual' ? category.marketManualUrl : category.codeOfConductUrl;
      if (oldUrl) {
        const oldPath = path.join(uploadsDir, path.basename(oldUrl));
        try { if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath); } catch (e) { /* ignore */ }
      }

      const updateData = documentType === 'market_manual'
        ? { marketManualUrl: fileUrl, marketManualFileName: fileName }
        : { codeOfConductUrl: fileUrl, codeOfConductFileName: fileName };

      const updated = await storage.updateMarketCategory(req.params.id, updateData);
      res.json(updated);
    } catch (error) {
      console.error("Error uploading market category document:", error);
      res.status(500).json({ error: "Failed to upload document" });
    }
  });

  app.delete("/api/market-categories/:id/document/:documentType", requireStaff, validateParams(idAndDocumentTypeParamsSchema), async (req, res) => {
    try {
      const { documentType } = req.params;
      if (!['market_manual', 'code_of_conduct'].includes(documentType)) {
        return res.status(400).json({ error: "Invalid document type" });
      }

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }

      const fileUrl = documentType === 'market_manual' ? category.marketManualUrl : category.codeOfConductUrl;
      if (fileUrl) {
        const filePath = path.join(uploadsDir, path.basename(fileUrl));
        try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
      }

      const updateData = documentType === 'market_manual'
        ? { marketManualUrl: null, marketManualFileName: null }
        : { codeOfConductUrl: null, codeOfConductFileName: null };

      const updated = await storage.updateMarketCategory(req.params.id, updateData as any);
      res.json(updated);
    } catch (error) {
      console.error("Error deleting market category document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  // Markets routes (new unified system)
  app.get("/api/markets", requiresAuth, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const allMarkets = await storage.getAllMarkets(limit, offset);
      res.json(allMarkets.map(withAutoStatus));
    } catch (error) {
      console.error("Error fetching markets:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  app.get("/api/markets/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const market = await storage.getMarketById(req.params.id);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      let category = null;
      if (market.categoryId) {
        category = await storage.getMarketCategoryById(market.categoryId);
      }
      res.json({
        ...withAutoStatus(market),
        categoryDetails: category ? {
          marketManualUrl: category.marketManualUrl,
          marketManualFileName: category.marketManualFileName,
          codeOfConductUrl: category.codeOfConductUrl,
          codeOfConductFileName: category.codeOfConductFileName,
        } : null,
      });
    } catch (error) {
      console.error("Error fetching market:", error);
      res.status(500).json({ error: "Failed to fetch market" });
    }
  });

  app.get("/api/markets/organiser/:organiserId", requireStaff, validateParams(organiserIdParamsSchema), async (req, res) => {
    try {
      const organiserMarkets = await storage.getMarketsByOrganiserId(req.params.organiserId);
      res.json(organiserMarkets.map(withAutoStatus));
    } catch (error) {
      console.error("Error fetching organiser markets:", error);
      res.status(500).json({ error: "Failed to fetch organiser markets" });
    }
  });

  app.get("/api/markets/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const traderMarkets = await storage.getMarketsForTrader(req.params.traderId);
      res.json(traderMarkets.map(withAutoStatus));
    } catch (error) {
      console.error("Error fetching trader markets:", error);
      res.status(500).json({ error: "Failed to fetch trader markets" });
    }
  });

  app.get("/api/markets/trader/:traderId/accepted", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const acceptedMarkets = await storage.getAcceptedMarketsForTrader(req.params.traderId);
      const enrichedMarkets = await Promise.all(
        acceptedMarkets.map(async (market) => {
          let categoryDetails = null;
          if (market.categoryId) {
            const category = await storage.getMarketCategoryById(market.categoryId);
            if (category) {
              categoryDetails = {
                marketManualUrl: category.marketManualUrl,
                marketManualFileName: category.marketManualFileName,
                codeOfConductUrl: category.codeOfConductUrl,
                codeOfConductFileName: category.codeOfConductFileName,
              };
            }
          }
          return { ...withAutoStatus(market), categoryDetails };
        })
      );
      res.json(enrichedMarkets);
    } catch (error) {
      console.error("Error fetching accepted markets:", error);
      res.status(500).json({ error: "Failed to fetch accepted markets" });
    }
  });

  app.get("/api/markets/trader/:traderId/relevant", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const relevantMarkets = await storage.getRelevantMarketsForTrader(req.params.traderId);
      const enrichedMarkets = await Promise.all(
        relevantMarkets.map(async ({ market, invitationStatus }) => {
          let categoryDetails = null;
          if (market.categoryId) {
            const category = await storage.getMarketCategoryById(market.categoryId);
            if (category) {
              categoryDetails = {
                marketManualUrl: category.marketManualUrl,
                marketManualFileName: category.marketManualFileName,
                codeOfConductUrl: category.codeOfConductUrl,
                codeOfConductFileName: category.codeOfConductFileName,
              };
            }
          }
          return { ...withAutoStatus(market), categoryDetails, invitationStatus };
        })
      );
      res.json(enrichedMarkets);
    } catch (error) {
      console.error("Error fetching relevant markets:", error);
      res.status(500).json({ error: "Failed to fetch relevant markets" });
    }
  });

  app.post("/api/markets", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketSchema.parse(req.body));
      const market = await storage.createMarket(validatedData);
      await logActivity({
        actionType: 'market_created',
        description: `Market "${market.name}" created for ${market.date}`,
        targetType: 'market',
        targetId: market.id,
        targetName: market.name,
      });
      res.status(201).json(withAutoStatus(market));
    } catch (error) {
      console.error("Error creating market:", error);
      res.status(400).json({ error: "Invalid market data" });
    }
  });

  app.patch("/api/markets/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketSchema.partial().parse(req.body));
      const market = await storage.updateMarket(req.params.id, validatedData);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      res.json(withAutoStatus(market));
    } catch (error: any) {
      console.error("Error updating market:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update market" });
    }
  });

  app.get("/api/markets/:marketId/emergency-info", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const market = await storage.getMarketById(req.params.marketId);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      if (!market.categoryId) {
        return res.json({ emergencyContacts: null, keyLocations: null, quickReference: null });
      }
      const category = await storage.getMarketCategoryById(market.categoryId);
      if (!category) {
        return res.json({ emergencyContacts: null, keyLocations: null, quickReference: null });
      }
      res.json({
        emergencyContacts: category.emergencyContacts || null,
        keyLocations: category.keyLocations || null,
        quickReference: category.quickReference || null,
      });
    } catch (error) {
      console.error("Error fetching emergency info:", error);
      res.status(500).json({ error: "Failed to fetch emergency info" });
    }
  });

  app.post("/api/organiser/verify-password", requireOrganiser, reauthLimiter, async (req, res) => {
    try {
      const verifySchema = z.object({ password: z.string().min(1).max(128) });
      const { password } = verifySchema.parse(req.body);
      const email = req.session.user!.email;

      const result = await verifyAuth0Credentials(email, password);
      if (!result.success) {
        return res.status(403).json({ error: result.error || "Incorrect password" });
      }

      res.json({ verified: true });
    } catch (error) {
      res.status(500).json({ error: "Verification failed" });
    }
  });

  app.post("/api/markets/:id/cancel", requireOrganiser, validateParams(idParamsSchema), reauthLimiter, async (req, res) => {
    try {
      const cancelSchema = z.object({
        password: z.string().min(1).max(128),
        reason: z.string().max(2000).optional(),
        sendMessage: z.boolean().optional(),
        messageContent: z.string().max(5000).optional(),
      });
      const { password, reason, sendMessage, messageContent } = cancelSchema.parse(req.body);
      const email = req.session.user!.email;

      const result = await verifyAuth0Credentials(email, password);
      if (!result.success) {
        return res.status(403).json({ error: result.error || "Incorrect password" });
      }

      const market = await storage.updateMarket(req.params.id, {
        status: "cancelled",
        cancellationReason: reason || null,
      });

      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }

      await logActivity({
        actionType: 'market_cancelled',
        description: `Market "${market.name}" cancelled${reason ? `: ${reason}` : ''}`,
        targetType: 'market',
        targetId: market.id,
        targetName: market.name,
      });

      if (sendMessage && messageContent) {
        const interestRequests = await storage.getInterestRequestsByMarketId(req.params.id);
        const traderIdSet = new Set(
          interestRequests
            .filter((r) => r.status === "accepted")
            .map((r) => r.traderId)
        );
        const acceptedTraderIds = Array.from(traderIdSet);

        if (acceptedTraderIds.length > 0) {
          const message = await storage.createMessage({
            subject: `Event Cancelled: ${market.name}`,
            content: messageContent,
            category: "alert",
            recipientCount: acceptedTraderIds.length,
            status: "sent",
            scheduledFor: null,
            sentAt: new Date(),
          });

          for (const traderId of acceptedTraderIds) {
            await storage.createTraderMessage({
              traderId,
              messageId: message.id,
              isRead: false,
              isAcknowledged: false,
            });

            await storage.createTraderNotification({
              traderId,
              type: "message",
              title: "Event Cancelled",
              content: `${market.name} has been cancelled`,
              relatedId: message.id,
              isRead: false,
            });

            io.to(`trader_${traderId}`).emit("message:created", { traderId, messageId: message.id });
            io.to(`trader_${traderId}`).emit("notifications:updated", { type: "trader", traderId });
          }
        }
      }

      res.json(market);
    } catch (error) {
      console.error("Error cancelling market:", error);
      res.status(500).json({ error: "Failed to cancel event" });
    }
  });

  app.delete("/api/markets/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteMarket(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Market not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market:", error);
      res.status(500).json({ error: "Failed to delete market" });
    }
  });

  // Market document routes
  app.get("/api/markets/:marketId/documents", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const docs = await storage.getMarketDocuments(req.params.marketId);
      res.json(docs);
    } catch (error) {
      console.error("Error fetching market documents:", error);
      res.status(500).json({ error: "Failed to fetch market documents" });
    }
  });

  app.post("/api/markets/:marketId/documents", requireStaff, validateParams(marketIdParamsSchema), uploadLimiter, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const { documentType } = req.body;
      if (!documentType) {
        return res.status(400).json({ error: "Document type is required" });
      }
      const fileUrl = `/uploads/${req.file.filename}`;
      const doc = await storage.createMarketDocument({
        marketId: req.params.marketId,
        documentType,
        fileName: req.file.originalname,
        fileUrl,
      });
      res.status(201).json(doc);
    } catch (error) {
      console.error("Error uploading market document:", error);
      res.status(500).json({ error: "Failed to upload market document" });
    }
  });

  app.delete("/api/markets/:marketId/documents/:docId", requireStaff, validateParams(marketIdAndDocIdParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteMarketDocument(req.params.docId);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market document:", error);
      res.status(500).json({ error: "Failed to delete market document" });
    }
  });

  // Trader market invitations routes
  app.get("/api/invitations/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByMarketId(req.params.marketId);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching market invitations:", error);
      res.status(500).json({ error: "Failed to fetch market invitations" });
    }
  });

  app.get("/api/invitations/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByTraderId(req.params.traderId);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching trader invitations:", error);
      res.status(500).json({ error: "Failed to fetch trader invitations" });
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

  app.post("/api/invitations", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderMarketInvitationSchema.parse(req.body));
      
      if (!validatedData.stallNumber || !validatedData.stallNumber.trim()) {
        return res.status(400).json({ error: "Stall number is required when inviting a trader" });
      }
      validatedData.stallNumber = validatedData.stallNumber.trim();
      
      const { hasExpired, expiredDocs } = await hasExpiredDocuments(validatedData.traderId);
      if (hasExpired) {
        return res.status(400).json({ 
          error: `Cannot book trader - expired documents: ${expiredDocs.join(', ')}. The trader must upload renewed documents before they can be booked.`
        });
      }
      
      const invitation = await storage.createInvitation(validatedData);
      
      // Create notification for the trader
      const market = await storage.getMarketById(invitation.marketId);
      if (market) {
        const stallInfo = invitation.stallNumber ? ` You have been assigned stall ${invitation.stallNumber}.` : '';
        const msgContent = `You have been invited to trade at ${market.name} on ${market.date}.${stallInfo} Please check your invitations to respond.`;
        
        // Create message
        const newMessage = await storage.createMessage({
          subject: `Market Invitation - ${market.name}`,
          content: msgContent,
          category: 'general',
          recipientCount: 1,
          status: 'sent',
          sentAt: new Date()
        });
        await storage.createTraderMessage({
          traderId: invitation.traderId,
          messageId: newMessage.id
        });
        
        // Create notification
        await storage.createTraderNotification({
          traderId: invitation.traderId,
          type: 'market_invitation',
          title: 'Market Invitation',
          content: `You've been invited to ${market.name} on ${market.date}.${stallInfo}`,
          relatedId: invitation.marketId,
          isRead: false
        });
        
        // Broadcast for live sync
        io.to(`trader_${invitation.traderId}`).emit('notifications:updated', { type: 'trader', traderId: invitation.traderId });
      }
      
      const trader = await storage.getTraderById(invitation.traderId);
      const marketForLog = await storage.getMarketById(invitation.marketId);
      await logActivity({
        actionType: 'invitation_sent',
        description: `Invitation sent to "${trader?.businessName || 'Unknown'}" for "${marketForLog?.name || 'Unknown market'}"`,
        targetType: 'invitation',
        targetId: invitation.id,
        targetName: trader?.businessName || undefined,
      });
      
      res.status(201).json(invitation);
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(400).json({ error: "Invalid invitation data" });
    }
  });

  app.patch("/api/invitations/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInvitationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertTraderMarketInvitationSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
        delete (validatedData as any).marketId;
      }
      const invitation = await storage.updateInvitation(req.params.id, validatedData);
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.json(invitation);
    } catch (error: any) {
      console.error("Error updating invitation:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update invitation" });
    }
  });

  app.delete("/api/invitations/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteInvitation(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  app.delete("/api/invitations/trader/:traderId/market/:marketId", requireStaff, validateParams(traderIdAndMarketIdParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteInvitationByTraderAndMarket(req.params.traderId, req.params.marketId);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  app.patch("/api/invitations/:id/details", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInvitationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const parseResult = updateInvitationDetailsSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request body", details: parseResult.error.errors });
      }
      
      const { productsToSell, arrivalTime, staffCount, assignedStaffIds, specialRequests } = parseResult.data;
      
      if (assignedStaffIds && assignedStaffIds.length > 0) {
        const existing = await storage.getInvitationById(req.params.id);
        if (existing) {
          const market = await storage.getMarketById(existing.marketId);
          if (market?.categoryId) {
            for (const staffId of assignedStaffIds) {
              const staffMember = await storage.getStaffById(staffId);
              if (!staffMember || staffMember.traderId !== existing.traderId) {
                return res.status(400).json({ error: `Invalid staff member: ${staffId}` });
              }
              const inductions = await storage.getInductionsByStaffId(staffId);
              const categoryInduction = inductions.find(ind => ind.categoryId === market.categoryId);
              if (!categoryInduction || categoryInduction.status !== 'completed') {
                return res.status(400).json({ error: `Staff member "${staffMember.name}" has not completed induction for this market category` });
              }
            }
          }
        }
      }
      
      const invitation = await storage.updateInvitation(req.params.id, {
        productsToSell,
        arrivalTime,
        staffCount,
        assignedStaffIds,
        specialRequests,
        detailsSubmittedAt: new Date()
      });
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.json(invitation);
    } catch (error) {
      console.error("Error updating invitation details:", error);
      res.status(500).json({ error: "Failed to update invitation details" });
    }
  });

  // Trader interest request routes
  app.get("/api/interest-requests/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const requests = await storage.getInterestRequestsByTraderId(req.params.traderId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const requests = await storage.getInterestRequestsByMarketId(req.params.marketId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/all", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const requests = await storage.getAllInterestRequests(limit, offset);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching all interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/pending", requireStaff, async (_req, res) => {
    try {
      const requests = await storage.getPendingInterestRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching pending interest requests:", error);
      res.status(500).json({ error: "Failed to fetch pending interest requests" });
    }
  });

  app.get("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      if (isTraderRole(req) && request.traderId !== req.session.user!.entityId) return denyAccess(res);
      res.json(request);
    } catch (error) {
      console.error("Error fetching interest request:", error);
      res.status(500).json({ error: "Failed to fetch interest request" });
    }
  });

  app.post("/api/interest-requests", requiresAuth, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderInterestRequestSchema.parse(req.body));
      if (isTraderRole(req) && validatedData.traderId !== req.session.user!.entityId) return denyAccess(res);
      // Check if trader already has a pending request for this market
      const existing = await storage.getInterestRequestByTraderAndMarket(validatedData.traderId, validatedData.marketId);
      if (existing) {
        return res.status(400).json({ error: "You have already registered interest in this market" });
      }
      
      const request = await storage.createInterestRequest(validatedData);
      
      const [trader, market] = await Promise.all([
        storage.getTraderById(validatedData.traderId),
        storage.getMarketById(validatedData.marketId)
      ]);
      if (trader && market) {
        await storage.createOrganiserNotification({
          type: 'application',
          title: 'New Interest Request',
          content: `${trader.businessName} has registered interest in ${market.name}`,
          traderId: trader.id,
          traderName: trader.businessName,
          relatedId: request.id
        });
      }
      
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating interest request:", error);
      res.status(500).json({ error: "Failed to create interest request" });
    }
  });

  app.patch("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInterestRequestById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertTraderInterestRequestSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
        delete (validatedData as any).marketId;
      }
      const request = await storage.updateInterestRequest(req.params.id, validatedData);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      res.json(request);
    } catch (error: any) {
      console.error("Error updating interest request:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update interest request" });
    }
  });

  // Accept interest request - creates an invitation automatically
  app.post("/api/interest-requests/:id/accept", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      
      const { hasExpired, expiredDocs } = await hasExpiredDocuments(request.traderId);
      if (hasExpired) {
        return res.status(400).json({ 
          error: `Cannot accept - trader has expired documents: ${expiredDocs.join(', ')}. The trader must upload renewed documents first.`
        });
      }
      
      const acceptSchema = z.object({
        stallNumber: z.string().max(50).optional(),
        message: z.string().max(5000).optional(),
      });
      const { stallNumber, message } = acceptSchema.parse(req.body);
      
      const updatedRequest = await storage.updateInterestRequest(req.params.id, {
        status: 'accepted',
        organiserResponse: message ? sanitizeString(message) : 'Your interest has been accepted!',
        assignedStallNumber: stallNumber ? sanitizeString(stallNumber) : undefined
      });
      
      // Create an invitation for the trader
      await storage.createInvitation({
        traderId: request.traderId,
        marketId: request.marketId,
        stallNumber: stallNumber,
        status: 'pending'
      });
      
      // Notify the trader via message
      const market = await storage.getMarketById(request.marketId);
      if (market) {
        const msgContent = message || `Great news! Your interest in ${market.name} has been accepted. You have been assigned stall ${stallNumber}. Please check your invitations to confirm.`;
        const newMessage = await storage.createMessage({
          subject: `Interest Accepted - ${market.name}`,
          content: msgContent,
          category: 'general',
          recipientCount: 1,
          status: 'sent',
          sentAt: new Date()
        });
        await storage.createTraderMessage({
          traderId: request.traderId,
          messageId: newMessage.id
        });
        
        // Create a notification for the trader
        await storage.createTraderNotification({
          traderId: request.traderId,
          type: 'market_invitation',
          title: `Market Request Accepted`,
          content: `Your interest in ${market.name} has been accepted! You've been assigned stall ${stallNumber}.`,
          relatedId: request.marketId,
          isRead: false
        });
        
        // Broadcast for live sync
        io.to(`trader_${request.traderId}`).to('staff').emit('interest-request:updated', { traderId: request.traderId, requestId: request.id, status: 'accepted' });
        io.to(`trader_${request.traderId}`).emit('notifications:updated', { type: 'trader', traderId: request.traderId });
      }
      
      const [trader, marketForLog] = await Promise.all([
        storage.getTraderById(request.traderId),
        storage.getMarketById(request.marketId)
      ]);
      await logActivity({
        actionType: 'interest_accepted',
        description: `Interest request from "${trader?.businessName || 'Unknown'}" accepted for "${marketForLog?.name || 'Unknown'}"`,
        targetType: 'interest_request',
        targetId: request.id,
        targetName: trader?.businessName || undefined,
      });
      
      res.json(updatedRequest);
    } catch (error) {
      console.error("Error accepting interest request:", error);
      res.status(500).json({ error: "Failed to accept interest request" });
    }
  });

  // Reject interest request
  app.post("/api/interest-requests/:id/reject", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      
      const rejectSchema = z.object({ message: z.string().max(5000).optional() });
      const { message } = rejectSchema.parse(req.body);
      
      const updatedRequest = await storage.updateInterestRequest(req.params.id, {
        status: 'rejected',
        organiserResponse: message ? sanitizeString(message) : 'Unfortunately, we cannot accommodate your request at this time.'
      });
      
      // Notify the trader via message
      const market = await storage.getMarketById(request.marketId);
      if (market) {
        const msgContent = message || `We regret to inform you that your interest request for ${market.name} could not be accommodated at this time.`;
        const newMessage = await storage.createMessage({
          subject: `Interest Request Update - ${market.name}`,
          content: msgContent,
          category: 'general',
          recipientCount: 1,
          status: 'sent',
          sentAt: new Date()
        });
        await storage.createTraderMessage({
          traderId: request.traderId,
          messageId: newMessage.id
        });
        
        // Create a notification for the trader
        await storage.createTraderNotification({
          traderId: request.traderId,
          type: 'market_rejected',
          title: `Market Request Update`,
          content: `Your interest request for ${market.name} could not be accommodated at this time.`,
          relatedId: request.marketId,
          isRead: false
        });
        
        // Broadcast for live sync
        io.to(`trader_${request.traderId}`).to('staff').emit('interest-request:updated', { traderId: request.traderId, requestId: request.id, status: 'rejected' });
        io.to(`trader_${request.traderId}`).emit('notifications:updated', { type: 'trader', traderId: request.traderId });
      }
      
      const [trader, marketForLog] = await Promise.all([
        storage.getTraderById(request.traderId),
        storage.getMarketById(request.marketId)
      ]);
      await logActivity({
        actionType: 'interest_rejected',
        description: `Interest request from "${trader?.businessName || 'Unknown'}" rejected for "${marketForLog?.name || 'Unknown'}"`,
        targetType: 'interest_request',
        targetId: request.id,
        targetName: trader?.businessName || undefined,
      });
      
      res.json(updatedRequest);
    } catch (error) {
      console.error("Error rejecting interest request:", error);
      res.status(500).json({ error: "Failed to reject interest request" });
    }
  });

  app.delete("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInterestRequestById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const success = await storage.deleteInterestRequest(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting interest request:", error);
      res.status(500).json({ error: "Failed to delete interest request" });
    }
  });

  // Trader Staff routes
  app.get("/api/traders/:traderId/staff", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const staff = await storage.getStaffByTraderId(req.params.traderId);
      res.json(staff);
    } catch (error) {
      console.error("Error fetching trader staff:", error);
      res.status(500).json({ error: "Failed to fetch staff" });
    }
  });

  app.get("/api/staff/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      if (isTraderRole(req) && staff.traderId !== req.session.user!.entityId) return denyAccess(res);
      res.json(staff);
    } catch (error) {
      console.error("Error fetching staff member:", error);
      res.status(500).json({ error: "Failed to fetch staff member" });
    }
  });

  app.post("/api/traders/:traderId/staff", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const data = sanitizeObject(insertTraderStaffSchema.parse({
        ...req.body,
        traderId: req.params.traderId
      }));
      const staff = await storage.createStaff(data);
      res.status(201).json(staff);
    } catch (error) {
      console.error("Error creating staff member:", error);
      res.status(500).json({ error: "Failed to create staff member" });
    }
  });

  app.patch("/api/staff/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getStaffById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertTraderStaffSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
      }
      const staff = await storage.updateStaff(req.params.id, validatedData);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json(staff);
    } catch (error: any) {
      console.error("Error updating staff member:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update staff member" });
    }
  });

  app.delete("/api/staff/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getStaffById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const deleted = await storage.deleteStaff(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting staff member:", error);
      res.status(500).json({ error: "Failed to delete staff member" });
    }
  });

  // Staff Induction routes
  app.get("/api/traders/:traderId/inductions", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const inductions = await storage.getInductionsByTraderId(req.params.traderId);
      res.json(inductions);
    } catch (error) {
      console.error("Error fetching inductions:", error);
      res.status(500).json({ error: "Failed to fetch inductions" });
    }
  });

  app.get("/api/traders/:traderId/staff/with-inductions/:categoryId", requiresAuth, validateParams(traderIdAndCategoryIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const { traderId, categoryId } = req.params;
      const staffMembers = await storage.getStaffByTraderId(traderId);
      const results = await Promise.all(
        staffMembers.map(async (member) => {
          const inductions = await storage.getInductionsByStaffId(member.id);
          const categoryInduction = inductions.find(ind => ind.categoryId === categoryId);
          return {
            ...member,
            inductionStatus: categoryInduction?.status || 'not_started',
          };
        })
      );
      res.json(results);
    } catch (error) {
      console.error("Error fetching staff with inductions:", error);
      res.status(500).json({ error: "Failed to fetch staff with inductions" });
    }
  });

  app.get("/api/staff/:staffId/inductions", requiresAuth, validateParams(staffIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const staffMember = await storage.getStaffById(req.params.staffId);
        if (!staffMember || staffMember.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const inductions = await storage.getInductionsByStaffId(req.params.staffId);
      res.json(inductions);
    } catch (error) {
      console.error("Error fetching staff inductions:", error);
      res.status(500).json({ error: "Failed to fetch staff inductions" });
    }
  });

  app.post("/api/inductions", requiresAuth, async (req, res) => {
    try {
      const data = sanitizeObject(insertStaffInductionSchema.parse(req.body));
      if (isTraderRole(req)) {
        const staffMember = await storage.getStaffById(data.staffId);
        if (!staffMember || staffMember.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const induction = await storage.createInduction(data);
      res.status(201).json(induction);
    } catch (error) {
      console.error("Error creating induction:", error);
      res.status(500).json({ error: "Failed to create induction" });
    }
  });

  app.patch("/api/inductions/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInductionById(req.params.id);
        if (!existing) return res.status(404).json({ error: "Induction not found" });
        const staffMember = await storage.getStaffById(existing.staffId);
        if (!staffMember || staffMember.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertStaffInductionSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).staffId;
      }
      const induction = await storage.updateInduction(req.params.id, validatedData);
      if (!induction) {
        return res.status(404).json({ error: "Induction not found" });
      }
      res.json(induction);
    } catch (error: any) {
      console.error("Error updating induction:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update induction" });
    }
  });

  app.delete("/api/inductions/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInductionById(req.params.id);
        if (!existing) return res.status(404).json({ error: "Induction not found" });
        const staffMember = await storage.getStaffById(existing.staffId);
        if (!staffMember || staffMember.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const deleted = await storage.deleteInduction(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Induction not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting induction:", error);
      res.status(500).json({ error: "Failed to delete induction" });
    }
  });

  // Market categories routes
  app.get("/api/categories", requiresAuth, async (_req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.get("/api/categories/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ error: "Failed to fetch category" });
    }
  });

  app.post("/api/categories", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketCategorySchema.parse(req.body));
      const category = await storage.createMarketCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(400).json({ error: "Invalid category data" });
    }
  });

  // Trader category access routes
  app.get("/api/category-access", requireStaff, async (_req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const access = await storage.getAllCategoryAccess();
      res.json(access);
    } catch (error) {
      console.error("Error fetching all category access:", error);
      res.status(500).json({ error: "Failed to fetch category access" });
    }
  });

  app.get("/api/category-access/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const access = await storage.getCategoryAccessByTraderId(req.params.traderId);
      res.json(access);
    } catch (error) {
      console.error("Error fetching trader category access:", error);
      res.status(500).json({ error: "Failed to fetch trader category access" });
    }
  });

  app.get("/api/category-access/category/:categoryId", requireStaff, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      const access = await storage.getCategoryAccessByCategoryId(req.params.categoryId);
      res.json(access);
    } catch (error) {
      console.error("Error fetching category traders:", error);
      res.status(500).json({ error: "Failed to fetch category traders" });
    }
  });

  app.get("/api/categories/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const categories = await storage.getCategoriesForTrader(req.params.traderId);
      res.json(categories);
    } catch (error) {
      console.error("Error fetching trader categories:", error);
      res.status(500).json({ error: "Failed to fetch trader categories" });
    }
  });

  app.post("/api/category-access", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderCategoryAccessSchema.parse(req.body));
      const access = await storage.createCategoryAccess(validatedData);
      res.status(201).json(access);
    } catch (error) {
      console.error("Error creating category access:", error);
      res.status(400).json({ error: "Invalid category access data" });
    }
  });

  app.delete("/api/category-access/trader/:traderId/category/:categoryId", requireStaff, validateParams(traderIdAndCategoryIdParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteCategoryAccess(req.params.traderId, req.params.categoryId);
      if (!success) {
        return res.status(404).json({ error: "Category access not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting category access:", error);
      res.status(500).json({ error: "Failed to delete category access" });
    }
  });

  // Stall routes
  app.get("/api/stalls/category/:categoryId", requiresAuth, validateParams(categoryIdParamsSchema), async (req, res) => {
    try {
      res.set('Cache-Control', 'no-store');
      const stallsList = await storage.getStallsByCategoryId(req.params.categoryId);
      if (isTraderRole(req)) {
        const myId = req.session.user!.entityId;
        const sanitized = stallsList.map(stall => {
          if (stall.traderId && stall.traderId !== myId) {
            return { ...stall, traderId: null, traderName: null };
          }
          return stall;
        });
        return res.json(sanitized);
      }
      res.json(stallsList);
    } catch (error) {
      console.error("Error fetching stalls:", error);
      res.status(500).json({ error: "Failed to fetch stalls" });
    }
  });

  app.get("/api/stalls/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const stall = await storage.getStallById(req.params.id);
      if (!stall) {
        return res.status(404).json({ error: "Stall not found" });
      }
      if (isTraderRole(req) && stall.traderId && stall.traderId !== req.session.user!.entityId) {
        return res.json({ ...stall, traderId: null, traderName: null });
      }
      res.json(stall);
    } catch (error) {
      console.error("Error fetching stall:", error);
      res.status(500).json({ error: "Failed to fetch stall" });
    }
  });

  app.post("/api/stalls", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertStallSchema.parse(req.body));
      const stall = await storage.createStall(validatedData);
      res.status(201).json(stall);
    } catch (error) {
      console.error("Error creating stall:", error);
      res.status(400).json({ error: "Invalid stall data" });
    }
  });

  app.patch("/api/stalls/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const updateSchema = insertStallSchema.partial();
      const validatedData = sanitizeObject(updateSchema.parse(req.body));
      const stall = await storage.updateStall(req.params.id, validatedData);
      if (!stall) {
        return res.status(404).json({ error: "Stall not found" });
      }
      res.json(stall);
    } catch (error) {
      console.error("Error updating stall:", error);
      res.status(400).json({ error: "Invalid stall data" });
    }
  });

  app.delete("/api/stalls/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteStall(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Stall not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting stall:", error);
      res.status(500).json({ error: "Failed to delete stall" });
    }
  });

  // Message template routes
  app.get("/api/message-templates", requireStaff, async (_req, res) => {
    try {
      const templates = await storage.getAllMessageTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching message templates:", error);
      res.status(500).json({ error: "Failed to fetch message templates" });
    }
  });

  app.get("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const template = await storage.getMessageTemplateById(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Error fetching message template:", error);
      res.status(500).json({ error: "Failed to fetch message template" });
    }
  });

  app.post("/api/message-templates", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMessageTemplateSchema.parse(req.body));
      const template = await storage.createMessageTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating message template:", error);
      res.status(400).json({ error: "Invalid message template data" });
    }
  });

  app.patch("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMessageTemplateSchema.partial().parse(req.body));
      const template = await storage.updateMessageTemplate(req.params.id, validatedData);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error: any) {
      console.error("Error updating message template:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update message template" });
    }
  });

  app.delete("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteMessageTemplate(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting message template:", error);
      res.status(500).json({ error: "Failed to delete message template" });
    }
  });

  // Message routes
  app.get("/api/messages", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const allMessages = await storage.getAllMessages(limit, offset);
      res.json(allMessages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.get("/api/messages/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const message = await storage.getMessageById(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error fetching message:", error);
      res.status(500).json({ error: "Failed to fetch message" });
    }
  });

  app.post("/api/messages/send", requireStaff, async (req, res) => {
    try {
      const sendMessageSchema = z.object({
        subject: z.string().min(1).max(500),
        content: z.string().min(1).max(10000),
        category: z.string().max(100).optional(),
        traderIds: z.array(z.string().max(100)).min(1).max(1000),
        scheduledFor: z.string().max(100).optional(),
      });
      const validated = sendMessageSchema.parse(req.body);
      const subject = sanitizeString(validated.subject);
      const content = sanitizeString(validated.content);
      const category = validated.category || 'general';
      const traderIds = validated.traderIds;
      const scheduledFor = validated.scheduledFor;
      
      const messageData = {
        subject,
        content,
        category,
        recipientCount: traderIds.length,
        status: scheduledFor ? 'scheduled' : 'sent',
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        sentAt: scheduledFor ? new Date(scheduledFor) : new Date(),
      };
      
      const message = await storage.createMessage(messageData);
      
      for (const traderId of traderIds) {
        await storage.createTraderMessage({
          traderId,
          messageId: message.id,
          isRead: false,
          isAcknowledged: false,
        });
        
        // Create a notification for the trader
        await storage.createTraderNotification({
          traderId,
          type: 'message',
          title: 'New Message',
          content: subject.length > 50 ? subject.substring(0, 50) + '...' : subject,
          relatedId: message.id,
          isRead: false
        });
        
        // Broadcast for live sync
        io.to(`trader_${traderId}`).emit('message:created', { traderId, messageId: message.id });
        io.to(`trader_${traderId}`).emit('notifications:updated', { type: 'trader', traderId });
      }
      
      await logActivity({
        actionType: 'message_sent',
        description: `Message "${subject}" sent to ${traderIds.length} trader${traderIds.length === 1 ? '' : 's'}`,
        targetType: 'message',
        targetId: message.id,
        targetName: subject,
      });
      
      res.status(201).json(message);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(400).json({ error: "Failed to send message" });
    }
  });

  // Trader inbox routes
  app.get("/api/trader-messages/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const messages = await storage.getTraderMessagesWithDetails(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching trader messages:", error);
      res.status(500).json({ error: "Failed to fetch trader messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/unread", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const messages = await storage.getUnreadTraderMessages(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching unread messages:", error);
      res.status(500).json({ error: "Failed to fetch unread messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/alerts", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const alerts = await storage.getUnacknowledgedAlerts(req.params.traderId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching unacknowledged alerts:", error);
      res.status(500).json({ error: "Failed to fetch unacknowledged alerts" });
    }
  });

  app.get("/api/trader-messages/:traderId/count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getUnreadCount(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.patch("/api/trader-messages/:id/read", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderMessageById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const message = await storage.markAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ error: "Failed to mark message as read" });
    }
  });

  app.patch("/api/trader-messages/:id/acknowledge", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderMessageById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const message = await storage.markAsAcknowledged(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error acknowledging message:", error);
      res.status(500).json({ error: "Failed to acknowledge message" });
    }
  });

  // Trader application routes
  app.get("/api/trader-applications", requireOrganiser, async (req, res) => {
    try {
      const querySchema = z.object({
        status: z.string().max(50).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(100),
        offset: z.coerce.number().int().min(0).default(0),
      });
      const { status, limit, offset } = querySchema.parse(req.query);
      let applications;
      if (status) {
        applications = await storage.getTraderApplicationsByStatus(status);
      } else {
        applications = await storage.getAllTraderApplicationsForList(limit, offset);
      }
      res.json(applications);
    } catch (error) {
      console.error("Error fetching trader applications:", error);
      res.status(500).json({ error: "Failed to fetch trader applications" });
    }
  });

  app.get("/api/trader-applications/duplicates", requireOrganiser, expensiveOpLimiter, async (_req, res) => {
    try {
      const allApplications = await storage.getAllTraderApplications();
      const allTraders = await storage.getAllTraders();

      const normalize = (val: string | null | undefined) => (val || '').trim().toLowerCase();

      const duplicateMap: Record<string, { 
        matchedFields: string[]; 
        matchedApplications: { id: string; companyName: string; fields: string[] }[];
        matchedTraders: { id: string; businessName: string; fields: string[] }[];
      }> = {};

      for (const app of allApplications) {
        const appName = normalize(app.contactName);
        const appEmail = normalize(app.email);
        const appPhone = normalize(app.phone);
        if (!appName && !appEmail && !appPhone) continue;

        const matchedFields: string[] = [];
        const matchedApplications: { id: string; companyName: string; fields: string[] }[] = [];
        const matchedTraders: { id: string; businessName: string; fields: string[] }[] = [];

        for (const other of allApplications) {
          if (other.id === app.id) continue;
          const fields: string[] = [];
          if (appName && normalize(other.contactName) === appName) fields.push('name');
          if (appEmail && normalize(other.email) === appEmail) fields.push('email');
          if (appPhone && normalize(other.phone) === appPhone) fields.push('phone');
          if (fields.length > 0) {
            matchedApplications.push({ id: other.id, companyName: other.companyName, fields });
            for (const f of fields) {
              if (!matchedFields.includes(f)) matchedFields.push(f);
            }
          }
        }

        for (const trader of allTraders) {
          const fields: string[] = [];
          if (appName && normalize(trader.contactName) === appName) fields.push('name');
          if (appEmail && normalize(trader.email) === appEmail) fields.push('email');
          if (appPhone && normalize(trader.phone) === appPhone) fields.push('phone');
          const traderEmails = (trader.emails || []).map(e => normalize(e));
          const traderPhones = (trader.phones || []).map(p => normalize(p));
          const traderNames = (trader.contactNames || []).map(n => normalize(n));
          if (appEmail && !fields.includes('email') && traderEmails.includes(appEmail)) fields.push('email');
          if (appPhone && !fields.includes('phone') && traderPhones.includes(appPhone)) fields.push('phone');
          if (appName && !fields.includes('name') && traderNames.includes(appName)) fields.push('name');
          if (fields.length > 0) {
            matchedTraders.push({ id: trader.id, businessName: trader.businessName, fields });
            for (const f of fields) {
              if (!matchedFields.includes(f)) matchedFields.push(f);
            }
          }
        }

        if (matchedFields.length > 0) {
          duplicateMap[app.id] = { matchedFields, matchedApplications, matchedTraders };
        }
      }

      res.json(duplicateMap);
    } catch (error) {
      console.error("Error checking duplicate applications:", error);
      res.status(500).json({ error: "Failed to check duplicates" });
    }
  });

  app.get("/api/trader-applications/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.json(application);
    } catch (error) {
      console.error("Error fetching trader application:", error);
      res.status(500).json({ error: "Failed to fetch trader application" });
    }
  });

  app.post("/api/trader-applications", async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderApplicationSchema.parse(req.body));

      const emailCheck = await storage.isEmailInUse(validatedData.email);
      if (emailCheck.inUse) {
        return res.status(409).json({ error: "This email address is already in use. If you already have an account, please sign in instead." });
      }

      const application = await storage.createTraderApplication(validatedData);

      try {
        await storage.createOrganiserNotification({
          type: 'application',
          title: 'New Trader Registration',
          content: `${validatedData.companyName || validatedData.contactName} has submitted a new trader application`,
          traderName: validatedData.companyName || validatedData.contactName,
          relatedId: application.id
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
      } catch (notifError) {
        console.error("Failed to create registration notification:", notifError);
      }

      res.status(201).json(application);
    } catch (error) {
      console.error("Error creating trader application:", error);
      res.status(400).json({ error: "Invalid application data" });
    }
  });

  app.patch("/api/trader-applications/:id/status", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const statusUpdateSchema = z.object({
        status: z.enum(['pending', 'saved', 'approved', 'rejected']),
        automatedMessage: z.object({
          subject: z.string().min(1).max(500),
          content: z.string().min(1).max(10000),
        }).optional(),
        primaryTag: z.string().max(100).optional(),
        subTags: z.union([z.string().max(2000), z.array(z.string().max(100))]).optional(),
      });
      const { status, automatedMessage, primaryTag, subTags } = statusUpdateSchema.parse(req.body);
      
      const existingApplication = await storage.getTraderApplicationById(req.params.id);
      if (!existingApplication) {
        return res.status(404).json({ error: "Application not found" });
      }

      const tagData = primaryTag ? { primaryTag: sanitizeString(primaryTag), subTags: typeof subTags === 'string' ? sanitizeString(subTags) : JSON.stringify(subTags?.map(t => sanitizeString(t))) } : undefined;
      const application = await storage.updateTraderApplicationStatus(req.params.id, status, tagData);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      if (automatedMessage && (status === 'rejected' || status === 'saved')) {
        await storage.createApplicationMessage({
          applicationId: req.params.id,
          contactName: existingApplication.contactName,
          email: existingApplication.email,
          subject: sanitizeString(automatedMessage.subject),
          content: sanitizeString(automatedMessage.content),
          messageType: status === 'rejected' ? 'rejection' : 'repository',
          sentAt: new Date(),
        });
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating application status:", error);
      res.status(500).json({ error: "Failed to update application status" });
    }
  });

  app.post("/api/trader-applications/:id/approve", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      const approveSchema = z.object({
        primaryTag: z.string().max(100).optional(),
        subTags: z.union([z.string().max(2000), z.array(z.string().max(100))]).optional(),
      });
      const { primaryTag, subTags } = approveSchema.parse(req.body || {});

      const stallSizeMap: Record<string, string> = {
        'stall': 'medium',
        'small': 'small',
        'medium': 'medium',
        'large': 'large',
        'extra-large': 'extra-large',
        'truck': 'large',
        'trailer': 'large',
      };
      
      const traderData: any = {
        businessName: application.companyName,
        contactName: application.contactName,
        email: application.email,
        phone: application.phone,
        contactNames: [application.contactName],
        emails: [application.email],
        phones: [application.phone],
        category: application.proposedOffer.substring(0, 50),
        status: "active" as const,
        markets: application.selectedMarkets,
        
        description: application.uniqueDescription,
        websiteUrl: application.website || undefined,
        instagram: application.socialMedia || undefined,
        foodSpecialization: application.proposedOffer,
        
        stallSize: stallSizeMap[application.stallPreference] || 'medium',
        powerRequirements: application.powerRequirements,
        gasUsage: application.gasUsage === 'yes',
        vehicleDimensions: application.vehicleDimensions || undefined,
        
        experience: application.experience || undefined,
        tradingDates: application.tradingDates || undefined,
        qualityStandards: application.qualityStandards || [],
      };

      if (primaryTag) traderData.primaryTag = primaryTag;
      if (subTags) traderData.subTags = typeof subTags === 'string' ? subTags : JSON.stringify(subTags);

      const crypto = await import("crypto");
      const inviteToken = crypto.randomBytes(32).toString("hex");
      traderData.inviteToken = inviteToken;
      traderData.inviteStatus = "pending";

      const existingTrader = await storage.getTraderByEmail(application.email);
      if (existingTrader) {
        return res.status(409).json({ error: "A trader with this email already exists." });
      }

      const trader = await storage.createTrader(traderData);
      
      const tagData = primaryTag ? { primaryTag, subTags: typeof subTags === 'string' ? subTags : JSON.stringify(subTags) } : undefined;
      await storage.updateTraderApplicationStatus(req.params.id, 'approved', tagData);

      try {
        await sendTraderInviteEmail({
          to: application.email,
          traderName: application.contactName,
          businessName: application.companyName,
          inviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send trader invite email:", emailError);
      }

      await logActivity({
        actionType: 'application_approved',
        description: `Application from "${application.companyName}" approved and trader profile created`,
        targetType: 'trader',
        targetId: trader.id,
        targetName: application.companyName,
      });

      res.status(201).json({ trader, message: "Trader profile created and invite email sent" });
    } catch (error) {
      console.error("Error approving application:", error);
      res.status(500).json({ error: "Failed to approve application" });
    }
  });

  app.post("/api/traders/:traderId/resend-invite", requireOrganiser, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const trader = await storage.getTraderById(req.params.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      if (!trader.inviteToken) {
        return res.status(400).json({ error: "No invite token found for this trader" });
      }
      if (trader.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This trader has already accepted their invite" });
      }

      await sendTraderInviteEmail({
        to: trader.email,
        traderName: trader.contactName,
        businessName: trader.businessName,
        inviteToken: trader.inviteToken,
      });

      res.json({ message: "Invite email resent successfully" });
    } catch (error) {
      console.error("Error resending trader invite:", error);
      res.status(500).json({ error: "Failed to resend invite email" });
    }
  });

  app.delete("/api/trader-applications/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteTraderApplication(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting trader application:", error);
      res.status(500).json({ error: "Failed to delete trader application" });
    }
  });

  // Trader check-ins by trader ID (for organiser stats)
  app.get("/api/traders/:traderId/check-ins", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const checkIns = await storage.getCheckInsByTraderId(req.params.traderId);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching trader check-ins:", error);
      res.status(500).json({ error: "Failed to fetch trader check-ins" });
    }
  });

  // Market Manager - Trader Check-ins
  app.get("/api/markets/:marketId/check-ins", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const checkIns = await storage.getCheckInsByMarketId(req.params.marketId);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching check-ins:", error);
      res.status(500).json({ error: "Failed to fetch check-ins" });
    }
  });

  app.post("/api/markets/:marketId/check-ins", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const validatedData = insertTraderCheckInSchema.parse({
        ...req.body,
        marketId: req.params.marketId
      });
      const checkIn = await storage.createCheckIn(validatedData);
      res.status(201).json(checkIn);
    } catch (error) {
      console.error("Error creating check-in:", error);
      res.status(400).json({ error: "Invalid check-in data" });
    }
  });

  app.patch("/api/check-ins/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderCheckInSchema.partial().parse(req.body));
      const checkIn = await storage.updateCheckIn(req.params.id, validatedData);
      if (!checkIn) {
        return res.status(404).json({ error: "Check-in not found" });
      }
      res.json(checkIn);
    } catch (error: any) {
      console.error("Error updating check-in:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update check-in" });
    }
  });

  // Market Manager - Incidents
  app.get("/api/markets/:marketId/incidents", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const incidents = await storage.getIncidentsByMarketId(req.params.marketId);
      res.json(incidents);
    } catch (error) {
      console.error("Error fetching incidents:", error);
      res.status(500).json({ error: "Failed to fetch incidents" });
    }
  });

  app.post("/api/markets/:marketId/incidents", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const validatedData = insertMarketIncidentSchema.parse({
        ...req.body,
        marketId: req.params.marketId
      });
      const incident = await storage.createIncident(validatedData);
      res.status(201).json(incident);
    } catch (error) {
      console.error("Error creating incident:", error);
      res.status(400).json({ error: "Invalid incident data" });
    }
  });

  app.patch("/api/incidents/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketIncidentSchema.partial().parse(req.body));
      const incident = await storage.updateIncident(req.params.id, validatedData);
      if (!incident) {
        return res.status(404).json({ error: "Incident not found" });
      }
      res.json(incident);
    } catch (error: any) {
      console.error("Error updating incident:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update incident" });
    }
  });

  // Market Manager - Site Diary
  app.get("/api/markets/:marketId/diary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const entries = await storage.getDiaryEntriesByMarketId(req.params.marketId);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching diary entries:", error);
      res.status(500).json({ error: "Failed to fetch diary entries" });
    }
  });

  app.post("/api/markets/:marketId/diary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const validatedData = insertSiteDiaryEntrySchema.parse({
        ...req.body,
        marketId: req.params.marketId
      });
      const entry = await storage.createDiaryEntry(validatedData);
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating diary entry:", error);
      res.status(400).json({ error: "Invalid diary entry data" });
    }
  });

  // All checklists with market info (for history page)
  app.get("/api/checklists", requireStaff, async (req, res) => {
    try {
      const categoryId = req.query.categoryId as string | undefined;
      const checklists = await storage.getAllChecklistsWithMarketInfo(categoryId || undefined);
      res.json(checklists);
    } catch (error) {
      console.error("Error fetching all checklists:", error);
      res.status(500).json({ error: "Failed to fetch checklists" });
    }
  });

  // Market Manager - Checklists
  app.get("/api/markets/:marketId/checklists", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const checklists = await storage.getChecklistsByMarketId(req.params.marketId);
      res.json(checklists);
    } catch (error) {
      console.error("Error fetching checklists:", error);
      res.status(500).json({ error: "Failed to fetch checklists" });
    }
  });

  app.get("/api/markets/:marketId/checklists/:type", requireStaff, validateParams(marketIdAndTypeParamsSchema), async (req, res) => {
    try {
      const checklist = await storage.getChecklistByMarketAndType(req.params.marketId, req.params.type);
      res.json(checklist || null);
    } catch (error) {
      console.error("Error fetching checklist:", error);
      res.status(500).json({ error: "Failed to fetch checklist" });
    }
  });

  app.post("/api/markets/:marketId/checklists", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const validatedData = insertMarketChecklistSchema.parse({
        ...req.body,
        marketId: req.params.marketId
      });
      const checklist = await storage.createChecklist(validatedData);
      res.status(201).json(checklist);
    } catch (error) {
      console.error("Error creating checklist:", error);
      res.status(400).json({ error: "Invalid checklist data" });
    }
  });

  app.patch("/api/checklists/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketChecklistSchema.partial().parse(req.body));
      const checklist = await storage.updateChecklist(req.params.id, validatedData);
      if (!checklist) {
        return res.status(404).json({ error: "Checklist not found" });
      }
      res.json(checklist);
    } catch (error: any) {
      console.error("Error updating checklist:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update checklist" });
    }
  });

  // Organiser - All Daily Summaries
  app.get("/api/daily-summaries", requireStaff, async (_req, res) => {
    try {
      const summaries = await storage.getAllDailySummaries();
      res.json(summaries);
    } catch (error) {
      console.error("Error fetching all daily summaries:", error);
      res.status(500).json({ error: "Failed to fetch daily summaries" });
    }
  });

  // Market Manager - Daily Summary
  app.get("/api/markets/:marketId/daily-summary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const summary = await storage.getDailySummaryByMarketId(req.params.marketId);
      res.json(summary || null);
    } catch (error) {
      console.error("Error fetching daily summary:", error);
      res.status(500).json({ error: "Failed to fetch daily summary" });
    }
  });

  app.post("/api/markets/:marketId/daily-summary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const validatedData = insertDailySummarySchema.parse({
        ...req.body,
        marketId: req.params.marketId
      });
      const summary = await storage.createDailySummary(validatedData);
      res.status(201).json(summary);
    } catch (error) {
      console.error("Error creating daily summary:", error);
      res.status(400).json({ error: "Invalid daily summary data" });
    }
  });

  app.patch("/api/daily-summaries/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertDailySummarySchema.partial().parse(req.body));
      const summary = await storage.updateDailySummary(req.params.id, validatedData);
      if (!summary) {
        return res.status(404).json({ error: "Daily summary not found" });
      }
      res.json(summary);
    } catch (error: any) {
      console.error("Error updating daily summary:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update daily summary" });
    }
  });

  // Market Manager - Complete summary data in one call
  app.get("/api/markets/:marketId/summary-data", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const marketId = req.params.marketId;
      const [market, checkIns, incidents, diaryEntries, checklists, existingSummary, shiftSignIns] = await Promise.all([
        storage.getMarketById(marketId),
        storage.getCheckInsByMarketId(marketId),
        storage.getIncidentsByMarketId(marketId),
        storage.getDiaryEntriesByMarketId(marketId),
        storage.getChecklistsByMarketId(marketId),
        storage.getDailySummaryByMarketId(marketId),
        storage.getShiftSignInsByMarketId(marketId)
      ]);
      
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }

      // Get category if exists
      let category = null;
      if (market.categoryId) {
        category = await storage.getMarketCategoryById(market.categoryId);
      }

      // Get invited traders for this market (accepted invitations)
      const invitations = await storage.getInvitationsByMarketId(marketId);
      const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");

      // Get trader info for check-ins AND invited traders
      const checkInTraderIds = checkIns.map(c => c.traderId);
      const invitedTraderIds = acceptedInvitations.map(inv => inv.traderId);
      const allTraderIds = Array.from(new Set([...checkInTraderIds, ...invitedTraderIds]));
      const traders = await Promise.all(allTraderIds.map(id => storage.getTraderById(id)));
      const tradersMap = Object.fromEntries(traders.filter(Boolean).map(t => [t!.id, t]));

      const checkInsWithTraders = checkIns.map(checkIn => ({
        ...checkIn,
        trader: tradersMap[checkIn.traderId] || null
      }));

      // Build full attendance list: all invited traders with their check-in status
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

      res.json({
        market,
        category,
        checkIns: checkInsWithTraders,
        attendanceList,
        incidents,
        diaryEntries,
        checklists,
        existingSummary,
        shiftSignIns
      });
    } catch (error) {
      console.error("Error fetching summary data:", error);
      res.status(500).json({ error: "Failed to fetch summary data" });
    }
  });

  // Organiser notifications API
  app.get("/api/organiser-notifications", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const notifications = await storage.getAllOrganiserNotifications(limit, offset);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching organiser notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/organiser-notifications/unread", requireStaff, async (req, res) => {
    try {
      const notifications = await storage.getUnreadOrganiserNotifications();
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ error: "Failed to fetch unread notifications" });
    }
  });

  app.get("/api/organiser-notifications/count", requireStaff, async (req, res) => {
    try {
      const count = await storage.getOrganiserNotificationCount();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ error: "Failed to fetch notification count" });
    }
  });

  app.get("/api/organiser-notifications/message-count", requireStaff, async (req, res) => {
    try {
      const count = await storage.getOrganiserUnreadMessageCount();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread message count:", error);
      res.status(500).json({ error: "Failed to fetch unread message count" });
    }
  });

  app.post("/api/organiser-notifications", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertOrganiserNotificationSchema.parse(req.body));
      const notification = await storage.createOrganiserNotification(validatedData);
      io.to('staff').emit('notifications:updated', { type: 'organiser' });
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.patch("/api/organiser-notifications/:id/read", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const notification = await storage.markOrganiserNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/organiser-notifications/mark-all-read", requireStaff, async (_req, res) => {
    try {
      await storage.markAllOrganiserNotificationsAsRead();
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  // Trader notification routes
  app.get("/api/trader-notifications/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const notifications = await storage.getTraderNotifications(req.params.traderId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching trader notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/trader-notifications/:traderId/unread", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const notifications = await storage.getUnreadTraderNotifications(req.params.traderId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ error: "Failed to fetch unread notifications" });
    }
  });

  app.get("/api/trader-notifications/:traderId/count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getTraderNotificationCount(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ error: "Failed to fetch notification count" });
    }
  });

  app.post("/api/trader-notifications", requireStaff, async (req, res) => {
    try {
      const { insertTraderNotificationSchema } = await import("@shared/schema");
      const validationResult = insertTraderNotificationSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: "Invalid notification data", details: validationResult.error.flatten() });
      }
      const notification = await storage.createTraderNotification(validationResult.data);
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating trader notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.patch("/api/trader-notifications/:id/read", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderNotificationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const notification = await storage.markTraderNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/trader-notifications/:traderId/mark-all-read", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      await storage.markAllTraderNotificationsAsRead(req.params.traderId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  // Compliance document routes
  app.get("/api/documents/types", requiresAuth, async (_req, res) => {
    res.json(DOCUMENT_TYPES);
  });

  // Static routes must come before dynamic :id route
  app.get("/api/documents/pending", requireStaff, async (_req, res) => {
    try {
      const documents = await storage.getAllPendingDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching pending documents:", error);
      res.status(500).json({ error: "Failed to fetch pending documents" });
    }
  });

  app.get("/api/documents/expired", requireStaff, async (_req, res) => {
    try {
      const documents = await storage.getAllExpiredDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching expired documents:", error);
      res.status(500).json({ error: "Failed to fetch expired documents" });
    }
  });

  app.get("/api/documents/stats", requireStaff, async (_req, res) => {
    try {
      const stats = await storage.getDocumentStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching document stats:", error);
      res.status(500).json({ error: "Failed to fetch document stats" });
    }
  });

  app.get("/api/documents/compliance-map", requireStaff, async (_req, res) => {
    try {
      const map = await storage.getComplianceMap();
      res.json(map);
    } catch (error) {
      console.error("Error fetching compliance map:", error);
      res.status(500).json({ error: "Failed to fetch compliance map" });
    }
  });

  app.get("/api/documents/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const documents = await storage.getDocumentsByTraderId(req.params.traderId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching trader documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.get("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);
      res.json(document);
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  // File upload endpoint - handles actual file uploads with multer
  app.post("/api/documents/upload", requiresAuth, uploadLimiter, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const uploadDocSchema = z.object({
        traderId: z.string().min(1).max(100),
        documentType: z.enum(DOCUMENT_TYPES as unknown as [string, ...string[]]),
        expiryDate: z.string().max(50).optional(),
      });
      const parseResult = uploadDocSchema.safeParse(req.body);
      if (!parseResult.success) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        return res.status(400).json({ error: "Invalid upload data", details: parseResult.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
      }
      const { traderId, documentType, expiryDate } = parseResult.data;
      
      if (isTraderRole(req) && traderId !== req.session.user!.entityId) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        return denyAccess(res);
      }

      // Verify trader exists
      const trader = await storage.getTraderById(traderId);
      if (!trader) {
        try { fs.unlinkSync(req.file.path); } catch (e) { /* ignore */ }
        return res.status(404).json({ error: "Trader not found" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      const fileName = req.file.originalname;

      // Check if document of this type already exists for trader
      const existing = await storage.getDocumentByTraderAndType(traderId, documentType);

      if (existing) {
        // Delete old file if it exists
        if (existing.fileUrl) {
          const oldPath = path.join(uploadsDir, path.basename(existing.fileUrl));
          try {
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          } catch (e) { /* ignore file cleanup errors */ }
        }

        // Update existing document and reset expiry alert flags
        const updated = await storage.updateDocument(existing.id, {
          fileName,
          fileUrl,
          expiryDate: expiryDate || null,
          status: 'pending',
          alert30DaySent: false,
          alert7DaySent: false,
          alertExpiredSent: false,
        });

        await storage.createOrganiserNotification({
          type: 'document',
          title: 'Document Updated',
          content: `${trader.businessName} has updated their ${documentType.replace(/_/g, ' ')} document.`,
          traderId,
          traderName: trader.businessName,
          relatedId: existing.id
        });

        // Broadcast document update for live sync
        io.to(`trader_${traderId}`).to('staff').emit('document:updated', { traderId, documentId: existing.id });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });

        return res.json(updated);
      }

      // Create new document
      const document = await storage.createDocument({
        traderId,
        documentType,
        fileName,
        fileUrl,
        expiryDate: expiryDate || null
      });

      await storage.createOrganiserNotification({
        type: 'document',
        title: 'New Document Uploaded',
        content: `${trader.businessName} has uploaded a new ${documentType.replace(/_/g, ' ')} document for review.`,
        traderId,
        traderName: trader.businessName,
        relatedId: document.id
      });

      // Broadcast document create for live sync
      io.to(`trader_${traderId}`).to('staff').emit('document:created', { traderId, documentId: document.id });
      io.to('staff').emit('notifications:updated', { type: 'organiser' });

      const docLabel = documentType.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
      await logActivity({
        actionType: 'document_uploaded',
        description: `${trader.businessName} uploaded ${docLabel} document`,
        actorType: 'trader',
        actorName: trader.businessName,
        targetType: 'document',
        targetId: document.id,
        targetName: docLabel,
      });

      res.status(201).json(document);
    } catch (error) {
      console.error("Error uploading document:", error);
      // Clean up file on error
      try {
        if (req.file && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
      } catch (e) { /* ignore file cleanup errors */ }
      res.status(500).json({ error: "Failed to upload document" });
    }
  });

  app.post("/api/documents", requiresAuth, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertComplianceDocumentSchema.parse(req.body));
      
      if (isTraderRole(req) && validatedData.traderId !== req.session.user!.entityId) return denyAccess(res);
      
      // Verify trader exists
      const trader = await storage.getTraderById(validatedData.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      
      // Check if document of this type already exists for trader
      const existing = await storage.getDocumentByTraderAndType(
        validatedData.traderId, 
        validatedData.documentType
      );
      
      if (existing) {
        // Update existing document instead
        const updated = await storage.updateDocument(existing.id, {
          fileName: validatedData.fileName,
          fileUrl: validatedData.fileUrl,
          expiryDate: validatedData.expiryDate,
          status: 'pending' // Reset to pending on re-upload
        });
        
        // Create notification for organiser
        await storage.createOrganiserNotification({
          type: 'document',
          title: 'Document Updated',
          content: `${trader.businessName} has updated their ${validatedData.documentType.replace(/_/g, ' ')} document.`,
          traderId: validatedData.traderId,
          traderName: trader.businessName,
          relatedId: existing.id
        });
        
        return res.json(updated);
      }
      
      const document = await storage.createDocument(validatedData);
      
      // Create notification for organiser
      await storage.createOrganiserNotification({
        type: 'document',
        title: 'New Document Uploaded',
        content: `${trader.businessName} has uploaded a new ${validatedData.documentType.replace(/_/g, ' ')} document for review.`,
        traderId: validatedData.traderId,
        traderName: trader.businessName,
        relatedId: document.id
      });
      
      res.status(201).json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(400).json({ error: "Invalid document data" });
    }
  });

  app.patch("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getDocumentById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertComplianceDocumentSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
      }
      const document = await storage.updateDocument(req.params.id, validatedData);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json(document);
    } catch (error: any) {
      console.error("Error updating document:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  app.delete("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      // Verify document exists first
      const existingDoc = await storage.getDocumentById(req.params.id);
      if (!existingDoc) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (isTraderRole(req) && existingDoc.traderId !== req.session.user!.entityId) return denyAccess(res);
      
      const success = await storage.deleteDocument(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  app.post("/api/documents/:id/review", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const reviewSchema = z.object({
        status: z.enum(['approved', 'rejected']),
        reviewNotes: z.string().max(5000).optional(),
      });
      const { status, reviewNotes: rawReviewNotes } = reviewSchema.parse(req.body);
      const reviewNotes = rawReviewNotes ? sanitizeString(rawReviewNotes) : undefined;
      
      if (status === 'rejected' && (!reviewNotes || !reviewNotes.trim())) {
        return res.status(400).json({ error: "Review notes are required when rejecting a document" });
      }
      
      // Verify document exists
      const existingDoc = await storage.getDocumentById(req.params.id);
      if (!existingDoc) {
        return res.status(404).json({ error: "Document not found" });
      }
      
      if (status === 'approved' && existingDoc.expiryDate && isDocumentExpired(existingDoc.expiryDate)) {
        return res.status(400).json({ error: "Cannot approve an expired document. The trader must upload a new, valid document before it can be approved." });
      }
      
      const document = await storage.reviewDocument(req.params.id, status, reviewNotes);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      
      // Create a notification for the trader
      const docTypeName = document.documentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      await storage.createTraderNotification({
        traderId: document.traderId,
        type: status === 'approved' ? 'document_approved' : 'document_rejected',
        title: status === 'approved' ? `Document Approved` : `Document Needs Attention`,
        content: status === 'approved' 
          ? `Your ${docTypeName} document has been approved.`
          : `Your ${docTypeName} document was not approved. ${reviewNotes || 'Please check the feedback and resubmit.'}`,
        relatedId: document.id,
        isRead: false
      });
      
      // Broadcast for live sync
      io.to(`trader_${document.traderId}`).to('staff').emit('document:reviewed', { traderId: document.traderId, documentId: document.id, status });
      io.to(`trader_${document.traderId}`).emit('notifications:updated', { type: 'trader', traderId: document.traderId });
      
      const traderForLog = await storage.getTraderById(document.traderId);
      await logActivity({
        actionType: status === 'approved' ? 'document_approved' : 'document_rejected',
        description: `${docTypeName} document ${status} for "${traderForLog?.businessName || 'Unknown'}"`,
        targetType: 'document',
        targetId: document.id,
        targetName: traderForLog?.businessName || undefined,
      });
      
      res.json(document);
    } catch (error) {
      console.error("Error reviewing document:", error);
      res.status(500).json({ error: "Failed to review document" });
    }
  });

  // AI Document Parsing Endpoints
  
  // Trigger AI parsing for a document
  app.post("/api/documents/:id/parse", requiresAuth, validateParams(idParamsSchema), expensiveOpLimiter, async (req, res) => {
    try {
      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);

      // Update status to processing
      await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "processing",
      });

      // Parse the document using AI
      const extractedData = await parseDocument(
        document.documentType as DocumentType,
        document.fileUrl
      );

      // Update document with extracted data
      const updatedDoc = await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "completed",
        ...extractedData,
      });

      res.json(updatedDoc);
    } catch (error) {
      console.error("Error parsing document:", error);
      // Update status to failed
      await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "failed",
        aiExtractionError: error instanceof Error ? error.message : "Unknown error",
      });
      res.status(500).json({ error: "Failed to parse document" });
    }
  });

  // Confirm AI-extracted data (trader confirms/edits and saves)
  app.post("/api/documents/:id/confirm", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validationResult = documentConfirmSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid request data", 
          details: validationResult.error.format() 
        });
      }

      const extractedData = validationResult.data;

      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);

      const alertResetFields = extractedData.expiryDate !== undefined ? {
        alert30DaySent: false,
        alert7DaySent: false,
        alertExpiredSent: false,
      } : {};
      
      const updatedDoc = await storage.updateDocument(req.params.id, {
        confirmedByTrader: true,
        confirmedAt: new Date(),
        ...extractedData,
        ...alertResetFields,
      });

      // Broadcast for live sync
      io.to(`trader_${document.traderId}`).to('staff').emit('document:updated', { traderId: document.traderId, documentId: req.params.id });
      io.to('staff').emit('notifications:updated', { type: 'organiser' });

      res.json(updatedDoc);
    } catch (error) {
      console.error("Error confirming document:", error);
      res.status(500).json({ error: "Failed to confirm document" });
    }
  });

  // Get documents that are expiring soon (within 30 days)
  app.get("/api/documents/expiring", requireStaff, async (_req, res) => {
    try {
      const allDocuments = await storage.getAllComplianceDocuments();
      const expiringDocuments = allDocuments.filter((doc) => {
        if (!doc.expiryDate) return false;
        return isDocumentExpiringSoon(doc.expiryDate, 30);
      });

      // Group by trader for easier notification handling
      const byTrader = new Map<string, typeof expiringDocuments>();
      for (const doc of expiringDocuments) {
        if (!byTrader.has(doc.traderId)) {
          byTrader.set(doc.traderId, []);
        }
        byTrader.get(doc.traderId)!.push(doc);
      }

      res.json({
        documents: expiringDocuments,
        byTrader: Object.fromEntries(byTrader),
        count: expiringDocuments.length,
      });
    } catch (error) {
      console.error("Error fetching expiring documents:", error);
      res.status(500).json({ error: "Failed to fetch expiring documents" });
    }
  });

  // Get documents pending AI extraction confirmation
  app.get("/api/documents/pending-confirmation", requireStaff, async (_req, res) => {
    try {
      const allDocuments = await storage.getAllComplianceDocuments();
      const pendingConfirmation = allDocuments.filter(
        (doc) => doc.aiExtractionStatus === "completed" && !doc.confirmedByTrader
      );
      res.json(pendingConfirmation);
    } catch (error) {
      console.error("Error fetching documents pending confirmation:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  // Create expiry notifications for traders and organisers
  app.post("/api/documents/send-expiry-alerts", requireStaff, expensiveOpLimiter, async (_req, res) => {
    try {
      const allDocuments = await storage.getAllComplianceDocuments();
      const expiringDocuments = allDocuments.filter((doc) => {
        if (!doc.expiryDate) return false;
        return isDocumentExpiringSoon(doc.expiryDate, 30);
      });

      const notifications: Array<{ traderId: string; type: string; documentType: string; expiryDate: string }> = [];

      for (const doc of expiringDocuments) {
        // Create notification for trader
        const trader = await storage.getTraderById(doc.traderId);
        if (trader && doc.expiryDate) {
          const daysUntilExpiry = Math.floor(
            (new Date(doc.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );
          
          // Create organiser notification
          await storage.createOrganiserNotification({
            type: "document",
            title: `Document Expiring Soon: ${trader.businessName}`,
            content: `${doc.documentType} for ${trader.businessName} expires in ${daysUntilExpiry} days (${doc.expiryDate})`,
            traderId: doc.traderId,
            traderName: trader.businessName,
            relatedId: doc.id,
          });

          notifications.push({
            traderId: doc.traderId,
            type: "expiring",
            documentType: doc.documentType,
            expiryDate: doc.expiryDate,
          });
        }
      }

      res.json({
        message: `Sent ${notifications.length} expiry alerts`,
        notifications,
      });
    } catch (error) {
      console.error("Error sending expiry alerts:", error);
      res.status(500).json({ error: "Failed to send expiry alerts" });
    }
  });

  // Export traders endpoint - returns all data needed for CSV export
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

      // Create lookup maps for efficient data aggregation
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

  // Market Broadcast API - for quick comms to traders at a market
  app.get("/api/markets/:marketId/broadcasts", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const broadcasts = await storage.getBroadcastsByMarketId(req.params.marketId);
      res.json(broadcasts);
    } catch (error) {
      console.error("Error fetching market broadcasts:", error);
      res.status(500).json({ error: "Failed to fetch broadcasts" });
    }
  });

  app.post("/api/markets/:marketId/broadcasts", requireStaff, validateParams(marketIdParamsSchema), expensiveOpLimiter, async (req, res) => {
    try {
      const { marketId } = req.params;
      const broadcastSchema = z.object({
        message: z.string().min(1, "Message is required").max(5000),
        recipientGroup: z.string().max(100).optional(),
        channel: z.enum(['all', 'sms', 'push', 'whatsapp']).optional(),
        urgency: z.enum(['normal', 'urgent', 'emergency']).optional(),
      });
      const { message: rawMessage, recipientGroup, channel, urgency } = broadcastSchema.parse(req.body);
      const message = sanitizeString(rawMessage);
      
      // Get confirmed traders - use market invitations with accepted status
      const invitations = await storage.getInvitationsByMarketId(marketId);
      const confirmedInvitations = invitations.filter(inv => inv.status === 'accepted');
      
      let recipientCount = confirmedInvitations.length;
      
      // Create the broadcast record
      const broadcast = await storage.createBroadcast({
        marketId,
        message: message.trim(),
        recipientGroup: recipientGroup || 'all',
        recipientCount,
        channel: channel || 'all',
        urgency: urgency || 'normal',
        status: 'sent'
      });
      
      for (const invitation of confirmedInvitations) {
        await storage.createTraderNotification({
          traderId: invitation.traderId,
          type: 'message',
          title: urgency === 'emergency' ? 'Emergency Alert' : urgency === 'urgent' ? 'Urgent Message' : 'Market Update',
          content: message.trim(),
          relatedId: marketId,
          isRead: false
        });
        io.to(`trader_${invitation.traderId}`).emit('notifications:updated', { type: 'trader', traderId: invitation.traderId });
      }
      
      res.status(201).json(broadcast);
    } catch (error) {
      console.error("Error sending market broadcast:", error);
      res.status(500).json({ error: "Failed to send broadcast" });
    }
  });

  // Trader Notes routes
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

  // ============ Conversation Thread Routes ============

  app.get("/api/conversations/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const threads = await storage.getConversationThreadsByTrader(req.params.traderId);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching trader conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/organiser", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const threads = await storage.getAllConversationThreads(limit, offset);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching organiser conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:threadId/messages", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const thread = await storage.getConversationThread(req.params.threadId);
        if (!thread || thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const messages = await storage.getConversationMessages(req.params.threadId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching conversation messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/conversations", requiresAuth, async (req, res) => {
    try {
      const conversationSchema = z.object({
        traderId: z.string().min(1).max(100),
        subject: z.string().min(1).max(500),
        message: z.string().min(1).max(10000),
      });
      const { traderId, subject, message } = conversationSchema.parse(req.body);
      if (isTraderRole(req) && traderId !== req.session.user!.entityId) return denyAccess(res);
      const senderType = isTraderRole(req) ? 'trader' : 'organiser';

      let senderName: string | null = null;
      if (senderType === 'organiser') {
        const staffMember = await storage.getStaffMemberById(req.session.user!.entityId);
        senderName = staffMember?.name || null;
      }

      const thread = await storage.createConversationThread({ traderId, subject: sanitizeString(subject) });
      const msg = await storage.createConversationMessage({
        threadId: thread.id,
        senderType,
        senderName,
        content: sanitizeString(message),
      });
      await storage.updateThreadLastMessage(thread.id);

      if (senderType === 'trader') {
        await storage.incrementThreadUnread(thread.id, 'organiser');
        const trader = await storage.getTraderById(traderId);
        await storage.createOrganiserNotification({
          type: 'message',
          title: subject,
          content: message.length > 100 ? message.substring(0, 100) + '...' : message,
          traderId,
          traderName: trader?.businessName || 'Unknown Trader',
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
        io.to('staff').emit('conversation:updated', { threadId: thread.id, traderId });
      } else {
        await storage.incrementThreadUnread(thread.id, 'trader');
        await storage.createTraderNotification({
          traderId,
          type: 'message',
          title: 'New Message',
          content: subject.length > 50 ? subject.substring(0, 50) + '...' : subject,
          relatedId: thread.id,
          isRead: false,
        });
        io.to(`trader_${traderId}`).emit('notifications:updated', { type: 'trader', traderId });
        io.to(`trader_${traderId}`).emit('conversation:updated', { threadId: thread.id, traderId });
      }

      res.status(201).json({ thread, message: msg });
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.post("/api/conversations/:threadId/messages", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      const replySchema = z.object({ content: z.string().min(1, "content is required").max(10000) });
      const { content } = replySchema.parse(req.body);

      const thread = await storage.getConversationThread(req.params.threadId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      if (isTraderRole(req) && thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      const senderType = isTraderRole(req) ? 'trader' : 'organiser';
      const sanitizedContent = sanitizeString(content);

      let senderName: string | null = null;
      if (senderType === 'organiser') {
        const staffMember = await storage.getStaffMemberById(req.session.user!.entityId);
        senderName = staffMember?.name || null;
      }

      const msg = await storage.createConversationMessage({
        threadId: thread.id,
        senderType,
        senderName,
        content: sanitizedContent,
      });
      await storage.updateThreadLastMessage(thread.id);

      if (senderType === 'trader') {
        await storage.incrementThreadUnread(thread.id, 'organiser');
        const trader = await storage.getTraderById(thread.traderId);
        await storage.createOrganiserNotification({
          type: 'message',
          title: `Re: ${thread.subject}`,
          content: sanitizedContent.length > 100 ? sanitizedContent.substring(0, 100) + '...' : sanitizedContent,
          traderId: thread.traderId,
          traderName: trader?.businessName || 'Unknown Trader',
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
      } else {
        await storage.incrementThreadUnread(thread.id, 'trader');
        await storage.createTraderNotification({
          traderId: thread.traderId,
          type: 'message',
          title: 'New Message',
          content: `Re: ${thread.subject}`.length > 50 ? `Re: ${thread.subject}`.substring(0, 50) + '...' : `Re: ${thread.subject}`,
          relatedId: thread.id,
          isRead: false,
        });
        io.to(`trader_${thread.traderId}`).emit('notifications:updated', { type: 'trader', traderId: thread.traderId });
      }

      io.to(`trader_${thread.traderId}`).to('staff').emit('conversation:updated', { threadId: thread.id, traderId: thread.traderId });
      res.status(201).json(msg);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.patch("/api/conversations/:threadId/read", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      const sideSchema = z.object({ side: z.enum(['trader', 'organiser']).optional() });
      const parsed = sideSchema.parse(req.body);
      const side = isTraderRole(req) ? 'trader' : (parsed.side || 'organiser');
      if (isTraderRole(req)) {
        const thread = await storage.getConversationThread(req.params.threadId);
        if (!thread || thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      await storage.markThreadRead(req.params.threadId, side);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking thread as read:", error);
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  app.get("/api/conversations/trader/:traderId/unread-count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getTraderTotalUnreadThreads(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.post("/api/booking-summary/send", requireStaff, expensiveOpLimiter, async (req, res) => {
    try {
      const bookingSummarySchema = z.object({
        traderIds: z.array(z.string().max(100)).min(1, "traderIds array is required").max(1000),
        startDate: z.string().max(20),
        endDate: z.string().max(20),
      });
      const { traderIds, startDate, endDate } = bookingSummarySchema.parse(req.body);
      if (startDate > endDate) {
        return res.status(400).json({ error: "startDate must be before or equal to endDate" });
      }

      const allMarkets = await storage.getAllMarkets();
      const bookingSenderStaffMember = await storage.getStaffMemberById(req.session.user!.entityId);
      const bookingSenderName = bookingSenderStaffMember?.name || null;
      const results: { traderId: string; success: boolean; error?: string; bookingCount?: number }[] = [];

      for (const traderId of traderIds) {
        try {
          const trader = await storage.getTraderById(traderId);
          if (!trader) {
            results.push({ traderId, success: false, error: "Trader not found" });
            continue;
          }

          const interestRequests = await storage.getInterestRequestsByTraderId(traderId);
          const acceptedRequests = interestRequests.filter(r => r.status === 'accepted');

          const invitations = await storage.getInvitationsByTraderId(traderId);
          const acceptedInvitations = invitations.filter(inv => inv.status === 'accepted' || inv.status === 'pending');

          const bookedMarketIdsSet = new Set<string>();
          acceptedRequests.forEach(r => bookedMarketIdsSet.add(r.marketId));
          acceptedInvitations.forEach(inv => bookedMarketIdsSet.add(inv.marketId));
          const bookedMarketIds = Array.from(bookedMarketIdsSet);

          const bookings: { market: typeof allMarkets[0]; stallNumber?: string | null }[] = [];
          for (const marketId of bookedMarketIds) {
            const market = allMarkets.find(m => m.id === marketId);
            if (!market) continue;

            if (market.date >= startDate && market.date <= endDate) {
              const inv = acceptedInvitations.find(i => i.marketId === marketId);
              const req = acceptedRequests.find(r => r.marketId === marketId);
              bookings.push({
                market,
                stallNumber: inv?.stallNumber || req?.assignedStallNumber || null,
              });
            }
          }

          bookings.sort((a, b) => a.market.date.localeCompare(b.market.date));

          if (bookings.length === 0) {
            results.push({ traderId, success: true, bookingCount: 0 });
            continue;
          }

          const formatDate = (dateStr: string) => {
            const d = new Date(dateStr + 'T00:00:00');
            return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
          };

          let summaryLines: string[] = [];
          summaryLines.push(`Booking Summary for ${trader.businessName}`);
          summaryLines.push(`Period: ${formatDate(startDate)} - ${formatDate(endDate)}`);
          summaryLines.push(`Total Bookings: ${bookings.length}`);
          summaryLines.push('');
          summaryLines.push('---');

          bookings.forEach((b, index) => {
            summaryLines.push('');
            summaryLines.push(`${index + 1}. ${b.market.name}`);
            summaryLines.push(`   Date: ${formatDate(b.market.date)}${b.market.endDate ? ' - ' + formatDate(b.market.endDate) : ''}`);
            summaryLines.push(`   Location: ${b.market.location}`);
            summaryLines.push(`   Time: ${b.market.startTime} - ${b.market.endTime}`);
            if (b.stallNumber) {
              summaryLines.push(`   Stall: ${b.stallNumber}`);
            }
          });

          const messageContent = summaryLines.join('\n');
          const subject = `Booking Summary: ${formatDate(startDate)} - ${formatDate(endDate)}`;

          const thread = await storage.createConversationThread({ traderId, subject });
          await storage.createConversationMessage({
            threadId: thread.id,
            senderType: 'organiser',
            senderName: bookingSenderName,
            content: messageContent,
          });
          await storage.updateThreadLastMessage(thread.id);
          await storage.incrementThreadUnread(thread.id, 'trader');

          await storage.createTraderNotification({
            traderId,
            type: 'message',
            title: 'Booking Summary',
            content: `Your booking summary for ${formatDate(startDate)} - ${formatDate(endDate)} is ready.`,
            relatedId: thread.id,
            isRead: false,
          });

          io.to(`trader_${traderId}`).emit('notifications:updated', { type: 'trader', traderId });
          io.to(`trader_${traderId}`).to('staff').emit('conversation:updated', { threadId: thread.id, traderId });

          results.push({ traderId, success: true, bookingCount: bookings.length });
        } catch (err) {
          console.error(`Error processing booking summary for trader ${traderId}:`, err);
          results.push({ traderId, success: false, error: "Failed to process" });
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failedCount = results.filter(r => !r.success).length;
      res.json({ results, successCount, failedCount });
    } catch (error) {
      console.error("Error sending booking summaries:", error);
      res.status(500).json({ error: "Failed to send booking summaries" });
    }
  });

  app.get("/api/booking-summary/preview/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const dateQuerySchema = z.object({
        startDate: z.string().max(20),
        endDate: z.string().max(20),
      });
      const { startDate, endDate } = dateQuerySchema.parse(req.query);

      const trader = await storage.getTraderById(req.params.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }

      const allMarkets = await storage.getAllMarkets();
      const interestRequests = await storage.getInterestRequestsByTraderId(req.params.traderId);
      const acceptedRequests = interestRequests.filter(r => r.status === 'accepted');
      const invitations = await storage.getInvitationsByTraderId(req.params.traderId);
      const acceptedInvitations = invitations.filter(inv => inv.status === 'accepted' || inv.status === 'pending');

      const bookedMarketIdsSet2 = new Set<string>();
      acceptedRequests.forEach(r => bookedMarketIdsSet2.add(r.marketId));
      acceptedInvitations.forEach(inv => bookedMarketIdsSet2.add(inv.marketId));
      const bookedMarketIds2 = Array.from(bookedMarketIdsSet2);

      const bookings: { marketName: string; date: string; endDate?: string | null; location: string; startTime: string; endTime: string; stallNumber?: string | null }[] = [];
      for (const marketId of bookedMarketIds2) {
        const market = allMarkets.find(m => m.id === marketId);
        if (!market) continue;
        if (market.date >= (startDate as string) && market.date <= (endDate as string)) {
          const inv = acceptedInvitations.find(i => i.marketId === marketId);
          const req = acceptedRequests.find(r => r.marketId === marketId);
          bookings.push({
            marketName: market.name,
            date: market.date,
            endDate: market.endDate,
            location: market.location,
            startTime: market.startTime,
            endTime: market.endTime,
            stallNumber: inv?.stallNumber || req?.assignedStallNumber || null,
          });
        }
      }

      bookings.sort((a, b) => a.date.localeCompare(b.date));

      res.json({ trader: { id: trader.id, businessName: trader.businessName }, bookings, totalBookings: bookings.length });
    } catch (error) {
      console.error("Error previewing booking summary:", error);
      res.status(500).json({ error: "Failed to preview booking summary" });
    }
  });

  app.get("/api/conversations/organiser/unread-count", requireStaff, async (req, res) => {
    try {
      const count = await storage.getOrganiserTotalUnreadThreads();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  // ===== Staff Member Routes =====

  app.get("/api/staff-members", requireOrganiser, async (_req, res) => {
    try {
      const staffList = await storage.getAllStaffMembers();
      res.json(staffList);
    } catch (error) {
      console.error("Error fetching staff members:", error);
      res.status(500).json({ error: "Failed to fetch staff members" });
    }
  });

  app.get("/api/staff-members/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json(staff);
    } catch (error) {
      console.error("Error fetching staff member:", error);
      res.status(500).json({ error: "Failed to fetch staff member" });
    }
  });

  app.post("/api/staff-members", requireOrganiser, async (req, res) => {
    try {
      const staffCreateSchema = z.object({
        name: z.string().min(1).max(200),
        email: z.string().email().max(254),
        role: z.string().max(50).optional(),
        canApproveDocuments: z.boolean().optional(),
        canManageWaitlist: z.boolean().optional(),
        canManageMarkets: z.boolean().optional(),
      });
      const staffInput = staffCreateSchema.parse(req.body);
      
      const emailCheck = await storage.isEmailInUse(staffInput.email);
      if (emailCheck.inUse) {
        return res.status(409).json({ error: `This email is already in use by an existing ${emailCheck.usedBy}.` });
      }

      const crypto = await import("crypto");
      const inviteToken = crypto.randomBytes(32).toString("hex");
      const data = insertStaffMemberSchema.parse({ ...sanitizeObject(staffInput), inviteToken });
      const staff = await storage.createStaffMember(data);

      try {
        await sendStaffInviteEmail({
          to: staff.email,
          staffName: staff.name,
          role: staff.role,
          inviteToken: staff.inviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send invite email (staff still created):", emailError);
      }

      res.status(201).json(staff);
    } catch (error: any) {
      console.error("Error creating staff member:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create staff member" });
    }
  });

  app.patch("/api/staff-members/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const updateSchema = z.object({
        name: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        role: z.enum(["market_manager", "organiser"]).optional(),
        canApproveDocuments: z.boolean().optional(),
        canManageWaitlist: z.boolean().optional(),
        canManageMarkets: z.boolean().optional(),
      });
      const data = sanitizeObject(updateSchema.parse(req.body));
      const staff = await storage.updateStaffMember(req.params.id, data);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json(staff);
    } catch (error: any) {
      console.error("Error updating staff member:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update staff member" });
    }
  });

  app.delete("/api/staff-members/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const deleted = await storage.deleteStaffMember(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting staff member:", error);
      res.status(500).json({ error: "Failed to delete staff member" });
    }
  });

  app.patch("/api/staff-members/:id/profile", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const profileSchema = z.object({
        name: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        nextOfKinName: z.string().optional(),
        nextOfKinPhone: z.string().optional(),
        nextOfKinRelation: z.string().optional(),
      });
      const profileData = sanitizeObject(profileSchema.parse(req.body));
      if (req.session.user!.role === 'market_manager' && req.params.id !== req.session.user!.entityId) {
        return res.status(403).json({ error: "Access denied. You can only update your own profile." });
      }
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      const updated = await storage.updateStaffMember(req.params.id, profileData);
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating staff profile:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.get("/api/staff-invite/:token", validateParams(tokenParamsSchema), inviteTokenLimiter, async (req, res) => {
    try {
      const staff = await storage.getStaffMemberByInviteToken(req.params.token);
      if (!staff) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      res.json({
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        inviteStatus: staff.inviteStatus,
        profileCompleted: staff.profileCompleted,
      });
    } catch (error) {
      console.error("Error fetching staff invite:", error);
      res.status(500).json({ error: "Failed to fetch staff invite" });
    }
  });

  app.patch("/api/staff-invite/:token", validateParams(tokenParamsSchema), authLimiter, async (req, res) => {
    try {
      const profileSchema = z.object({
        name: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        nextOfKinName: z.string().optional(),
        nextOfKinPhone: z.string().optional(),
        nextOfKinRelation: z.string().optional(),
        password: z.string().min(8, "Password must be at least 8 characters"),
      });
      const profileData = sanitizeObject(profileSchema.parse(req.body));
      const staff = await storage.getStaffMemberByInviteToken(req.params.token);
      if (!staff) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (staff.profileCompleted) {
        return res.status(400).json({ error: "This invite has already been accepted" });
      }

      const { password, ...profileFields } = profileData;

      let auth0UserId: string | undefined;
      try {
        const auth0Result = await createAuth0User({
          email: staff.email,
          password,
          name: profileFields.name || staff.name,
        });
        auth0UserId = auth0Result.user_id;
      } catch (auth0Error: any) {
        console.error("Failed to create Auth0 user:", auth0Error);
        const message = auth0Error?.message || "Failed to create account";
        if (message.includes("already exists")) {
          return res.status(409).json({ error: "An account with this email already exists. Please sign in instead." });
        }
        return res.status(500).json({ error: "Failed to create your account. Please try again." });
      }

      const updated = await storage.updateStaffMember(staff.id, {
        ...profileFields,
        auth0UserId,
        inviteStatus: "accepted",
        profileCompleted: true,
      });
      res.json(updated);
    } catch (error: any) {
      console.error("Error completing staff profile:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to complete profile" });
    }
  });

  app.get("/api/trader-invite/:token", validateParams(tokenParamsSchema), inviteTokenLimiter, async (req, res) => {
    try {
      const trader = await storage.getTraderByInviteToken(req.params.token);
      if (!trader) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      res.json({
        id: trader.id,
        businessName: trader.businessName,
        contactName: trader.contactName,
        email: trader.email,
        phone: trader.phone,
        category: trader.category,
        primaryTag: trader.primaryTag,
        inviteStatus: trader.inviteStatus,
      });
    } catch (error) {
      console.error("Error fetching trader invite:", error);
      res.status(500).json({ error: "Failed to fetch trader invite" });
    }
  });

  app.post("/api/trader-invite/:token/accept", validateParams(tokenParamsSchema), authLimiter, async (req, res) => {
    try {
      const acceptSchema = z.object({
        password: z.string().min(8, "Password must be at least 8 characters"),
      });
      const { password } = acceptSchema.parse(req.body);

      const trader = await storage.getTraderByInviteToken(req.params.token);
      if (!trader) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (trader.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This invite has already been accepted" });
      }

      let auth0UserId: string | undefined;
      try {
        const auth0Result = await createAuth0User({
          email: trader.email,
          password,
          name: trader.contactName,
        });
        auth0UserId = auth0Result.user_id;
      } catch (auth0Error: any) {
        console.error("Failed to create Auth0 user for trader:", auth0Error);
        const message = auth0Error?.message || "Failed to create account";
        if (message.includes("already exists")) {
          const existing = await getAuth0UserByEmail(trader.email);
          if (existing) {
            auth0UserId = existing.user_id;
          } else {
            return res.status(409).json({ error: "An account with this email already exists. Please sign in instead." });
          }
        } else {
          return res.status(500).json({ error: "Failed to create your account. Please try again." });
        }
      }

      const updated = await storage.updateTrader(trader.id, {
        auth0UserId,
        inviteStatus: "accepted",
        status: "active",
      });

      await logActivity({
        actionType: "trader_account_created",
        description: `Trader ${trader.contactName} (${trader.businessName}) completed account setup`,
        actorType: "trader",
        actorName: trader.contactName,
        targetType: "trader",
        targetId: trader.id,
        targetName: trader.businessName,
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error accepting trader invite:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  // Get all check-ins (for scorecard overview)
  app.get("/api/check-ins/all", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const checkIns = await storage.getAllCheckIns(limit, offset);
      res.json(checkIns);
    } catch (error) {
      console.error("Error fetching all check-ins:", error);
      res.status(500).json({ error: "Failed to fetch check-ins" });
    }
  });

  // Get all compliance documents (for scorecard overview)
  app.get("/api/compliance-documents", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const docs = await storage.getAllComplianceDocuments(limit, offset);
      res.json(docs);
    } catch (error) {
      console.error("Error fetching all compliance documents:", error);
      res.status(500).json({ error: "Failed to fetch compliance documents" });
    }
  });

  // ===== Scorecard API Routes =====

  // Get all scorecard feedback (for organiser overview)
  app.get("/api/scorecard-feedback", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const feedback = await storage.getAllScorecardFeedback(limit, offset);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching scorecard feedback:", error);
      res.status(500).json({ error: "Failed to fetch scorecard feedback" });
    }
  });

  // Get scorecard feedback for a specific trader
  app.get("/api/scorecard-feedback/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const feedback = await storage.getScorecardFeedbackByTraderId(req.params.traderId);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching trader scorecard feedback:", error);
      res.status(500).json({ error: "Failed to fetch trader scorecard feedback" });
    }
  });

  // Get scorecard feedback for a specific market
  app.get("/api/scorecard-feedback/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const feedback = await storage.getScorecardFeedbackByMarketId(req.params.marketId);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching market scorecard feedback:", error);
      res.status(500).json({ error: "Failed to fetch market scorecard feedback" });
    }
  });

  // Submit scorecard feedback (market manager or organiser)
  app.post("/api/scorecard-feedback", requireStaff, async (req, res) => {
    try {
      const data = sanitizeObject(insertScorecardFeedbackSchema.parse(req.body));
      const feedback = await storage.createScorecardFeedback(data);
      res.status(201).json(feedback);
    } catch (error: any) {
      console.error("Error creating scorecard feedback:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create scorecard feedback" });
    }
  });

  // Get scorecard notes for a specific trader
  app.get("/api/scorecard-notes/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const notes = await storage.getScorecardNotesByTraderId(req.params.traderId);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching scorecard notes:", error);
      res.status(500).json({ error: "Failed to fetch scorecard notes" });
    }
  });

  // Create a scorecard note (organiser only)
  app.post("/api/scorecard-notes", requireOrganiser, async (req, res) => {
    try {
      const data = sanitizeObject(insertScorecardNoteSchema.parse(req.body));
      const note = await storage.createScorecardNote(data);
      res.status(201).json(note);
    } catch (error: any) {
      console.error("Error creating scorecard note:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create scorecard note" });
    }
  });

  // Delete a scorecard note
  app.delete("/api/scorecard-notes/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const deleted = await storage.deleteScorecardNote(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Note not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting scorecard note:", error);
      res.status(500).json({ error: "Failed to delete scorecard note" });
    }
  });

  // Get scorecard summary for a trader (computed attendance + compliance + feedback averages)
  app.get("/api/scorecard-summary/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const traderId = req.params.traderId;

      // Get attendance data from check-ins
      const checkIns = await storage.getCheckInsByTraderId(traderId);
      const totalCheckIns = checkIns.length;
      const onTime = checkIns.filter(c => c.status === "checked-in").length;
      const late = checkIns.filter(c => c.status === "late").length;
      const noShow = checkIns.filter(c => c.status === "no-show").length;
      const attendanceRate = totalCheckIns > 0 ? ((onTime + late * 0.5) / totalCheckIns) * 100 : 0;
      const punctualityRate = totalCheckIns > 0 ? (onTime / totalCheckIns) * 100 : 0;

      // Get compliance documents
      const docs = await storage.getDocumentsByTraderId(traderId);
      const totalDocs = docs.length;
      const approvedDocs = docs.filter(d => d.status === "approved").length;
      const expiredDocs = docs.filter(d => d.expiryDate && isDocumentExpired(d.expiryDate)).length;
      const complianceRate = totalDocs > 0 ? (approvedDocs / totalDocs) * 100 : 0;

      // Get feedback ratings
      const feedback = await storage.getScorecardFeedbackByTraderId(traderId);
      const feedbackCount = feedback.length;
      const avgAttitude = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.attitudeRating || 0), 0) / feedback.filter(f => f.attitudeRating).length || 0 : 0;
      const avgPresentation = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.presentationRating || 0), 0) / feedback.filter(f => f.presentationRating).length || 0 : 0;
      const avgRules = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.rulesRating || 0), 0) / feedback.filter(f => f.rulesRating).length || 0 : 0;

      // Calculate overall score (out of 5)
      const scores: number[] = [];
      if (totalCheckIns > 0) scores.push(attendanceRate / 20); // Convert 0-100 to 0-5
      if (totalDocs > 0) scores.push(complianceRate / 20);
      if (feedback.filter(f => f.attitudeRating).length > 0) scores.push(avgAttitude);
      if (feedback.filter(f => f.presentationRating).length > 0) scores.push(avgPresentation);
      if (feedback.filter(f => f.rulesRating).length > 0) scores.push(avgRules);
      const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

      res.json({
        attendance: {
          total: totalCheckIns,
          onTime,
          late,
          noShow,
          rate: Math.round(attendanceRate),
          punctualityRate: Math.round(punctualityRate),
        },
        compliance: {
          total: totalDocs,
          approved: approvedDocs,
          expired: expiredDocs,
          rate: Math.round(complianceRate),
        },
        feedback: {
          count: feedbackCount,
          avgAttitude: Math.round(avgAttitude * 10) / 10,
          avgPresentation: Math.round(avgPresentation * 10) / 10,
          avgRules: Math.round(avgRules * 10) / 10,
        },
        overallScore: Math.round(overallScore * 10) / 10,
      });
    } catch (error) {
      console.error("Error computing scorecard summary:", error);
      res.status(500).json({ error: "Failed to compute scorecard summary" });
    }
  });

  // ===== Trader Checks Routes =====
  app.get("/api/markets/:marketId/trader-checks", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const checks = await storage.getTraderChecksByMarketId(req.params.marketId);
      const dateFilter = req.query.date ? z.string().max(20).parse(req.query.date) : undefined;
      const filtered = dateFilter ? checks.filter(c => c.checkDate === dateFilter) : checks;
      res.json(filtered);
    } catch (error) {
      console.error("Error fetching trader checks:", error);
      res.status(500).json({ error: "Failed to fetch trader checks" });
    }
  });

  app.get("/api/markets/:marketId/trader-checks/:traderId", requireStaff, validateParams(marketIdAndTraderIdParamsSchema), async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const dateParam = req.query.date ? z.string().max(20).parse(req.query.date) : today;
      const check = await storage.getTraderCheck(req.params.marketId, req.params.traderId, dateParam);
      res.json(check || null);
    } catch (error) {
      console.error("Error fetching trader check:", error);
      res.status(500).json({ error: "Failed to fetch trader check" });
    }
  });

  const traderCheckBodySchema = z.object({
    checkItems: z.array(z.object({
      checkId: z.string(),
      category: z.string(),
      label: z.string(),
      response: z.enum(["yes", "no", "na"]).nullable(),
      notes: z.string().default(""),
    })),
    checkType: z.enum(["full", "visual"]).default("full"),
    visualCheckNotes: z.string().max(5000).optional(),
    checkDate: z.string().max(20).optional(),
    status: z.enum(["draft", "submitted"]),
    submittedBy: z.string().optional(),
  });

  app.get("/api/markets/:marketId/trader-checks/:traderId/has-full-check", requireStaff, validateParams(marketIdAndTraderIdParamsSchema), async (req, res) => {
    try {
      const dateParam = req.query.date ? z.string().max(20).parse(req.query.date) : new Date().toISOString().split("T")[0];
      const hasFullCheck = await storage.hasSubmittedFullCheck(req.params.marketId, req.params.traderId, dateParam);
      res.json({ hasFullCheck });
    } catch (error) {
      console.error("Error checking full check status:", error);
      res.status(500).json({ error: "Failed to check full check status" });
    }
  });

  app.post("/api/markets/:marketId/trader-checks/:traderId", requireStaff, validateParams(marketIdAndTraderIdParamsSchema), async (req, res) => {
    try {
      const parsed = traderCheckBodySchema.safeParse(req.body);
      if (!parsed.success) {
        console.error("Trader check validation failed:", JSON.stringify(parsed.error.errors, null, 2));
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }
      const { checkItems, checkType, visualCheckNotes, status, submittedBy } = parsed.data;
      const checkDate = parsed.data.checkDate || new Date().toISOString().split("T")[0];
      const data = {
        marketId: req.params.marketId,
        traderId: req.params.traderId,
        checkDate,
        checkType,
        checkItems,
        visualCheckNotes: visualCheckNotes || null,
        status,
        submittedAt: status === "submitted" ? new Date() : null,
        submittedBy: submittedBy || null,
      };
      const result = await storage.upsertTraderCheck(data);

      if (status === "submitted" && checkType === "full") {
        const existingIssues = await storage.getIssuesByMarketAndTrader(req.params.marketId, req.params.traderId);
        const failedItems = checkItems.filter((item: any) => item.response === "no");
        for (const item of failedItems) {
          const alreadyExists = existingIssues.some(
            (issue) => issue.checkItemId === item.checkId && (issue.status === "open" || issue.status === "escalated")
          );
          if (!alreadyExists) {
            await storage.createIssue({
              marketId: req.params.marketId,
              traderId: req.params.traderId,
              checkItemId: item.checkId,
              category: item.category,
              label: item.label,
              status: "open",
              flaggedDate: checkDate,
              flaggedNotes: item.notes || null,
            });
          }
        }
        const resolvedItemIds = checkItems
          .filter((item: any) => item.response === "yes" || item.response === "na")
          .map((item: any) => item.checkId);
        for (const issue of existingIssues) {
          if (resolvedItemIds.includes(issue.checkItemId) && (issue.status === "open" || issue.status === "escalated")) {
            const reason = checkItems.find((item: any) => item.checkId === issue.checkItemId)?.response === "na"
              ? "Marked N/A on re-check" : "Passed on re-check";
            await storage.updateIssueStatus(issue.id, "resolved", submittedBy || "Market Manager", reason);
          }
        }
      }

      res.json(result);
    } catch (error) {
      console.error("Error saving trader check:", error);
      res.status(500).json({ error: "Failed to save trader check" });
    }
  });

  // ===== Trader Check Issues Routes =====
  app.get("/api/markets/:marketId/issues", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const traderId = req.query.traderId ? z.string().max(100).parse(req.query.traderId) : undefined;
      if (traderId) {
        const issues = await storage.getIssuesByMarketAndTrader(req.params.marketId, traderId);
        return res.json(issues);
      }
      const issues = await storage.getIssuesByMarket(req.params.marketId);
      res.json(issues);
    } catch (error) {
      console.error("Error fetching issues:", error);
      res.status(500).json({ error: "Failed to fetch issues" });
    }
  });

  app.get("/api/markets/:marketId/issues/summary", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const summary = await storage.getOpenIssueCountsByMarket(req.params.marketId);
      res.json(summary);
    } catch (error) {
      console.error("Error fetching issue summary:", error);
      res.status(500).json({ error: "Failed to fetch issue summary" });
    }
  });

  const issueIdParamsSchema = z.object({
    marketId: z.string().regex(UUID_REGEX),
    issueId: z.string().regex(UUID_REGEX),
  });

  const updateIssueBodySchema = z.object({
    status: z.enum(["resolved", "escalated", "open"]),
    resolvedBy: z.string().max(200).optional(),
    notes: z.string().max(5000).optional(),
  });

  app.patch("/api/markets/:marketId/issues/:issueId", requireStaff, validateParams(issueIdParamsSchema), async (req, res) => {
    try {
      const parsed = updateIssueBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }
      const { status, resolvedBy, notes } = parsed.data;
      const result = await storage.updateIssueStatus(req.params.issueId, status, resolvedBy, notes);
      if (!result) {
        return res.status(404).json({ error: "Issue not found" });
      }
      res.json(result);
    } catch (error) {
      console.error("Error updating issue:", error);
      res.status(500).json({ error: "Failed to update issue" });
    }
  });

  app.get("/api/markets/:marketId/shift-sign-ins", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const signIns = await storage.getShiftSignInsByMarketId(req.params.marketId);
      res.json(signIns);
    } catch (error) {
      console.error("Error fetching shift sign-ins:", error);
      res.status(500).json({ error: "Failed to fetch shift sign-ins" });
    }
  });

  const shiftSignInBodySchema = z.object({
    personName: z.string().min(1).max(200),
    role: z.string().min(1).max(100),
    signInTime: z.string().min(1).max(10),
    signedInBy: z.string().min(1).max(200),
  });

  const shiftSignOutBodySchema = z.object({
    signOutTime: z.string().min(1).max(10),
  });

  const signInIdParamsSchema = z.object({
    marketId: z.string().regex(UUID_REGEX),
    signInId: z.string().regex(UUID_REGEX),
  });

  app.post("/api/markets/:marketId/shift-sign-ins", requireStaff, validateParams(marketIdParamsSchema), validateBody(shiftSignInBodySchema), async (req, res) => {
    try {
      const signIn = await storage.createShiftSignIn({
        marketId: req.params.marketId,
        personName: req.body.personName,
        role: req.body.role,
        signInTime: req.body.signInTime,
        signedInBy: req.body.signedInBy,
      });
      res.status(201).json(signIn);
    } catch (error) {
      console.error("Error creating shift sign-in:", error);
      res.status(500).json({ error: "Failed to create shift sign-in" });
    }
  });

  app.patch("/api/markets/:marketId/shift-sign-ins/:signInId/sign-out", requireStaff, validateParams(signInIdParamsSchema), validateBody(shiftSignOutBodySchema), async (req, res) => {
    try {
      const result = await storage.updateShiftSignOut(req.params.signInId, req.body.signOutTime);
      if (!result) {
        return res.status(404).json({ error: "Shift sign-in not found" });
      }
      res.json(result);
    } catch (error) {
      console.error("Error signing out:", error);
      res.status(500).json({ error: "Failed to sign out" });
    }
  });

  app.post("/api/admin/cleanup-production", async (req, res) => {
    const token = req.headers["x-cleanup-token"];
    if (token !== "cleanup-handover-2026-killian") {
      return res.status(403).json({ error: "Forbidden" });
    }

    const keepStaffId = "a4be3afb-b403-4899-b8ba-36daea8b04b1";

    try {
      const { pool } = await import("./db");
      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const tables = [
          "conversation_messages",
          "conversation_threads",
          "trader_messages",
          "market_documents",
          "market_broadcasts",
          "shift_sign_ins",
          "trader_check_issues",
          "trader_checks",
          "trader_check_ins",
          "scorecard_feedback",
          "scorecard_notes",
          "trader_notes",
          "trader_interest_requests",
          "staff_inductions",
          "trader_staff",
          "compliance_documents",
          "trader_market_invitations",
          "trader_category_access",
          "push_subscriptions",
          "stalls",
          "markets",
          "market_categories",
          "traders",
          "activity_logs",
          "messages",
          "message_templates",
          "trader_notifications",
          "organiser_notifications",
          "trader_applications",
          "application_messages",
          "market_incidents",
          "site_diary_entries",
          "market_checklists",
          "daily_summaries",
          "market_photos",
          "password_reset_tokens",
          "session",
          "users",
        ];

        const results: Record<string, number> = {};
        for (const table of tables) {
          const r = await client.query(`DELETE FROM "${table}"`);
          results[table] = r.rowCount || 0;
        }

        const staffResult = await client.query(
          `DELETE FROM "staff_members" WHERE id != $1`,
          [keepStaffId]
        );
        results["staff_members"] = staffResult.rowCount || 0;

        await client.query("COMMIT");
        res.json({ success: true, deleted: results, kept: { staff_members: keepStaffId } });
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    } catch (error: any) {
      console.error("Cleanup error:", error);
      res.status(500).json({ error: "Cleanup failed", details: error.message });
    }
  });

  return httpServer;
}
