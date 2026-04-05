import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireStaff } from "../auth";
import { insertCalendarEventSchema, type CalendarEvent } from "@shared/schema";
import { z } from "zod";
import { sanitizeObject, validateParams, validateQuery, idParamsSchema } from "../validation";
import { isTraderRole } from "./shared";

const calendarQuerySchema = z.object({
  rangeStart: z.string().max(20).optional(),
  rangeEnd: z.string().max(20).optional(),
});

interface ExpandedCalendarEvent extends CalendarEvent {
  occurrenceDate?: string;
  isOccurrence?: boolean;
  occurrenceIndex?: number;
}

function expandRecurringEvents(events: CalendarEvent[], rangeStart?: string, rangeEnd?: string): ExpandedCalendarEvent[] {
  const expanded: ExpandedCalendarEvent[] = [];

  for (const event of events) {
    if (event.recurrenceType === 'none') {
      if (rangeStart && event.endDate < rangeStart) continue;
      if (rangeEnd && event.startDate > rangeEnd) continue;
      expanded.push(event);
      continue;
    }

    const start = new Date(event.startDate);
    const end = new Date(event.endDate);
    const daySpan = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const recEnd = event.recurrenceEndDate ? new Date(event.recurrenceEndDate) : new Date(start);
    if (!event.recurrenceEndDate) {
      recEnd.setFullYear(recEnd.getFullYear() + 1);
    }

    const maxDate = rangeEnd ? new Date(rangeEnd) : recEnd;
    const minDate = rangeStart ? new Date(rangeStart) : start;

    let current = new Date(start);
    let occurrenceIndex = 0;

    while (current <= recEnd && current <= maxDate) {
      const occurrenceStart = current.toISOString().split('T')[0];
      const occurrenceEnd = new Date(current);
      occurrenceEnd.setDate(occurrenceEnd.getDate() + daySpan);
      const occurrenceEndStr = occurrenceEnd.toISOString().split('T')[0];

      if (occurrenceEndStr >= (rangeStart || '0000-01-01')) {
        if (!(event.excludedDates || []).includes(occurrenceStart)) {
          expanded.push({
            ...event,
            occurrenceDate: occurrenceStart,
            startDate: occurrenceStart,
            endDate: occurrenceEndStr,
            isOccurrence: occurrenceIndex > 0,
            occurrenceIndex,
          });
        }
      }

      occurrenceIndex++;
      const next = new Date(current);
      switch (event.recurrenceType) {
        case 'weekly':
          next.setDate(next.getDate() + 7);
          break;
        case 'fortnightly':
          next.setDate(next.getDate() + 14);
          break;
        case 'monthly':
          next.setMonth(next.getMonth() + 1);
          break;
      }
      current = next;
    }
  }

  return expanded;
}

export function registerCalendarEventRoutes(app: Express): void {
  app.get("/api/calendar-events", requiresAuth, validateQuery(calendarQuerySchema), async (req, res) => {
    try {
      const rangeStart = typeof req.query.rangeStart === "string" ? req.query.rangeStart : undefined;
      const rangeEnd = typeof req.query.rangeEnd === "string" ? req.query.rangeEnd : undefined;
      let events;

      if (isTraderRole(req)) {
        events = await storage.getCalendarEventsByVisibility("everyone");
      } else {
        events = await storage.getAllCalendarEvents();
      }

      const expanded = expandRecurringEvents(events, rangeStart, rangeEnd);
      res.json(expanded);
    } catch (error) {
      console.error("Error fetching calendar events:", error);
      res.status(500).json({ error: "Failed to fetch calendar events" });
    }
  });

  app.get("/api/calendar-events/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const event = await storage.getCalendarEventById(req.params.id);
      if (!event) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      if (isTraderRole(req) && event.visibility === 'organisers_only') {
        return res.status(403).json({ error: "Access denied" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching calendar event:", error);
      res.status(500).json({ error: "Failed to fetch calendar event" });
    }
  });

  app.post("/api/calendar-events", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertCalendarEventSchema.parse(req.body));
      if (validatedData.endDate && validatedData.startDate && validatedData.endDate < validatedData.startDate) {
        return res.status(400).json({ error: "End date must not be before start date" });
      }
      if (validatedData.recurrenceEndDate && validatedData.startDate && validatedData.recurrenceEndDate < validatedData.startDate) {
        return res.status(400).json({ error: "Recurrence end date must not be before start date" });
      }
      const staffId = req.session.user?.entityId;
      const event = await storage.createCalendarEvent({
        ...validatedData,
        createdBy: staffId || undefined,
      });
      io.to("staff").emit("calendar-event:created", { eventId: event.id });
      res.status(201).json(event);
    } catch (error: any) {
      console.error("Error creating calendar event:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(400).json({ error: "Invalid calendar event data" });
    }
  });

  app.patch("/api/calendar-events/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { createdBy, ...rest } = sanitizeObject(insertCalendarEventSchema.partial().parse(req.body));
      const validatedData = rest;
      const existing = await storage.getCalendarEventById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      const mergedStart = validatedData.startDate ?? existing.startDate;
      const mergedEnd = validatedData.endDate ?? existing.endDate;
      const mergedRecEnd = validatedData.recurrenceEndDate ?? existing.recurrenceEndDate;
      if (mergedEnd < mergedStart) {
        return res.status(400).json({ error: "End date must not be before start date" });
      }
      if (mergedRecEnd && mergedRecEnd < mergedStart) {
        return res.status(400).json({ error: "Recurrence end date must not be before start date" });
      }
      const event = await storage.updateCalendarEvent(req.params.id, validatedData);
      if (!event) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      io.to("staff").emit("calendar-event:updated", { eventId: event.id });
      res.json(event);
    } catch (error: any) {
      console.error("Error updating calendar event:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update calendar event" });
    }
  });

  app.delete("/api/calendar-events/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteCalendarEvent(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      io.to("staff").emit("calendar-event:deleted", { eventId: req.params.id });
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting calendar event:", error);
      res.status(500).json({ error: "Failed to delete calendar event" });
    }
  });

  app.post("/api/calendar-events/:id/exclude-date", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { date } = z.object({ date: z.string().max(50) }).parse(req.body);
      const event = await storage.addExcludedDate(req.params.id, date);
      if (!event) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      io.to("staff").emit("calendar-event:updated", { eventId: event.id });
      res.json(event);
    } catch (error: any) {
      console.error("Error excluding date:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to exclude date" });
    }
  });

  app.post("/api/calendar-events/:id/delete-future", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const { fromDate } = z.object({ fromDate: z.string().max(50) }).parse(req.body);
      const success = await storage.deleteCalendarEventAndFuture(req.params.id, fromDate);
      if (!success) {
        return res.status(404).json({ error: "Calendar event not found" });
      }
      io.to("staff").emit("calendar-event:deleted", { eventId: req.params.id });
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting future events:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to delete future events" });
    }
  });
}
