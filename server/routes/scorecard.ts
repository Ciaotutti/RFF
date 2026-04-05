import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requireStaff, requireOrganiser } from "../auth";
import { expensiveOpLimiter } from "../rateLimit";
import { insertScorecardFeedbackSchema, insertScorecardNoteSchema } from "@shared/schema";
import { z } from "zod";
import {
  sanitizeObject, validateParams, validateBody, validateQuery,
  idParamsSchema, traderIdParamsSchema, marketIdParamsSchema, UUID_REGEX
} from "../validation";

const dateQuerySchema = z.object({
  date: z.string().max(20).optional(),
});

const traderIdQuerySchema = z.object({
  traderId: z.string().max(100).optional(),
});
import { isDocumentExpired } from "../services/documentParser";
import { paginationSchema } from "./shared";

const marketIdAndTraderIdParamsSchema = z.object({
  marketId: z.string().regex(new RegExp(UUID_REGEX.source)),
  traderId: z.string().regex(new RegExp(UUID_REGEX.source)),
});

const issueIdParamsSchema = z.object({
  marketId: z.string().regex(new RegExp(UUID_REGEX.source)),
  issueId: z.string().regex(new RegExp(UUID_REGEX.source)),
});

const signInIdParamsSchema = z.object({
  marketId: z.string().regex(new RegExp(UUID_REGEX.source)),
  signInId: z.string().regex(new RegExp(UUID_REGEX.source)),
});

const traderCheckBodySchema = z.object({
  checkItems: z.array(z.object({
    checkId: z.string().max(100),
    category: z.string().max(200),
    label: z.string().max(500),
    response: z.enum(["yes", "no", "na"]).nullable(),
    notes: z.string().max(5000).default(""),
  })),
  checkType: z.enum(["full", "visual"]).default("full"),
  visualCheckNotes: z.string().max(5000).optional(),
  checkDate: z.string().max(20).optional(),
  status: z.enum(["draft", "submitted"]),
  submittedBy: z.string().optional(),
});

const updateIssueBodySchema = z.object({
  status: z.enum(["resolved", "escalated", "open"]),
  resolvedBy: z.string().max(200).optional(),
  notes: z.string().max(5000).optional(),
});

const shiftSignInBodySchema = z.object({
  personName: z.string().min(1).max(200),
  role: z.string().min(1).max(100),
  signInTime: z.string().min(1).max(10),
  signedInBy: z.string().min(1).max(200),
  signInDate: z.string().max(20).optional(),
});

const shiftSignOutBodySchema = z.object({
  signOutTime: z.string().min(1).max(10),
});

const shiftUpdateNameBodySchema = z.object({
  personName: z.string().min(1).max(200),
});

