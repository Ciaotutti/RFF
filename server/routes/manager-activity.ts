import type { Express } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireOrganiser } from "../auth";
import { validateQuery } from "../validation";

const querySchema = z.object({
  managerName: z.string().max(200).optional(),
  marketId: z.string().max(100).optional(),
  actionType: z.string().max(100).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export function registerManagerActivityRoutes(app: Express): void {
  app.get(
    "/api/manager-activity",
    requireOrganiser,
    validateQuery(querySchema),
    async (req, res) => {
      try {
        const q = req.query as z.infer<typeof querySchema>;
        const limit = q.limit ?? 50;
        const offset = q.offset ?? 0;
        const result = await storage.getManagerActivity(
          {
            managerName: q.managerName,
            marketId: q.marketId,
            actionType: q.actionType,
            startDate: q.startDate,
            endDate: q.endDate,
          },
          limit,
          offset,
        );
        res.json(result);
      } catch (err) {
        console.error("Failed to fetch manager activity", err);
        res.status(500).json({ error: "Failed to fetch manager activity" });
      }
    },
  );
}
