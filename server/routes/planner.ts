import type { Express } from "express";
import { storage } from "../storage";
import { requireStaff } from "../auth";
import { insertMarketPlannerDaySchema, insertMarketPlannerNoteSchema } from "@shared/schema";
import { z } from "zod";
import { sanitizeObject, validateParams, validateQuery } from "../validation";

const categoryYearQuerySchema = z.object({
  categoryId: z.string().min(1).max(100),
  year: z.coerce.number().int().min(2020).max(2050),
});

const categoryParamsSchema = z.object({
  categoryId: z.string().min(1).max(100),
});

const customColumnSchema = z.object({
  id: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  position: z.number().int().min(0),
});

const settingsUpdateSchema = z.object({
  customColumns: z.array(customColumnSchema).max(30),
});

function pad2(n: number): string { return n < 10 ? `0${n}` : `${n}`; }

function localDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function generateDatesForYear(year: number): string[] {
  const dates: string[] = [];
  const current = new Date(year, 0, 1);
  while (current.getFullYear() === year) {
    dates.push(localDateStr(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

export function registerPlannerRoutes(app: Express): void {
  app.get("/api/planner/days", requireStaff, validateQuery(categoryYearQuerySchema), async (req, res) => {
    try {
      const { categoryId, year } = categoryYearQuerySchema.parse(req.query);
      let days = await storage.getPlannerDays(categoryId, year);

      if (days.length === 0) {
        const generated = generateDatesForYear(year).map(date => ({
          categoryId,
          year,
          date,
          externalEvents: "",
          marketEvents: "",
          notes1: "",
          notes2: "",
          notTrading: "",
          ll1: "",
          ll2: "",
          customColumnData: {},
        }));
        await storage.bulkInsertPlannerDays(generated);
        days = await storage.getPlannerDays(categoryId, year);
      }

      res.json(days);
    } catch (error) {
      console.error("Error fetching planner days:", error);
      res.status(500).json({ error: "Failed to fetch planner days" });
    }
  });

  app.put("/api/planner/days", requireStaff, async (req, res) => {
    try {
      const validated = sanitizeObject(insertMarketPlannerDaySchema.parse(req.body));
      const day = await storage.upsertPlannerDay(validated);
      res.json(day);
    } catch (error) {
      console.error("Error upserting planner day:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid planner day data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to update planner day" });
      }
    }
  });

  app.get("/api/planner/settings/:categoryId", requireStaff, validateParams(categoryParamsSchema), async (req, res) => {
    try {
      const settings = await storage.getPlannerSettings(req.params.categoryId);
      res.json(settings || { categoryId: req.params.categoryId, guestColumnCount: 1, customColumns: [] });
    } catch (error) {
      console.error("Error fetching planner settings:", error);
      res.status(500).json({ error: "Failed to fetch planner settings" });
    }
  });

  app.put("/api/planner/settings/:categoryId", requireStaff, validateParams(categoryParamsSchema), async (req, res) => {
    try {
      const { customColumns } = settingsUpdateSchema.parse(req.body);
      const settings = await storage.upsertPlannerSettings(req.params.categoryId, customColumns.length, customColumns);
      res.json(settings);
    } catch (error) {
      console.error("Error updating planner settings:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid settings data" });
      } else {
        res.status(500).json({ error: "Failed to update planner settings" });
      }
    }
  });

  app.get("/api/planner/notes", requireStaff, validateQuery(categoryYearQuerySchema), async (req, res) => {
    try {
      const { categoryId, year } = categoryYearQuerySchema.parse(req.query);
      const notes = await storage.getPlannerNotes(categoryId, year);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching planner notes:", error);
      res.status(500).json({ error: "Failed to fetch planner notes" });
    }
  });

  app.post("/api/planner/notes", requireStaff, async (req, res) => {
    try {
      const user = req.user as any;
      const data = sanitizeObject(insertMarketPlannerNoteSchema.parse({
        ...req.body,
        createdBy: user?.displayName || user?.username || "Unknown",
        updatedBy: user?.displayName || user?.username || "Unknown",
      }));
      const note = await storage.createPlannerNote(data);
      res.json(note);
    } catch (error) {
      console.error("Error creating planner note:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid note data", details: error.errors });
      } else {
        res.status(500).json({ error: "Failed to create planner note" });
      }
    }
  });

  const noteIdParamsSchema = z.object({ id: z.string().min(1).max(100) });

  app.put("/api/planner/notes/:id", requireStaff, validateParams(noteIdParamsSchema), async (req, res) => {
    try {
      const existing = await storage.getPlannerNoteById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Note not found" });
      }
      const user = req.user as any;
      const { subject, body } = z.object({
        subject: z.string().min(1).max(500),
        body: z.string().max(10000),
      }).parse(req.body);
      const updatedBy = user?.displayName || user?.username || "Unknown";
      const note = await storage.updatePlannerNote(req.params.id, subject, body, updatedBy);
      res.json(note);
    } catch (error) {
      console.error("Error updating planner note:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "Invalid note data" });
      } else {
        res.status(500).json({ error: "Failed to update planner note" });
      }
    }
  });

  app.delete("/api/planner/notes/:id", requireStaff, validateParams(noteIdParamsSchema), async (req, res) => {
    try {
      const deleted = await storage.deletePlannerNote(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Note not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting planner note:", error);
      res.status(500).json({ error: "Failed to delete planner note" });
    }
  });
}
