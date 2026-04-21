import type { Express } from "express";
import { storage } from "../storage";
import { requiresAuth, requireOrganiser, enforceTraderScope } from "../auth";
import { insertDocumentTypeDefinitionSchema, insertTraderCustomDocumentCategorySchema } from "@shared/schema";
import { sanitizeObject, validateParams, idParamsSchema, traderIdParamsSchema } from "../validation";
import { z } from "zod";
import { isTraderRole, denyAccess } from "./shared";

export function registerDocumentTypeRoutes(app: Express): void {
  // Document type catalogue (any authenticated user). Returns all types so the
  // UI can render archived types as read-only history; clients filter on `active`.
  app.get("/api/document-types", requiresAuth, async (_req, res) => {
    try {
      const types = await storage.getAllDocumentTypeDefinitions();
      res.json(types);
    } catch (error) {
      console.error("Error fetching document type definitions:", error);
      res.status(500).json({ error: "Failed to fetch document types" });
    }
  });

  // Full catalogue including archived (organiser-only, used by management UI)
  app.get("/api/document-types/all", requireOrganiser, async (_req, res) => {
    try {
      const types = await storage.getAllDocumentTypeDefinitions();
      res.json(types);
    } catch (error) {
      console.error("Error fetching all document type definitions:", error);
      res.status(500).json({ error: "Failed to fetch document types" });
    }
  });

  app.post("/api/document-types", requireOrganiser, async (req, res) => {
    try {
      const validated = sanitizeObject(insertDocumentTypeDefinitionSchema.parse(req.body));
      const existing = await storage.getDocumentTypeDefinitionByKey(validated.key);
      if (existing) {
        return res.status(409).json({ error: "A document type with this key already exists" });
      }
      const created = await storage.createDocumentTypeDefinition(validated);
      res.status(201).json(created);
    } catch (error: any) {
      console.error("Error creating document type:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid document type data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create document type" });
    }
  });

  app.patch("/api/document-types/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      // Don't allow changing the key once set (data integrity for existing uploaded documents)
      const updateSchema = insertDocumentTypeDefinitionSchema.partial().omit({ key: true });
      const validated = sanitizeObject(updateSchema.parse(req.body));
      const updated = await storage.updateDocumentTypeDefinition(req.params.id, validated);
      if (!updated) {
        return res.status(404).json({ error: "Document type not found" });
      }
      res.json(updated);
    } catch (error: any) {
      console.error("Error updating document type:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid document type data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update document type" });
    }
  });

  // Archive (soft-delete) — sets active=false; preserves historical uploaded docs
  app.post("/api/document-types/:id/archive", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const updated = await storage.updateDocumentTypeDefinition(req.params.id, { active: false });
      if (!updated) {
        return res.status(404).json({ error: "Document type not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error archiving document type:", error);
      res.status(500).json({ error: "Failed to archive document type" });
    }
  });

  app.post("/api/document-types/:id/restore", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const updated = await storage.updateDocumentTypeDefinition(req.params.id, { active: true });
      if (!updated) {
        return res.status(404).json({ error: "Document type not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error restoring document type:", error);
      res.status(500).json({ error: "Failed to restore document type" });
    }
  });

  // Per-trader custom document categories
  app.get("/api/document-types/custom/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const rows = await storage.getTraderCustomDocumentCategories(req.params.traderId);
      res.json(rows);
    } catch (error) {
      console.error("Error fetching custom document categories:", error);
      res.status(500).json({ error: "Failed to fetch custom document categories" });
    }
  });

  app.post("/api/document-types/custom", requiresAuth, async (req, res) => {
    try {
      const validated = sanitizeObject(insertTraderCustomDocumentCategorySchema.parse(req.body));
      if (isTraderRole(req) && validated.traderId !== req.session.user!.entityId) {
        return denyAccess(res);
      }
      // Reject keys that clash with global catalogue
      const globalDef = await storage.getDocumentTypeDefinitionByKey(validated.key);
      if (globalDef) {
        return res.status(409).json({ error: "This key is reserved by a global document type" });
      }
      const existing = await storage.getTraderCustomDocumentCategoryByKey(validated.traderId, validated.key);
      if (existing) {
        return res.status(409).json({ error: "A custom category with this key already exists" });
      }
      const created = await storage.createTraderCustomDocumentCategory(validated);
      res.status(201).json(created);
    } catch (error: any) {
      console.error("Error creating custom document category:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid custom category data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create custom category" });
    }
  });

  // Remove a per-trader custom document category. Blocks if any documents
  // have already been uploaded under this category for the trader.
  app.delete("/api/document-types/custom/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const category = await storage.getTraderCustomDocumentCategoryById(req.params.id);
      if (!category) {
        return res.status(404).json({ error: "Document type not found" });
      }
      const traderDocs = await storage.getDocumentsByTraderId(category.traderId);
      const inUse = traderDocs.filter(d => d.documentType === category.key).length;
      if (inUse > 0) {
        return res.status(409).json({
          error: `Can't remove this document type — the trader has ${inUse} document${inUse === 1 ? '' : 's'} uploaded under it. Delete those uploads first.`,
        });
      }
      const removed = await storage.deleteTraderCustomDocumentCategory(req.params.id);
      if (!removed) {
        return res.status(404).json({ error: "Document type not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting custom document category:", error);
      res.status(500).json({ error: "Failed to remove document type" });
    }
  });

  // Reorder — accepts an ordered list of ids
  app.post("/api/document-types/reorder", requireOrganiser, async (req, res) => {
    try {
      const schema = z.object({ ids: z.array(z.string()).min(1) });
      const { ids } = schema.parse(req.body);
      let order = 10;
      for (const id of ids) {
        await storage.updateDocumentTypeDefinition(id, { sortOrder: order });
        order += 10;
      }
      const updated = await storage.getAllDocumentTypeDefinitions();
      res.json(updated);
    } catch (error: any) {
      console.error("Error reordering document types:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid reorder data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to reorder document types" });
    }
  });
}