export function registerScorecardRoutes(app: Express): void {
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

  app.get("/api/scorecard-feedback/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const feedback = await storage.getScorecardFeedbackByTraderId(req.params.traderId);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching trader scorecard feedback:", error);
      res.status(500).json({ error: "Failed to fetch trader scorecard feedback" });
    }
  });

  app.get("/api/scorecard-feedback/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const feedback = await storage.getScorecardFeedbackByMarketId(req.params.marketId);
      res.json(feedback);
    } catch (error) {
      console.error("Error fetching market scorecard feedback:", error);
      res.status(500).json({ error: "Failed to fetch market scorecard feedback" });
    }
  });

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

  app.get("/api/scorecard-notes/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const notes = await storage.getScorecardNotesByTraderId(req.params.traderId);
      res.json(notes);
    } catch (error) {
      console.error("Error fetching scorecard notes:", error);
      res.status(500).json({ error: "Failed to fetch scorecard notes" });
    }
  });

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

  app.get("/api/scorecard-summary/trader/:traderId", requireStaff, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const traderId = req.params.traderId;

      await storage.ensureExpectedCheckInsForTrader(traderId);
      const checkIns = await storage.getCheckInsByTraderId(traderId);
      const totalDays = checkIns.length;
      let onTime = 0;
      let late = 0;
      let noShow = 0;
      for (const c of checkIns) {
        if (c.status === "checked-in") {
          onTime++;
        } else if (c.status === "late") {
          late++;
        } else if (c.status === "no-show") {
          noShow++;
        }
      }
      const attendanceRate = totalDays > 0 ? ((onTime + late * 0.5) / totalDays) * 100 : 0;
      const punctualityRate = totalDays > 0 ? (onTime / totalDays) * 100 : 0;

      const docs = await storage.getDocumentsByTraderId(traderId);
      const totalDocs = docs.length;
      const approvedDocs = docs.filter(d => d.status === "approved").length;
      const expiredDocs = docs.filter(d => d.expiryDate && isDocumentExpired(d.expiryDate)).length;
      const complianceRate = totalDocs > 0 ? (approvedDocs / totalDocs) * 100 : 0;

      const feedback = await storage.getScorecardFeedbackByTraderId(traderId);
      const feedbackCount = feedback.length;
      const avgAttitude = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.attitudeRating || 0), 0) / feedback.filter(f => f.attitudeRating).length || 0 : 0;
      const avgPresentation = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.presentationRating || 0), 0) / feedback.filter(f => f.presentationRating).length || 0 : 0;
      const avgRules = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.rulesRating || 0), 0) / feedback.filter(f => f.rulesRating).length || 0 : 0;
      const avgOverallQuality = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.overallQualityRating || 0), 0) / feedback.filter(f => f.overallQualityRating).length || 0 : 0;
      const avgProduce = feedbackCount > 0 ? feedback.reduce((sum, f) => sum + (f.produceRating || 0), 0) / feedback.filter(f => f.produceRating).length || 0 : 0;

      const scores: number[] = [];
      if (totalDays > 0) scores.push(attendanceRate / 20);
      if (totalDocs > 0) scores.push(complianceRate / 20);
      if (feedback.filter(f => f.attitudeRating).length > 0) scores.push(avgAttitude);
      if (feedback.filter(f => f.presentationRating).length > 0) scores.push(avgPresentation);
      if (feedback.filter(f => f.rulesRating).length > 0) scores.push(avgRules);
      if (feedback.filter(f => f.overallQualityRating).length > 0) scores.push(avgOverallQuality);
      if (feedback.filter(f => f.produceRating).length > 0) scores.push(avgProduce);
      const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

      res.json({
        attendance: {
          total: totalDays,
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
          avgOverallQuality: Math.round(avgOverallQuality * 10) / 10,
          avgProduce: Math.round(avgProduce * 10) / 10,
        },
        overallScore: Math.round(overallScore * 10) / 10,
      });
    } catch (error) {
      console.error("Error computing scorecard summary:", error);
      res.status(500).json({ error: "Failed to compute scorecard summary" });
    }
  });

  app.get("/api/scorecard-summaries", requireStaff, expensiveOpLimiter, async (req, res) => {
    try {
      const traders = await storage.getAllTraders();
      const activeTraders = traders.filter(t => t.status === "active");
      await Promise.all(activeTraders.map(t => storage.ensureExpectedCheckInsForTrader(t.id)));
      const allCheckIns = await storage.getAllCheckIns();
      const allDocs = await storage.getAllComplianceDocuments();
      const allFeedback = await storage.getAllScorecardFeedback();

      const summaries = activeTraders.map(trader => {
        const traderCheckIns = allCheckIns.filter(c => c.traderId === trader.id);
        const totalDays = traderCheckIns.length;
        const onTime = traderCheckIns.filter(c => c.status === "checked-in").length;
        const late = traderCheckIns.filter(c => c.status === "late").length;
        const noShow = traderCheckIns.filter(c => c.status === "no-show").length;
        const attendanceRate = totalDays > 0 ? ((onTime + late * 0.5) / totalDays) * 100 : 0;

        const traderDocs = allDocs.filter(d => d.traderId === trader.id);
        const totalDocsCount = traderDocs.length;
        const approvedDocs = traderDocs.filter(d => d.status === "approved").length;
        const expiredDocs = traderDocs.filter(d => d.expiryDate && isDocumentExpired(d.expiryDate)).length;
        const complianceRate = totalDocsCount > 0 ? (approvedDocs / totalDocsCount) * 100 : 0;

        const traderFeedback = allFeedback.filter(f => f.traderId === trader.id);
        const feedbackWithAttitude = traderFeedback.filter(f => f.attitudeRating);
        const feedbackWithPresentation = traderFeedback.filter(f => f.presentationRating);
        const feedbackWithRules = traderFeedback.filter(f => f.rulesRating);
        const feedbackWithOverallQuality = traderFeedback.filter(f => f.overallQualityRating);
        const feedbackWithProduce = traderFeedback.filter(f => f.produceRating);
        const avgAttitude = feedbackWithAttitude.length > 0 ? feedbackWithAttitude.reduce((s, f) => s + (f.attitudeRating || 0), 0) / feedbackWithAttitude.length : 0;
        const avgPresentation = feedbackWithPresentation.length > 0 ? feedbackWithPresentation.reduce((s, f) => s + (f.presentationRating || 0), 0) / feedbackWithPresentation.length : 0;
        const avgRules = feedbackWithRules.length > 0 ? feedbackWithRules.reduce((s, f) => s + (f.rulesRating || 0), 0) / feedbackWithRules.length : 0;
        const avgOverallQuality = feedbackWithOverallQuality.length > 0 ? feedbackWithOverallQuality.reduce((s, f) => s + (f.overallQualityRating || 0), 0) / feedbackWithOverallQuality.length : 0;
        const avgProduce = feedbackWithProduce.length > 0 ? feedbackWithProduce.reduce((s, f) => s + (f.produceRating || 0), 0) / feedbackWithProduce.length : 0;

        const scores: number[] = [];
        if (totalDays > 0) scores.push(attendanceRate / 20);
        if (totalDocsCount > 0) scores.push(complianceRate / 20);
        if (feedbackWithAttitude.length > 0) scores.push(avgAttitude);
        if (feedbackWithPresentation.length > 0) scores.push(avgPresentation);
        if (feedbackWithRules.length > 0) scores.push(avgRules);
        if (feedbackWithOverallQuality.length > 0) scores.push(avgOverallQuality);
        if (feedbackWithProduce.length > 0) scores.push(avgProduce);
        const overallScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

        return {
          traderId: trader.id,
          trader,
          attendance: { total: totalDays, onTime, late, noShow, rate: Math.round(attendanceRate) },
          compliance: { total: totalDocsCount, approved: approvedDocs, expired: expiredDocs, rate: Math.round(complianceRate) },
          feedback: {
            count: traderFeedback.length,
            avgAttitude: Math.round(avgAttitude * 10) / 10,
            avgPresentation: Math.round(avgPresentation * 10) / 10,
            avgRules: Math.round(avgRules * 10) / 10,
            avgOverallQuality: Math.round(avgOverallQuality * 10) / 10,
            avgProduce: Math.round(avgProduce * 10) / 10,
          },
          overallScore: Math.round(overallScore * 10) / 10,
        };
      });

      res.json(summaries);
    } catch (error) {
      console.error("Error computing scorecard summaries:", error);
      res.status(500).json({ error: "Failed to compute scorecard summaries" });
    }
  });

  app.get("/api/markets/:marketId/trader-checks", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const checks = await storage.getTraderChecksByMarketId(req.params.marketId);
      const dateFilter = typeof req.query.date === "string" ? req.query.date : undefined;
      const filtered = dateFilter ? checks.filter(c => c.checkDate === dateFilter) : checks;
      res.json(filtered);
    } catch (error) {
      console.error("Error fetching trader checks:", error);
      res.status(500).json({ error: "Failed to fetch trader checks" });
    }
  });

  app.get("/api/markets/:marketId/trader-checks/:traderId", requireStaff, validateParams(marketIdAndTraderIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const dateParam = typeof req.query.date === "string" ? req.query.date : today;
      const check = await storage.getTraderCheck(req.params.marketId, req.params.traderId, dateParam);
      res.json(check || null);
    } catch (error) {
      console.error("Error fetching trader check:", error);
      res.status(500).json({ error: "Failed to fetch trader check" });
    }
  });

  app.get("/api/markets/:marketId/trader-checks/:traderId/has-full-check", requireStaff, validateParams(marketIdAndTraderIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const dateParam = typeof req.query.date === "string" ? req.query.date : new Date().toISOString().split("T")[0];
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
      const today = new Date().toISOString().split("T")[0];
      if (checkDate !== today) {
        return res.status(403).json({ error: "Trader checks can only be created or updated for today's date" });
      }
      const data = {
        marketId: req.params.marketId,
        traderId: req.params.traderId,
        checkDate,
        checkType,
        checkItems,
        visualCheckNotes: visualCheckNotes || undefined,
        status,
        submittedAt: status === "submitted" ? new Date() : null,
        submittedBy: submittedBy || undefined,
      };
      const result = await storage.upsertTraderCheck(data);
      io.to("staff").emit("trader-check:updated", { marketId: req.params.marketId, traderId: req.params.traderId });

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

  app.get("/api/markets/:marketId/issues", requireStaff, validateParams(marketIdParamsSchema), validateQuery(traderIdQuerySchema), async (req, res) => {
    try {
      const traderId = typeof req.query.traderId === "string" ? req.query.traderId : undefined;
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

  app.patch("/api/markets/:marketId/issues/:issueId", requireStaff, validateParams(issueIdParamsSchema), async (req, res) => {
    try {
      const parsed = updateIssueBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }
      const { status, resolvedBy, notes } = parsed.data;
      const existingIssue = await storage.getTraderCheckIssueById(req.params.issueId);
      if (!existingIssue) {
        return res.status(404).json({ error: "Issue not found" });
      }
      const result = await storage.updateIssueStatus(req.params.issueId, status, resolvedBy, notes);
      if (!result) {
        return res.status(404).json({ error: "Issue not found" });
      }
      io.to("staff").emit("issue:updated", { marketId: req.params.marketId, issueId: req.params.issueId });

      if (status === "escalated" && existingIssue.status !== "escalated") {
        try {
          const trader = await storage.getTraderById(result.traderId);
          const traderName = trader?.businessName || "Unknown trader";
          const escalationDetail = notes ? `: ${notes}` : "";

          await storage.createOrganiserNotification({
            type: "system",
            title: "Issue Escalated",
            content: `An issue for ${traderName} has been escalated${escalationDetail}`,
            traderId: result.traderId,
            traderName,
            relatedId: result.marketId,
          });

          io.to("staff").emit("notifications:updated", { type: "organiser" });
        } catch (notifError) {
          console.error("Error creating escalation notification:", notifError);
        }
      }

      res.json(result);
    } catch (error) {
      console.error("Error updating issue:", error);
      res.status(500).json({ error: "Failed to update issue" });
    }
  });

  app.get("/api/markets/:marketId/shift-sign-ins", requireStaff, validateParams(marketIdParamsSchema), validateQuery(dateQuerySchema), async (req, res) => {
    try {
      const date = typeof req.query.date === "string" ? req.query.date : undefined;
      const signIns = await storage.getShiftSignInsByMarketId(req.params.marketId, date);
      res.json(signIns);
    } catch (error) {
      console.error("Error fetching shift sign-ins:", error);
      res.status(500).json({ error: "Failed to fetch shift sign-ins" });
    }
  });

  app.post("/api/markets/:marketId/shift-sign-ins", requireStaff, validateParams(marketIdParamsSchema), validateBody(shiftSignInBodySchema), async (req, res) => {
    try {
      const signIn = await storage.createShiftSignIn({
        marketId: req.params.marketId,
        personName: req.body.personName,
        role: req.body.role,
        signInTime: req.body.signInTime,
        signedInBy: req.body.signedInBy,
        ...(req.body.signInDate ? { signInDate: req.body.signInDate } : {}),
      });
      io.to("staff").emit("shift:created", { marketId: req.params.marketId });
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
      io.to("staff").emit("shift:updated", { marketId: req.params.marketId });
      res.json(result);
    } catch (error) {
      console.error("Error signing out:", error);
      res.status(500).json({ error: "Failed to sign out" });
    }
  });

  app.patch("/api/markets/:marketId/shift-sign-ins/:signInId/name", requireStaff, validateParams(signInIdParamsSchema), validateBody(shiftUpdateNameBodySchema), async (req, res) => {
    try {
      const result = await storage.updateShiftSignInName(req.params.signInId, req.params.marketId, req.body.personName);
      if (!result) {
        return res.status(404).json({ error: "Shift sign-in not found" });
      }
      io.to("staff").emit("shift:updated", { marketId: req.params.marketId });
      res.json(result);
    } catch (error) {
      console.error("Error updating shift sign-in name:", error);
      res.status(500).json({ error: "Failed to update name" });
    }
  });
}
