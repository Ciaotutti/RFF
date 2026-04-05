import type { Express } from "express";
import { storage } from "../storage";
import { requiresAuth, enforceTraderScope } from "../auth";
import { insertTraderStaffSchema, insertStaffInductionSchema } from "@shared/schema";
import { sanitizeObject, validateParams, validateBody, idParamsSchema, traderIdParamsSchema, staffIdParamsSchema, traderIdAndCategoryIdParamsSchema } from "../validation";
import { isTraderRole, denyAccess } from "./shared";

export function registerTraderStaffRoutes(app: Express): void {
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

  const traderStaffBodySchema = insertTraderStaffSchema.omit({ traderId: true });

  app.post("/api/traders/:traderId/staff", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), validateBody(traderStaffBodySchema), async (req, res) => {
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
      if (staffMembers.length === 0) {
        return res.json([]);
      }
      const staffIds = staffMembers.map(m => m.id);
      const allInductions = await storage.getInductionsByStaffIds(staffIds);
      const inductionMap = new Map<string, typeof allInductions>();
      for (const ind of allInductions) {
        const existing = inductionMap.get(ind.staffId) || [];
        existing.push(ind);
        inductionMap.set(ind.staffId, existing);
      }
      const results = staffMembers.map((member) => {
        const inductions = inductionMap.get(member.id) || [];
        const categoryInduction = inductions.find(ind => ind.categoryId === categoryId);
        return {
          ...member,
          inductionStatus: categoryInduction?.status || 'not_started',
        };
      });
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
}
