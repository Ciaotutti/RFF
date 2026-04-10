import type { Express } from "express";
import { storage } from "../storage";
import { requireOrganiser, requireStaff } from "../auth";
import { z } from "zod";
import { validateQuery, UUID_REGEX } from "../validation";

const categoryIdQuerySchema = z.object({
  categoryId: z.string().regex(UUID_REGEX, "Invalid UUID format").optional(),
});

const templateItemSchema = z.object({
  id: z.string().min(1).max(200),
  label: z.string().min(1).max(2000),
  requiresNote: z.boolean().optional(),
});

const templateCategorySchema = z.object({
  category: z.string().min(1).max(200),
  items: z.array(templateItemSchema),
});

const updateBodySchema = z.object({
  openingTemplate: z.array(templateCategorySchema),
  closingTemplate: z.array(templateCategorySchema),
  packdownTemplate: z.array(templateCategorySchema).optional().nullable(),
  updatedBy: z.string().max(200).optional(),
});

export function registerSiteChecksTemplateRoutes(app: Express): void {
  app.get("/api/site-checks-template", requireStaff, validateQuery(categoryIdQuerySchema), async (req, res) => {
    try {
      const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
      const row = await storage.getSiteChecksTemplate(categoryId);
      if (!row) {
        return res.json({ openingTemplate: null, closingTemplate: null, packdownTemplate: null });
      }
      res.json(row);
    } catch (error) {
      console.error("Error fetching site checks template:", error);
      res.status(500).json({ error: "Failed to fetch site checks template" });
    }
  });

  app.put("/api/site-checks-template", requireOrganiser, validateQuery(categoryIdQuerySchema), async (req, res) => {
    try {
      const parsed = updateBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }
      const { openingTemplate, closingTemplate, packdownTemplate, updatedBy } = parsed.data;
      const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
      const result = await storage.upsertSiteChecksTemplate(openingTemplate, closingTemplate, updatedBy, categoryId, packdownTemplate);
      res.json(result);
    } catch (error) {
      console.error("Error saving site checks template:", error);
      res.status(500).json({ error: "Failed to save site checks template" });
    }
  });
}
