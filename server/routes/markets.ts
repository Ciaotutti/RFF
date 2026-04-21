import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireOrganiser, requireStaff, enforceTraderScope, verifyAuth0Credentials } from "../auth";
import { uploadLimiter, reauthLimiter } from "../rateLimit";
import {
  insertMarketSchema, insertMarketCategorySchema, insertTraderCategoryAccessSchema,
  insertStallSchema
} from "@shared/schema";
import { z } from "zod";
import {
  sanitizeString, sanitizeObject, validateParams,
  idParamsSchema, traderIdParamsSchema, marketIdParamsSchema,
  organiserIdParamsSchema, categoryIdParamsSchema,
  traderIdAndCategoryIdParamsSchema, marketIdAndDocIdParamsSchema,
  idAndDocumentTypeParamsSchema
} from "../validation";
import { uploadFromDisk, deleteObject, UploadValidationError } from "../objectStorage";
import { isTraderRole, withAutoStatus, logActivity, upload, paginationSchema, uploadSemaphoreMiddleware, createInvitationWithSideEffects } from "./shared";
import { logSecurityEventFromRequest } from "../security-audit";
import { sanitizeLogValue } from "../utils/sanitizeLog";
import { randomUUID } from "crypto";

const VENUE_FIELD_NAMES = ["wifiName", "wifiPassword", "wasteFacilities", "waterFacilities", "loadingBays"] as const;
type VenueFieldName = typeof VENUE_FIELD_NAMES[number];

/**
 * Resolve venue-level fields by falling back to the category default when the
 * per-event override is empty. Also returns a `sources` map describing whether
 * each field came from the event override or the category default — used by the
 * UI to render "inherited from venue" badges and the "Override / Revert" UI.
 */
type VenueBearer = Partial<Record<VenueFieldName, string | null | undefined>>;

function resolveVenueFields(market: VenueBearer, category: VenueBearer | null | undefined) {
  const values: Record<VenueFieldName, string | null> = {
    wifiName: null, wifiPassword: null, wasteFacilities: null, waterFacilities: null, loadingBays: null,
  };
  const sources: Record<VenueFieldName, "event" | "category" | "none"> = {
    wifiName: "none", wifiPassword: "none", wasteFacilities: "none", waterFacilities: "none", loadingBays: "none",
  };
  for (const field of VENUE_FIELD_NAMES) {
    const eventValue = market[field];
    const categoryValue = category ? category[field] : null;
    if (eventValue && eventValue !== "") {
      values[field] = eventValue;
      sources[field] = "event";
    } else if (categoryValue && categoryValue !== "") {
      values[field] = categoryValue;
      sources[field] = "category";
    }
  }
  return { values, sources };
}

async function getTraderAccessibleCategoryIds(traderId: string): Promise<Set<string>> {
  const [invitations, categoryAccess, allMarkets] = await Promise.all([
    storage.getInvitationsByTraderId(traderId),
    storage.getCategoryAccessByTraderId(traderId),
    storage.getAllMarkets(),
  ]);
  const acceptedMarketIds = new Set(
    invitations.filter(inv => inv.status === 'accepted').map(inv => inv.marketId)
  );
  const ids = new Set<string>(categoryAccess.map(ca => ca.categoryId));
  for (const m of allMarkets) {
    if (m.categoryId && acceptedMarketIds.has(m.id)) {
      ids.add(m.categoryId);
    }
  }
  return ids;
}

