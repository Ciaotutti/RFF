import type { Express } from "express";
import { storage } from "../storage";
import { requiresAuth, requireOrganiser, requireStaff, verifyAuth0Credentials } from "../auth";
import { authLimiter, reauthLimiter } from "../rateLimit";
import { insertStaffMemberSchema } from "@shared/schema";
import { createAuth0User, getAuth0UserByEmail, extractAuth0ErrorMessage } from "../auth0Management";
import { z } from "zod";
import { sanitizeString, sanitizeObject } from "../validation";
import { hashToken } from "../utils/tokenHash";

export function registerAuthRoutes(app: Express): void {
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
        return res.status(400).json({ error: "Setup could not be completed. Please try again or contact support." });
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
            return res.status(400).json({ error: "Setup could not be completed. Please try again or contact support." });
          }
        } else {
          const friendlyMessage = extractAuth0ErrorMessage(auth0Error) || "Setup could not be completed. Please try again or contact support.";
          return res.status(400).json({ error: friendlyMessage });
        }
      }

      const crypto = await import("crypto");
      const { promisify } = await import("util");
      const randomBytesAsync = promisify(crypto.randomBytes);
      const rawInviteToken = (await randomBytesAsync(32)).toString("hex");
      const inviteToken = hashToken(rawInviteToken);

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

  app.get("/api/activity-logs", requireOrganiser, async (req, res) => {
    try {
      const paginationSchema = z.object({
        limit: z.coerce.number().int().min(1).max(200).default(50),
        offset: z.coerce.number().int().min(0).default(0),
        traderId: z.string().uuid().optional(),
      });
      const { limit, offset, traderId } = paginationSchema.parse(req.query);
      if (traderId) {
        const [logs, total] = await Promise.all([
          storage.getActivityLogsByTraderId(traderId, limit, offset),
          storage.getActivityLogCountByTraderId(traderId)
        ]);
        return res.json({ logs, total });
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
}
