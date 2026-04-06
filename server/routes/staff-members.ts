import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireOrganiser, requireStaff } from "../auth";
import { authLimiter, inviteTokenLimiter } from "../rateLimit";
import { insertStaffMemberSchema } from "@shared/schema";
import { z } from "zod";
import { sanitizeObject, validateParams, idParamsSchema, tokenParamsSchema } from "../validation";
import { hashToken, encryptToken, decryptToken } from "../utils/tokenHash";
import { sendStaffInviteEmail, sendTraderInviteEmail } from "../resend";
import { createAuth0User, getAuth0UserByEmail, extractAuth0ErrorMessage, deleteAuth0User, updateAuth0UserPassword } from "../auth0Management";
import { logActivity } from "./shared";

function stripSensitiveStaffFields(staff: any) {
  const { auth0UserId, inviteToken, encryptedInviteToken, inviteExpiresAt, ...safe } = staff;
  return safe;
}

const INVITE_EXPIRY_MS = 48 * 60 * 60 * 1000;

export function registerStaffMemberRoutes(app: Express): void {
  app.get("/api/staff-members", requireOrganiser, async (_req, res) => {
    try {
      const staffList = await storage.getAllStaffMembers();
      res.json(staffList.map(stripSensitiveStaffFields));
    } catch (error) {
      console.error("Error fetching staff members:", error);
      res.status(500).json({ error: "Failed to fetch staff members" });
    }
  });

  app.get("/api/staff-members/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      res.json(stripSensitiveStaffFields(staff));
    } catch (error) {
      console.error("Error fetching staff member:", error);
      res.status(500).json({ error: "Failed to fetch staff member" });
    }
  });

  app.post("/api/staff-members", requireOrganiser, async (req, res) => {
    try {
      const staffCreateSchema = z.object({
        name: z.string().min(1).max(200),
        email: z.string().email().max(254),
        role: z.string().max(50).optional(),
        canApproveDocuments: z.boolean().optional(),
        canManageWaitlist: z.boolean().optional(),
        canManageMarkets: z.boolean().optional(),
      });
      const staffInput = staffCreateSchema.parse(req.body);
      
      const emailCheck = await storage.isEmailInUse(staffInput.email);
      if (emailCheck.inUse) {
        return res.status(409).json({ error: `This email is already in use by an existing ${emailCheck.usedBy}.` });
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      const hashedInviteToken = hashToken(rawInviteToken);
      const inviteExpiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);
      const data = insertStaffMemberSchema.parse({ ...sanitizeObject(staffInput), inviteToken: hashedInviteToken, encryptedInviteToken: encryptToken(rawInviteToken), inviteExpiresAt });
      const staff = await storage.createStaffMember(data);
      io.to("staff").emit("staff-member:created", { staffId: staff.id });

      try {
        await sendStaffInviteEmail({
          to: staff.email,
          staffName: staff.name,
          role: staff.role,
          inviteToken: rawInviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send invite email (staff still created):", emailError);
      }

      res.status(201).json(stripSensitiveStaffFields(staff));
    } catch (error: any) {
      console.error("Error creating staff member:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create staff member" });
    }
  });

  app.post("/api/staff-members/:id/resend-invite", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      if (staff.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This staff member has already accepted their invite" });
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      const inviteExpiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);
      await storage.updateStaffMember(staff.id, { inviteToken: hashToken(rawInviteToken), encryptedInviteToken: encryptToken(rawInviteToken), inviteExpiresAt });

      let emailSent = true;
      try {
        await sendStaffInviteEmail({
          to: staff.email,
          staffName: staff.name,
          role: staff.role,
          inviteToken: rawInviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send staff invite email (token still updated):", emailError);
        emailSent = false;
      }

      res.json({ emailSent, message: emailSent ? "Invite regenerated successfully" : "Invite token regenerated but email could not be sent" });
    } catch (error) {
      console.error("Error resending staff invite:", error);
      res.status(500).json({ error: "Failed to resend invite" });
    }
  });

  app.post("/api/staff-members/:id/invite-link", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      if (staff.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This staff member has already accepted their invite" });
      }

      if (staff.encryptedInviteToken && staff.inviteExpiresAt && new Date() < staff.inviteExpiresAt) {
        const existingToken = decryptToken(staff.encryptedInviteToken);
        if (existingToken) {
          return res.json({ inviteToken: existingToken });
        }
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      const inviteExpiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);
      await storage.updateStaffMember(staff.id, { inviteToken: hashToken(rawInviteToken), encryptedInviteToken: encryptToken(rawInviteToken), inviteExpiresAt });

      res.json({ inviteToken: rawInviteToken });
    } catch (error) {
      console.error("Error generating invite link:", error);
      res.status(500).json({ error: "Failed to generate invite link" });
    }
  });

  app.patch("/api/staff-members/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const updateSchema = z.object({
        name: z.string().optional(),
        email: z.string().email().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        role: z.enum(["market_manager", "organiser"]).optional(),
        canApproveDocuments: z.boolean().optional(),
        canManageWaitlist: z.boolean().optional(),
        canManageMarkets: z.boolean().optional(),
      });
      const data = sanitizeObject(updateSchema.parse(req.body));
      const staff = await storage.updateStaffMember(req.params.id, data);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      io.to("staff").emit("staff-member:updated", { staffId: staff.id });
      res.json(stripSensitiveStaffFields(staff));
    } catch (error: any) {
      console.error("Error updating staff member:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update staff member" });
    }
  });

  app.delete("/api/staff-members/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }

      if (staff.auth0UserId) {
        try {
          await deleteAuth0User(staff.auth0UserId);
        } catch (auth0Error) {
          console.warn("Failed to delete Auth0 user (continuing with DB deletion):", auth0Error);
        }
      }

      const deleted = await storage.deleteStaffMember(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      io.to("staff").emit("staff-member:deleted", { staffId: req.params.id });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting staff member:", error);
      res.status(500).json({ error: "Failed to delete staff member" });
    }
  });

  app.patch("/api/staff-members/:id/profile", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const profileSchema = z.object({
        name: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        nextOfKinName: z.string().optional(),
        nextOfKinPhone: z.string().optional(),
        nextOfKinRelation: z.string().optional(),
      });
      const profileData = sanitizeObject(profileSchema.parse(req.body));
      if (req.session.user!.role === 'market_manager' && req.params.id !== req.session.user!.entityId) {
        return res.status(403).json({ error: "Access denied. You can only update your own profile." });
      }
      const staff = await storage.getStaffMemberById(req.params.id);
      if (!staff) {
        return res.status(404).json({ error: "Staff member not found" });
      }
      const updated = await storage.updateStaffMember(req.params.id, profileData);
      res.json(stripSensitiveStaffFields(updated));
    } catch (error: any) {
      console.error("Error updating staff profile:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.get("/api/staff-invite/:token", validateParams(tokenParamsSchema), inviteTokenLimiter, async (req, res) => {
    try {
      const staff = await storage.getStaffMemberByInviteToken(req.params.token);
      if (!staff) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (!staff.inviteExpiresAt || new Date() > staff.inviteExpiresAt) {
        return res.status(410).json({ error: "This invite link has expired. Please ask your organiser to resend the invitation." });
      }
      res.json({
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        inviteStatus: staff.inviteStatus,
        profileCompleted: staff.profileCompleted,
      });
    } catch (error) {
      console.error("Error fetching staff invite:", error);
      res.status(500).json({ error: "Failed to fetch staff invite" });
    }
  });

  app.patch("/api/staff-invite/:token", validateParams(tokenParamsSchema), authLimiter, async (req, res) => {
    try {
      const profileSchema = z.object({
        name: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        nextOfKinName: z.string().optional(),
        nextOfKinPhone: z.string().optional(),
        nextOfKinRelation: z.string().optional(),
        password: z.string().min(8, "Password must be at least 8 characters"),
      });
      const profileData = sanitizeObject(profileSchema.parse(req.body));
      const staff = await storage.getStaffMemberByInviteToken(req.params.token);
      if (!staff) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (!staff.inviteExpiresAt || new Date() > staff.inviteExpiresAt) {
        return res.status(410).json({ error: "This invite link has expired. Please ask your organiser to resend the invitation." });
      }
      if (staff.profileCompleted) {
        return res.status(400).json({ error: "This invite has already been accepted" });
      }

      const { password, ...profileFields } = profileData;

      let auth0UserId: string | undefined;
      try {
        const auth0Result = await createAuth0User({
          email: staff.email,
          password,
          name: profileFields.name || staff.name,
        });
        auth0UserId = auth0Result.user_id;
      } catch (auth0Error: any) {
        console.error("Failed to create Auth0 user:", auth0Error);
        const message = auth0Error?.message || "Failed to create account";
        if (message.includes("already exists")) {
          try {
            const existing = await getAuth0UserByEmail(staff.email);
            if (existing) {
              await updateAuth0UserPassword(existing.user_id, password);
              auth0UserId = existing.user_id;
            } else {
              return res.status(409).json({ error: "An account with this email already exists but could not be found. Please contact support." });
            }
          } catch (retryError: any) {
            console.error("Failed to update existing Auth0 user's password:", retryError);
            const friendlyMessage = extractAuth0ErrorMessage(retryError) || "Failed to set your password. It may not meet the required complexity rules. Please try a stronger password.";
            return res.status(400).json({ error: friendlyMessage });
          }
        } else {
          const friendlyMessage = extractAuth0ErrorMessage(auth0Error) || "Failed to create your account. Please try again.";
          return res.status(400).json({ error: friendlyMessage });
        }
      }

      const updated = await storage.updateStaffMember(staff.id, {
        ...profileFields,
        auth0UserId,
        inviteStatus: "accepted",
        profileCompleted: true,
        inviteToken: null,
        encryptedInviteToken: null,
      });
      res.json(stripSensitiveStaffFields(updated));
    } catch (error: any) {
      console.error("Error completing staff profile:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to complete profile" });
    }
  });

  app.get("/api/trader-invite/:token", validateParams(tokenParamsSchema), inviteTokenLimiter, async (req, res) => {
    try {
      const trader = await storage.getTraderByInviteToken(req.params.token);
      if (!trader) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (!trader.inviteExpiresAt || new Date() > trader.inviteExpiresAt) {
        return res.status(410).json({ error: "This invite link has expired. Please contact the organiser to resend the invitation." });
      }
      res.json({
        id: trader.id,
        businessName: trader.businessName,
        contactName: trader.contactName,
        email: trader.email,
        phone: trader.phone,
        category: trader.category,
        primaryTag: trader.primaryTag,
        inviteStatus: trader.inviteStatus,
      });
    } catch (error) {
      console.error("Error fetching trader invite:", error);
      res.status(500).json({ error: "Failed to fetch trader invite" });
    }
  });

  app.post("/api/trader-invite/:token/accept", validateParams(tokenParamsSchema), authLimiter, async (req, res) => {
    try {
      const acceptSchema = z.object({
        password: z.string().min(8, "Password must be at least 8 characters"),
      });
      const { password } = acceptSchema.parse(req.body);

      const trader = await storage.getTraderByInviteToken(req.params.token);
      if (!trader) {
        return res.status(404).json({ error: "Invalid invite link" });
      }
      if (!trader.inviteExpiresAt || new Date() > trader.inviteExpiresAt) {
        return res.status(410).json({ error: "This invite link has expired. Please contact the organiser to resend the invitation." });
      }
      if (trader.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This invite has already been accepted" });
      }

      let auth0UserId: string | undefined;
      try {
        const auth0Result = await createAuth0User({
          email: trader.email,
          password,
          name: trader.contactName,
        });
        auth0UserId = auth0Result.user_id;
      } catch (auth0Error: any) {
        console.error("Failed to create Auth0 user for trader:", auth0Error);
        const message = auth0Error?.message || "Failed to create account";
        if (message.includes("already exists")) {
          try {
            const existing = await getAuth0UserByEmail(trader.email);
            if (existing) {
              await deleteAuth0User(existing.user_id);
              const retryResult = await createAuth0User({
                email: trader.email,
                password,
                name: trader.contactName,
              });
              auth0UserId = retryResult.user_id;
            } else {
              return res.status(409).json({ error: "An account with this email already exists but could not be found. Please contact support." });
            }
          } catch (retryError: any) {
            console.error("Failed to recreate Auth0 user after deleting existing account:", retryError);
            const friendlyMessage = extractAuth0ErrorMessage(retryError) || "Failed to create your account. Please try again.";
            return res.status(400).json({ error: friendlyMessage });
          }
        } else {
          const friendlyMessage = extractAuth0ErrorMessage(auth0Error) || "Failed to create your account. Please try again.";
          return res.status(400).json({ error: friendlyMessage });
        }
      }

      const updated = await storage.updateTrader(trader.id, {
        auth0UserId,
        inviteStatus: "accepted",
        status: "active",
        inviteToken: null,
        encryptedInviteToken: null,
      });

      await logActivity({
        actionType: "trader_account_created",
        description: `Trader ${trader.contactName} (${trader.businessName}) completed account setup`,
        actorType: "trader",
        actorName: trader.contactName,
        targetType: "trader",
        targetId: trader.id,
        targetName: trader.businessName,
      });

      res.json(updated);
    } catch (error: any) {
      console.error("Error accepting trader invite:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create account" });
    }
  });
}