export function registerMarketRoutes(app: Express): void {
  app.get("/api/market-categories", requiresAuth, async (req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const accessibleIds = await getTraderAccessibleCategoryIds(traderId);
        const filtered = categories.filter(c => accessibleIds.has(c.id));
        res.json(filtered.map(({ wifiPassword, siteContacts, ...safe }) => safe));
      } else {
        res.json(categories);
      }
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
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const accessibleIds = await getTraderAccessibleCategoryIds(traderId);
        if (!accessibleIds.has(category.id)) {
          return res.status(403).json({ error: "Access denied" });
        }
        const { wifiPassword, siteContacts, ...safe } = category;
        res.json(safe);
      } else {
        res.json(category);
      }
    } catch (error) {
      console.error("Error fetching market category:", error);
      res.status(500).json({ error: "Failed to fetch market category" });
    }
  });

  app.post("/api/market-categories", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketCategorySchema.parse(req.body));
      const category = await storage.createMarketCategory(validatedData);
      io.to("staff").emit("market-category:created", { categoryId: category.id });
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
      io.to("staff").emit("market-category:updated", { categoryId: category.id });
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

  // List events under this category that currently override one of the venue-level
  // fields. Used by the "apply venue value to events that override it" prompt
  // shown after saving a venue field on the category.
  app.get("/api/market-categories/:id/venue-overrides", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const fieldsParam = typeof req.query.fields === "string" ? req.query.fields : "";
      const requested = fieldsParam.split(",").map(s => s.trim()).filter(Boolean);
      const fields = requested.filter((f): f is VenueFieldName => (VENUE_FIELD_NAMES as readonly string[]).includes(f));
      if (fields.length === 0) {
        return res.status(400).json({ error: "At least one valid field must be requested" });
      }

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) return res.status(404).json({ error: "Market category not found" });

      const categoryMarkets = await storage.getMarketsByCategoryId(req.params.id);
      const today = new Date().toISOString().slice(0, 10);

      const overridesByField: Record<string, { id: string; name: string; date: string; endDate: string | null; isPast: boolean; overrideValue: string }[]> = {};
      for (const field of fields) {
        overridesByField[field] = [];
        for (const m of categoryMarkets) {
          const value = m[field];
          if (value && value !== "") {
            overridesByField[field].push({
              id: m.id,
              name: m.name,
              date: m.date,
              endDate: m.endDate,
              isPast: m.date < today,
              overrideValue: value,
            });
          }
        }
        overridesByField[field].sort((a, b) => a.date.localeCompare(b.date));
      }

      res.json({
        categoryId: category.id,
        categoryDefaults: {
          wifiName: category.wifiName,
          wifiPassword: category.wifiPassword,
          wasteFacilities: category.wasteFacilities,
          waterFacilities: category.waterFacilities,
          loadingBays: category.loadingBays,
        },
        overridesByField,
      });
    } catch (error) {
      console.error("Error fetching venue overrides:", error);
      res.status(500).json({ error: "Failed to fetch venue overrides" });
    }
  });

  // Clear the chosen venue-level fields on a selected list of events under this
  // category, so those events fall back to the category's venue default.
  // Existing per-event overrides on fields the organiser did NOT pick are
  // preserved untouched.
  const clearOverridesSchema = z.object({
    fields: z.array(z.enum(VENUE_FIELD_NAMES)).min(1),
    marketIds: z.array(z.string().uuid()).min(1).max(500),
  });

  app.post("/api/market-categories/:id/clear-venue-overrides", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { fields, marketIds } = clearOverridesSchema.parse(req.body);
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) return res.status(404).json({ error: "Market category not found" });

      const updated = await storage.clearVenueFieldsOnMarkets(req.params.id, marketIds, fields);

      await logActivity({
        actionType: "market_updated",
        description: `Cleared venue overrides (${fields.join(", ")}) on ${updated.length} event(s) under "${category.name}" so they inherit the venue default`,
        targetType: "market_category",
        targetId: category.id,
        targetName: category.name,
      });

      for (const m of updated) {
        io.to("staff").emit("market:updated", { marketId: m.id });
      }

      res.json({ updatedCount: updated.length, updatedMarketIds: updated.map(m => m.id) });
    } catch (error: any) {
      console.error("Error clearing venue overrides:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to clear venue overrides" });
    }
  });

  app.post("/api/market-categories/:id/upload-document", requireStaff, validateParams(idParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const categoryDocSchema = z.object({
        documentType: z.enum(['market_manual', 'code_of_conduct', 'floorplan'], {
          errorMap: () => ({ message: "documentType must be 'market_manual', 'code_of_conduct', or 'floorplan'" }),
        }),
      });
      const docParseResult = categoryDocSchema.safeParse(req.body);
      if (!docParseResult.success) {
        return res.status(400).json({ error: "documentType must be 'market_manual', 'code_of_conduct', or 'floorplan'" });
      }
      const { documentType } = docParseResult.data;

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }

      const fileUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
      const fileName = req.file.originalname;

      const oldUrlMap: Record<string, string | null> = {
        market_manual: category.marketManualUrl,
        code_of_conduct: category.codeOfConductUrl,
        floorplan: category.floorplanUrl,
      };
      const oldUrl = oldUrlMap[documentType];
      if (oldUrl && oldUrl.startsWith('/objects/')) {
        try { await deleteObject(oldUrl); } catch (e) { /* ignore */ }
      }

      const updateDataMap: Record<string, Record<string, string>> = {
        market_manual: { marketManualUrl: fileUrl, marketManualFileName: fileName },
        code_of_conduct: { codeOfConductUrl: fileUrl, codeOfConductFileName: fileName },
        floorplan: { floorplanUrl: fileUrl, floorplanFileName: fileName },
      };
      const updateData = updateDataMap[documentType];

      const updated = await storage.updateMarketCategory(req.params.id, updateData);
      res.json(updated);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error uploading market category document:", error);
      res.status(500).json({ error: "Failed to upload document" });
    }
  });

  app.delete("/api/market-categories/:id/document/:documentType", requireStaff, validateParams(idAndDocumentTypeParamsSchema), async (req, res) => {
    try {
      const { documentType } = req.params;
      if (!['market_manual', 'code_of_conduct', 'floorplan'].includes(documentType)) {
        return res.status(400).json({ error: "Invalid document type" });
      }

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }

      const fileUrlMap: Record<string, string | null> = {
        market_manual: category.marketManualUrl,
        code_of_conduct: category.codeOfConductUrl,
        floorplan: category.floorplanUrl,
      };
      const fileUrl = fileUrlMap[documentType];
      if (fileUrl && fileUrl.startsWith('/objects/')) {
        try { await deleteObject(fileUrl); } catch (e) { /* ignore */ }
      }

      const clearDataMap: Record<string, Record<string, null>> = {
        market_manual: { marketManualUrl: null, marketManualFileName: null },
        code_of_conduct: { codeOfConductUrl: null, codeOfConductFileName: null },
        floorplan: { floorplanUrl: null, floorplanFileName: null },
      };
      const updateData = clearDataMap[documentType];

      const updated = await storage.updateMarketCategory(req.params.id, updateData);
      logSecurityEventFromRequest(req, "document_deleted", `Category document ${documentType} deleted from category ${req.params.id}`, "market_category_document", req.params.id);
      res.json(updated);
    } catch (error) {
      console.error("Error deleting market category document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  app.post("/api/market-categories/:id/upload-floorplan", requireStaff, validateParams(idParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }

      const fileUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
      const fileName = req.file.originalname;

      if (category.floorplanUrl && category.floorplanUrl.startsWith('/objects/')) {
        try { await deleteObject(category.floorplanUrl); } catch (e) { /* ignore */ }
      }

      const updated = await storage.updateMarketCategory(req.params.id, {
        floorplanUrl: fileUrl,
        floorplanFileName: fileName,
      });
      res.json(updated);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error uploading floorplan:", error);
      res.status(500).json({ error: "Failed to upload floorplan" });
    }
  });

  app.delete("/api/market-categories/:id/floorplan", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const category = await storage.getMarketCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Market category not found" });
      }

      if (category.floorplanUrl && category.floorplanUrl.startsWith('/objects/')) {
        try { await deleteObject(category.floorplanUrl); } catch (e) { /* ignore */ }
      }

      const updated = await storage.updateMarketCategory(req.params.id, {
        floorplanUrl: null,
        floorplanFileName: null,
      });
      res.json(updated);
    } catch (error) {
      console.error("Error deleting floorplan:", error);
      res.status(500).json({ error: "Failed to delete floorplan" });
    }
  });

  app.get("/api/public/markets", async (_req, res) => {
    try {
      const { REGISTRATION_MARKET_NAMES } = await import("../seedMarkets");
      const allMarkets = await storage.getAllMarkets();
      const seen = new Set<string>();
      const registrationMarkets: { id: string; name: string; date: string; location: string }[] = [];
      for (const m of allMarkets) {
        if (REGISTRATION_MARKET_NAMES.includes(m.name) && !seen.has(m.name)) {
          seen.add(m.name);
          registrationMarkets.push({ id: m.id, name: m.name, date: m.date, location: m.location });
        }
      }
      res.json(registrationMarkets);
    } catch (error) {
      console.error("Error fetching public markets:", error);
      res.status(500).json({ error: "Failed to fetch markets" });
    }
  });

  app.get("/api/markets", requiresAuth, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const [invitations, categoryAccess] = await Promise.all([
          storage.getInvitationsByTraderId(traderId),
          storage.getCategoryAccessByTraderId(traderId),
        ]);
        const acceptedMarketIds = new Set(
          invitations.filter(inv => inv.status === 'accepted').map(inv => inv.marketId)
        );
        const accessibleCategoryIds = new Set(categoryAccess.map(ca => ca.categoryId));
        const allMarkets = await storage.getAllMarkets();
        const filtered = allMarkets.filter(m =>
          acceptedMarketIds.has(m.id) ||
          (m.categoryId != null && accessibleCategoryIds.has(m.categoryId))
        );
        return res.json(filtered.map(withAutoStatus));
      }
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
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const [invitations, categoryAccess] = await Promise.all([
          storage.getInvitationsByTraderId(traderId),
          storage.getCategoryAccessByTraderId(traderId),
        ]);
        const hasAcceptedInvitation = invitations.some(
          inv => inv.marketId === req.params.id && inv.status === 'accepted'
        );
        const hasCategoryAccess = market.categoryId != null &&
          categoryAccess.some(ca => ca.categoryId === market.categoryId);
        if (!hasAcceptedInvitation && !hasCategoryAccess) {
          return res.status(403).json({ error: "Access denied" });
        }
      }
      let category = null;
      if (market.categoryId) {
        category = await storage.getMarketCategoryById(market.categoryId);
      }
      const resolved = resolveVenueFields(market, category);
      res.json({
        ...withAutoStatus(market),
        ...resolved.values,
        venueFieldSources: resolved.sources,
        categoryDetails: category ? {
          marketManualUrl: category.marketManualUrl,
          marketManualFileName: category.marketManualFileName,
          codeOfConductUrl: category.codeOfConductUrl,
          codeOfConductFileName: category.codeOfConductFileName,
          floorplanUrl: category.floorplanUrl,
          floorplanFileName: category.floorplanFileName,
          wifiName: category.wifiName,
          wifiPassword: category.wifiPassword,
          wasteFacilities: category.wasteFacilities,
          waterFacilities: category.waterFacilities,
          loadingBays: category.loadingBays,
          siteContacts: category.siteContacts,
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
      const categoryIds = [...new Set(acceptedMarkets.map(m => m.categoryId).filter(Boolean))] as string[];
      const categories = categoryIds.length > 0 ? await storage.getAllMarketCategories() : [];
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      const enrichedMarkets = acceptedMarkets.map((market) => {
        let categoryDetails = null;
        if (market.categoryId) {
          const category = categoryMap.get(market.categoryId);
          if (category) {
            categoryDetails = {
              marketManualUrl: category.marketManualUrl,
              marketManualFileName: category.marketManualFileName,
              codeOfConductUrl: category.codeOfConductUrl,
              codeOfConductFileName: category.codeOfConductFileName,
              floorplanUrl: category.floorplanUrl,
              floorplanFileName: category.floorplanFileName,
            };
          }
        }
        return { ...withAutoStatus(market), categoryDetails };
      });
      res.json(enrichedMarkets);
    } catch (error) {
      console.error("Error fetching accepted markets:", error);
      res.status(500).json({ error: "Failed to fetch accepted markets" });
    }
  });

  app.get("/api/markets/trader/:traderId/relevant", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const relevantMarkets = await storage.getRelevantMarketsForTrader(req.params.traderId);
      const categoryIds = [...new Set(relevantMarkets.map(r => r.market.categoryId).filter(Boolean))] as string[];
      const categories = categoryIds.length > 0 ? await storage.getAllMarketCategories() : [];
      const categoryMap = new Map(categories.map(c => [c.id, c]));

      const enrichedMarkets = relevantMarkets.map(({ market, invitationStatus }) => {
        let categoryDetails = null;
        if (market.categoryId) {
          const category = categoryMap.get(market.categoryId);
          if (category) {
            categoryDetails = {
              marketManualUrl: category.marketManualUrl,
              marketManualFileName: category.marketManualFileName,
              codeOfConductUrl: category.codeOfConductUrl,
              codeOfConductFileName: category.codeOfConductFileName,
              floorplanUrl: category.floorplanUrl,
              floorplanFileName: category.floorplanFileName,
            };
          }
        }
        return { ...withAutoStatus(market), categoryDetails, invitationStatus };
      });
      res.json(enrichedMarkets);
    } catch (error) {
      console.error("Error fetching relevant markets:", error);
      res.status(500).json({ error: "Failed to fetch relevant markets" });
    }
  });

  app.get("/api/markets/trader/:traderId/available", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const availableMarkets = await storage.getAvailableMarketsForTrader(req.params.traderId);
      const enriched = availableMarkets.map(market => withAutoStatus(market));
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching available markets:", error);
      res.status(500).json({ error: "Failed to fetch available markets" });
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
      io.to("staff").emit("market:created", { marketId: market.id });
      res.status(201).json(withAutoStatus(market));
    } catch (error) {
      console.error("Error creating market:", error);
      res.status(400).json({ error: "Invalid market data" });
    }
  });

  const bulkSeriesSchema = z.object({
    sourceMarketId: z.string().min(1).max(100),
    dateRanges: z.array(z.object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format"),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD format").optional(),
    })).min(1).max(200),
  });

  app.post("/api/markets/bulk-series", requireStaff, async (req, res) => {
    try {
      const { sourceMarketId, dateRanges } = bulkSeriesSchema.parse(req.body);

      const sourceMarket = await storage.getMarketById(sourceMarketId);
      if (!sourceMarket) {
        return res.status(404).json({ error: "Source market not found" });
      }

      const sourceDocs = await storage.getMarketDocuments(sourceMarketId);
      const sourceInterestRequests = await storage.getInterestRequestsByMarketId(sourceMarketId);
      const acceptedInterests = sourceInterestRequests.filter(r => r.status === 'accepted');
      const sourceInvitations = await storage.getInvitationsByMarketId(sourceMarketId);
      const acceptedInvitations = sourceInvitations.filter(inv => inv.status === 'accepted');

      // All events created in this single bulk-series call share a series id, including
      // the source event itself. If the source already has a series id, reuse it so
      // repeated "Repeat" calls keep extending the same series.
      const seriesId = sourceMarket.seriesId || randomUUID();
      if (!sourceMarket.seriesId) {
        await storage.updateMarket(sourceMarket.id, { seriesId });
      }

      const results: {
        index: number;
        success: boolean;
        market?: ReturnType<typeof withAutoStatus>;
        error?: string;
        date: string;
        copiedTraders: number;
        warnings: string[];
      }[] = [];

      for (let i = 0; i < dateRanges.length; i++) {
        const range = dateRanges[i];
        try {
          const marketData = sanitizeObject(insertMarketSchema.parse({
            organiserId: sourceMarket.organiserId,
            categoryId: sourceMarket.categoryId,
            name: sourceMarket.name,
            location: sourceMarket.location,
            date: range.startDate,
            endDate: range.endDate || undefined,
            startTime: sourceMarket.startTime,
            endTime: sourceMarket.endTime,
            capacity: sourceMarket.capacity,
            status: 'upcoming',
            wasteFacilities: sourceMarket.wasteFacilities || undefined,
            waterFacilities: sourceMarket.waterFacilities || undefined,
            loadingBays: sourceMarket.loadingBays || undefined,
            keyContactDetails: sourceMarket.keyContactDetails || undefined,
            wifiName: sourceMarket.wifiName || undefined,
            wifiPassword: sourceMarket.wifiPassword || undefined,
            seriesId,
          }));

          const newMarket = await storage.createMarket(marketData);
          const warnings: string[] = [];

          let failedDocs = 0;
          for (const doc of sourceDocs) {
            try {
              await storage.createMarketDocument({
                marketId: newMarket.id,
                documentType: doc.documentType,
                fileName: doc.fileName,
                fileUrl: doc.fileUrl,
              });
            } catch {
              failedDocs++;
            }
          }
          if (failedDocs > 0) {
            warnings.push(`${failedDocs} of ${sourceDocs.length} document(s) failed to copy`);
          }

          let copiedCount = 0;
          let failedTraderCopies = 0;
          const copiedTraderIds = new Set<string>();

          for (const request of acceptedInterests) {
            try {
              await storage.createInterestRequest({
                traderId: request.traderId,
                marketId: newMarket.id,
                traderMessage: request.traderMessage || '',
                status: 'accepted',
                organiserResponse: 'Automatically copied from repeated event',
                assignedStallNumber: request.assignedStallNumber || undefined,
              });
              copiedCount++;
              copiedTraderIds.add(request.traderId);
            } catch {
              failedTraderCopies++;
            }
          }

          for (const inv of acceptedInvitations) {
            if (copiedTraderIds.has(inv.traderId)) continue;
            try {
              await storage.createInvitation({
                traderId: inv.traderId,
                marketId: newMarket.id,
                stallNumber: inv.stallNumber || undefined,
                status: 'accepted',
                respondedAt: new Date(),
              });
              copiedCount++;
              copiedTraderIds.add(inv.traderId);
            } catch {
              failedTraderCopies++;
            }
          }
          if (failedTraderCopies > 0) {
            warnings.push(`${failedTraderCopies} trader assignment(s) failed to copy`);
          }

          await logActivity({
            actionType: 'market_created',
            description: `Market "${newMarket.name}" created for ${newMarket.date} (bulk series)`,
            targetType: 'market',
            targetId: newMarket.id,
            targetName: newMarket.name,
          });

          io.to("staff").emit("market:created", { marketId: newMarket.id });

          results.push({ index: i, success: true, market: withAutoStatus(newMarket), date: range.startDate, copiedTraders: copiedCount, warnings });
        } catch (error: any) {
          results.push({ index: i, success: false, error: error?.message || 'Unknown error', date: range.startDate, copiedTraders: 0, warnings: [] });
        }
      }

      const succeeded = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      res.status(201).json({ results, succeeded, failed, total: dateRanges.length });
    } catch (error: any) {
      console.error("Error creating bulk market series:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid request data", details: error.errors });
      res.status(500).json({ error: "Failed to create market series" });
    }
  });

  app.patch("/api/markets/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMarketSchema.partial().parse(req.body));
      const market = await storage.updateMarket(req.params.id, validatedData);
      if (!market) {
        return res.status(404).json({ error: "Market not found" });
      }
      io.to("staff").emit("market:updated", { marketId: market.id });
      res.json(withAutoStatus(market));
    } catch (error: any) {
      console.error("Error updating market:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update market" });
    }
  });

  // List the other events in the same series (siblings of :id), split by upcoming/past.
  // Used by the "Apply to other events?" prompt to let the user choose which to update.
  app.get("/api/markets/:id/series-peers", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const market = await storage.getMarketById(req.params.id);
      if (!market) return res.status(404).json({ error: "Market not found" });
      if (!market.seriesId) return res.json({ seriesId: null, upcoming: [], past: [] });

      const siblings = (await storage.getMarketsBySeriesId(market.seriesId)).filter(m => m.id !== market.id);
      const today = new Date().toISOString().slice(0, 10);
      const upcoming = siblings.filter(m => m.date >= today).map(m => ({
        id: m.id, name: m.name, date: m.date, endDate: m.endDate, status: withAutoStatus(m).status,
      }));
      const past = siblings.filter(m => m.date < today).map(m => ({
        id: m.id, name: m.name, date: m.date, endDate: m.endDate, status: withAutoStatus(m).status,
      }));
      res.json({ seriesId: market.seriesId, upcoming, past });
    } catch (error) {
      console.error("Error fetching series peers:", error);
      res.status(500).json({ error: "Failed to fetch series peers" });
    }
  });

  // Apply selected per-event field changes to chosen sibling events in the same series.
  // The caller picks which events to update (upcoming usually default-checked, past unchecked).
  // Only whitelisted per-event fields are applied — venue-level fields (wifi/facilities/loading)
  // belong on the category and are not part of this endpoint.
  const applyToSeriesSchema = z.object({
    targetMarketIds: z.array(z.string().uuid()).min(1).max(500),
    fields: z.object({
      name: z.string().max(200).optional(),
      description: z.string().max(5000).optional(),
      location: z.string().max(500).optional(),
      startTime: z.string().regex(/^\d{1,2}:\d{2}$/).optional(),
      endTime: z.string().regex(/^\d{1,2}:\d{2}$/).optional(),
      capacity: z.string().max(20).optional(),
      keyContactDetails: z.string().max(2000).optional(),
      // Cancellation can also be replicated across the series. Only "cancelled" is
      // allowed here — un-cancelling is intentionally per-event to avoid surprises.
      status: z.literal("cancelled").optional(),
      cancellationReason: z.string().max(2000).optional(),
    }).refine(obj => Object.keys(obj).length > 0, { message: "At least one field must be provided" }),
  });

  app.post("/api/markets/:id/apply-to-series", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { targetMarketIds, fields } = applyToSeriesSchema.parse(req.body);
      const sourceMarket = await storage.getMarketById(req.params.id);
      if (!sourceMarket) return res.status(404).json({ error: "Market not found" });
      if (!sourceMarket.seriesId) {
        return res.status(400).json({ error: "Source market is not part of a series" });
      }

      const cleanFields = sanitizeObject(fields);
      const isCancellation = cleanFields.status === "cancelled";
      const updated = await storage.bulkUpdateMarketsInSeries(sourceMarket.seriesId, targetMarketIds, cleanFields);

      // Audit-log the bulk change so we can trace who applied which fields to
      // which sibling events. The endpoint can update venue info as well as
      // broader event fields (name, times, status, etc.), so the event type is
      // deliberately field-agnostic for clean downstream filtering.
      const auditFieldSummary = Object.entries(cleanFields)
        .map(([name, value]) => `${name}=${sanitizeLogValue(String(value ?? ""))}`)
        .join(", ");
      for (const m of updated) {
        logSecurityEventFromRequest(
          req,
          "market_fields_applied_to_series",
          `Applied series-wide change from market ${sanitizeLogValue(sourceMarket.id)} ("${sanitizeLogValue(sourceMarket.name)}"): ${auditFieldSummary}`,
          "market",
          m.id,
        );
      }

      // For cancellations, log a per-event activity entry that mirrors the dedicated
      // /api/markets/:id/cancel route's market_cancelled action so each cancelled
      // event shows up correctly in audit trails. Trader-facing cancellation
      // messages are intentionally still authored on the source event only.
      if (isCancellation) {
        for (const m of updated) {
          await logActivity({
            actionType: 'market_cancelled',
            description: `Market "${m.name}" cancelled${cleanFields.cancellationReason ? `: ${cleanFields.cancellationReason}` : ''} (via apply-to-series from "${sourceMarket.name}")`,
            targetType: 'market',
            targetId: m.id,
            targetName: m.name,
          });
        }
      } else {
        await logActivity({
          actionType: 'market_updated',
          description: `Applied changes to ${updated.length} other event(s) in series of "${sourceMarket.name}"`,
          targetType: 'market',
          targetId: sourceMarket.id,
          targetName: sourceMarket.name,
        });
      }

      for (const m of updated) {
        io.to("staff").emit("market:updated", { marketId: m.id });
      }

      res.json({ updatedCount: updated.length, updatedMarketIds: updated.map(m => m.id) });
    } catch (error: any) {
      console.error("Error applying changes to series:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to apply changes to series" });
    }
  });

  // Copy a trader booking (invitation) from the source event to selected sibling
  // events in the same series. Reuses storage.createInvitation so the trader gets
  // the same notification + activity log they'd receive from a normal booking.
  // Skips peers where the trader is already booked.
  const copyInvitationToSeriesSchema = z.object({
    traderId: z.string().uuid(),
    stallNumber: z.string().max(50).optional(),
    targetMarketIds: z.array(z.string().uuid()).min(1).max(500),
    skipNotifications: z.boolean().optional(),
  });

  app.post("/api/markets/:id/copy-invitation-to-series", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { traderId, stallNumber, targetMarketIds, skipNotifications } = copyInvitationToSeriesSchema.parse(req.body);
      const sourceMarket = await storage.getMarketById(req.params.id);
      if (!sourceMarket) return res.status(404).json({ error: "Market not found" });
      if (!sourceMarket.seriesId) {
        return res.status(400).json({ error: "Source market is not part of a series" });
      }

      // Restrict targets to peers in the same series.
      const peers = await storage.getMarketsBySeriesId(sourceMarket.seriesId);
      const peerIdSet = new Set(peers.map(p => p.id));
      const validTargetIds = targetMarketIds.filter(id => peerIdSet.has(id) && id !== sourceMarket.id);

      const trader = await storage.getTraderById(traderId);
      if (!trader) return res.status(404).json({ error: "Trader not found" });

      const created: { marketId: string; invitationId: string }[] = [];
      const skipped: { marketId: string; reason: string }[] = [];

      for (const marketId of validTargetIds) {
        const existing = await storage.getInvitationsByMarketId(marketId);
        if (existing.some(inv => inv.traderId === traderId)) {
          skipped.push({ marketId, reason: "already booked" });
          continue;
        }

        // Reuse the same booking pathway as POST /api/invitations so expired-doc
        // checks, conversation threads, notifications, and socket emits stay in sync.
        const result = await createInvitationWithSideEffects(
          io,
          { traderId, marketId, stallNumber: stallNumber?.trim() || undefined },
          { skipNotifications: skipNotifications === true },
        );
        if (!result.ok) {
          skipped.push({ marketId, reason: result.error });
          continue;
        }
        created.push({ marketId, invitationId: result.invitation.id });
      }

      await logActivity({
        actionType: "invitation_sent",
        description: `Copied "${trader.businessName}" booking from "${sourceMarket.name}" to ${created.length} other event(s) in the series`,
        targetType: "market",
        targetId: sourceMarket.id,
        targetName: sourceMarket.name,
      });

      res.json({ createdCount: created.length, skippedCount: skipped.length, created, skipped });
    } catch (error: any) {
      console.error("Error copying invitation to series:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to copy invitation across series" });
    }
  });

  app.get("/api/markets/:marketId/emergency-info", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId;
        const invitations = await storage.getInvitationsByTraderId(traderId!);
        const hasAccess = invitations.some(inv => inv.marketId === req.params.marketId && inv.status === 'accepted');
        if (!hasAccess) {
          const categoryAccess = await storage.getCategoryAccessByTraderId(traderId!);
          const market = await storage.getMarketById(req.params.marketId);
          const hasCategoryAccess = market?.categoryId && categoryAccess.some(ca => ca.categoryId === market.categoryId);
          if (!hasCategoryAccess) {
            return res.status(403).json({ error: "Access denied" });
          }
        }
      }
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

  app.post("/api/markets/:id/cancel", requireOrganiser, validateParams(idParamsSchema), reauthLimiter, async (req, res) => {
    try {
      const cancelSchema = z.object({
        password: z.string().min(1).max(128),
        reason: z.string().max(2000).optional(),
        sendMessage: z.preprocess((v) => v === null ? undefined : v, z.boolean().optional()),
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
        cancellationReason: reason || undefined,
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
          const subject = `Event Cancelled: ${market.name}`;

          try {
            const results = await storage.batchCreateCancellationNotifications(
              acceptedTraderIds,
              subject,
              messageContent,
              market.name
            );
            for (const result of results) {
              io.to(`trader_${result.traderId}`).emit("conversation:updated", { threadId: result.threadId, traderId: result.traderId });
              io.to(`trader_${result.traderId}`).emit("notifications:updated", { type: "trader", traderId: result.traderId });
            }
          } catch (cancelErr) {
            console.error("Failed to send cancellation notifications:", cancelErr);
          }
        }
      }

      res.json(withAutoStatus(market));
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
      io.to("staff").emit("market:deleted", { marketId: req.params.id });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market:", error);
      res.status(500).json({ error: "Failed to delete market" });
    }
  });

  app.get("/api/markets/:marketId/documents", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId;
        const invitations = await storage.getInvitationsByTraderId(traderId!);
        const hasAccess = invitations.some(inv => inv.marketId === req.params.marketId && inv.status === 'accepted');
        if (!hasAccess) {
          const categoryAccess = await storage.getCategoryAccessByTraderId(traderId!);
          const market = await storage.getMarketById(req.params.marketId);
          const hasCategoryAccess = market?.categoryId && categoryAccess.some(ca => ca.categoryId === market.categoryId);
          if (!hasCategoryAccess) {
            return res.status(403).json({ error: "Access denied" });
          }
        }
      }
      const docs = await storage.getMarketDocuments(req.params.marketId);
      res.json(docs);
    } catch (error) {
      console.error("Error fetching market documents:", error);
      res.status(500).json({ error: "Failed to fetch market documents" });
    }
  });

  app.post("/api/markets/:marketId/documents", requireStaff, validateParams(marketIdParamsSchema), uploadLimiter, uploadSemaphoreMiddleware, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const { documentType } = req.body;
      if (!documentType) {
        return res.status(400).json({ error: "Document type is required" });
      }
      const fileUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
      const doc = await storage.createMarketDocument({
        marketId: req.params.marketId,
        documentType,
        fileName: req.file.originalname,
        fileUrl,
      });
      res.status(201).json(doc);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error uploading market document:", error);
      res.status(500).json({ error: "Failed to upload market document" });
    }
  });

  app.delete("/api/markets/:marketId/documents/:docId", requireStaff, validateParams(marketIdAndDocIdParamsSchema), async (req, res) => {
    try {
      const docs = await storage.getMarketDocuments(req.params.marketId);
      const doc = docs.find(d => d.id === req.params.docId);
      if (doc?.fileUrl?.startsWith('/objects/')) {
        try { await deleteObject(doc.fileUrl); } catch (e) { /* ignore */ }
      }
      const success = await storage.deleteMarketDocument(req.params.docId);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      logSecurityEventFromRequest(req, "document_deleted", `Market document ${req.params.docId} deleted from market ${req.params.marketId}`, "market_document", req.params.docId);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting market document:", error);
      res.status(500).json({ error: "Failed to delete market document" });
    }
  });

  app.get("/api/categories", requiresAuth, async (req, res) => {
    try {
      const categories = await storage.getAllMarketCategories();
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const accessibleIds = await getTraderAccessibleCategoryIds(traderId);
        const filtered = categories.filter(c => accessibleIds.has(c.id));
        res.json(filtered.map(({ wifiPassword, siteContacts, ...safe }) => safe));
      } else {
        res.json(categories);
      }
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
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId!;
        const accessibleIds = await getTraderAccessibleCategoryIds(traderId);
        if (!accessibleIds.has(category.id)) {
          return res.status(403).json({ error: "Access denied" });
        }
        const { wifiPassword, siteContacts, ...safe } = category;
        res.json(safe);
      } else {
        res.json(category);
      }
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

      const [trader, category] = await Promise.all([
        storage.getTraderById(validatedData.traderId),
        storage.getMarketCategoryById(validatedData.categoryId)
      ]);

      // Auto-accept Excel-imported traders: if they have never been invited, mark them
      // as active/accepted so they appear as live traders without needing to log in.
      if (trader && trader.inviteStatus === "not_invited") {
        await storage.updateTrader(trader.id, {
          status: "active",
          inviteStatus: "accepted",
        });
      }

      try {
        if (trader && category) {
          await storage.createTraderNotification({
            traderId: validatedData.traderId,
            type: 'market_access',
            title: 'Market Access Granted',
            content: `You now have access to ${category.name}. You can browse available markets and submit interest requests.`,
            relatedId: category.id,
            isRead: false
          });
          io.to(`trader_${validatedData.traderId}`).emit('notifications:updated', {
            type: 'trader',
            traderId: validatedData.traderId
          });
        }
      } catch (notifError) {
        console.error("Error sending market access notification:", notifError);
      }

      res.status(201).json(access);
    } catch (error) {
      console.error("Error creating category access:", error);
      res.status(400).json({ error: "Invalid category access data" });
    }
  });

  app.patch("/api/category-access/trader/:traderId/category/:categoryId/tags", requireStaff, validateParams(traderIdAndCategoryIdParamsSchema), async (req, res) => {
    try {
      const updateSchema = z.object({
        primaryTag: z.string().max(100).nullable().optional(),
        subTags: z.string().max(5000).nullable().optional(),
      });
      const data = updateSchema.parse(req.body);
      const updated = await storage.updateCategoryAccessTags(req.params.traderId, req.params.categoryId, data);
      if (!updated) {
        return res.status(404).json({ error: "Category access not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating category access tags:", error);
      res.status(400).json({ error: "Failed to update category access tags" });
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
      io.to("staff").emit("stall:created", { categoryId: stall.categoryId });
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
      io.to("staff").emit("stall:updated", { stallId: stall.id, categoryId: stall.categoryId });
      res.json(stall);
    } catch (error) {
      console.error("Error updating stall:", error);
      res.status(400).json({ error: "Invalid stall data" });
    }
  });

  app.delete("/api/stalls/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const existingStall = await storage.getStallById(req.params.id);
      const success = await storage.deleteStall(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Stall not found" });
      }
      io.to("staff").emit("stall:deleted", { stallId: req.params.id, categoryId: existingStall?.categoryId });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting stall:", error);
      res.status(500).json({ error: "Failed to delete stall" });
    }
  });
}
