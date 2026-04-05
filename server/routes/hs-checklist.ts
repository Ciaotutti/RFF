import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requireOrganiser, requireStaff } from "../auth";
import { z } from "zod";
import { validateQuery, UUID_REGEX } from "../validation";

const categoryIdQuerySchema = z.object({
  categoryId: z.string().regex(UUID_REGEX, "Invalid UUID format").optional(),
});

const checklistItemSchema = z.object({
  category: z.string().min(1).max(200),
  items: z.array(z.string().min(1).max(2000)),
});

const updateTemplateBodySchema = z.object({
  template: z.array(checklistItemSchema),
  updatedBy: z.string().max(200).optional(),
});

export function registerHsChecklistRoutes(app: Express): void {
  app.get("/api/hs-checklist-template", requireStaff, validateQuery(categoryIdQuerySchema), async (req, res) => {
    try {
      const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
      const row = await storage.getHsChecklistTemplate(categoryId);
      if (!row) {
        return res.json({ template: null });
      }
      res.json(row);
    } catch (error) {
      console.error("Error fetching H&S checklist template:", error);
      res.status(500).json({ error: "Failed to fetch checklist template" });
    }
  });

  app.put("/api/hs-checklist-template", requireOrganiser, validateQuery(categoryIdQuerySchema), async (req, res) => {
    try {
      const parsed = updateTemplateBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }
      const { template, updatedBy } = parsed.data;
      const categoryId = typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
      const result = await storage.upsertHsChecklistTemplate(template, updatedBy, categoryId);
      io.to("staff").emit("checklist-template:updated", { categoryId });
      res.json(result);
    } catch (error) {
      console.error("Error saving H&S checklist template:", error);
      res.status(500).json({ error: "Failed to save checklist template" });
    }
  });
}
