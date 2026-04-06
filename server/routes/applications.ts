import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireOrganiser, requireStaff } from "../auth";
import { expensiveOpLimiter, applicationLimiter } from "../rateLimit";
import { insertTraderApplicationSchema } from "@shared/schema";
import { z } from "zod";
import { sanitizeString, sanitizeObject, validateParams, idParamsSchema, traderIdParamsSchema } from "../validation";
import { hashToken, encryptToken, decryptToken } from "../utils/tokenHash";
import { sendTraderInviteEmail, sendApplicationReceivedEmail } from "../resend";
import { logActivity } from "./shared";
import { logSecurityEventFromRequest } from "../security-audit";

export function registerApplicationRoutes(app: Express): void {
  app.get("/api/trader-applications", requireOrganiser, async (req, res) => {
    try {
      const querySchema = z.object({
        status: z.string().max(50).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(100),
        offset: z.coerce.number().int().min(0).default(0),
      });
      const { status, limit, offset } = querySchema.parse(req.query);
      let applications;
      if (status) {
        applications = await storage.getTraderApplicationsByStatus(status);
      } else {
        applications = await storage.getAllTraderApplicationsForList(limit, offset);
      }
      res.json(applications);
    } catch (error) {
      console.error("Error fetching trader applications:", error);
      res.status(500).json({ error: "Failed to fetch trader applications" });
    }
  });

  app.get("/api/trader-applications/duplicates", requireOrganiser, expensiveOpLimiter, async (_req, res) => {
    try {
      const allApplications = await storage.getAllTraderApplications();
      const allTraders = await storage.getAllTraders();

      const normalize = (val: string | null | undefined) => (val || '').trim().toLowerCase();

      const duplicateMap: Record<string, { 
        matchedFields: string[]; 
        matchedApplications: { id: string; companyName: string; fields: string[] }[];
        matchedTraders: { id: string; businessName: string; fields: string[] }[];
      }> = {};

      for (const app of allApplications) {
        const appName = normalize(app.contactName);
        const appEmail = normalize(app.email);
        const appPhone = normalize(app.phone);
        if (!appName && !appEmail && !appPhone) continue;

        const matchedFields: string[] = [];
        const matchedApplications: { id: string; companyName: string; fields: string[] }[] = [];
        const matchedTraders: { id: string; businessName: string; fields: string[] }[] = [];

        for (const other of allApplications) {
          if (other.id === app.id) continue;
          const fields: string[] = [];
          if (appName && normalize(other.contactName) === appName) fields.push('name');
          if (appEmail && normalize(other.email) === appEmail) fields.push('email');
          if (appPhone && normalize(other.phone) === appPhone) fields.push('phone');
          if (fields.length > 0) {
            matchedApplications.push({ id: other.id, companyName: other.companyName, fields });
            for (const f of fields) {
              if (!matchedFields.includes(f)) matchedFields.push(f);
            }
          }
        }

        for (const trader of allTraders) {
          const fields: string[] = [];
          if (appName && normalize(trader.contactName) === appName) fields.push('name');
          if (appEmail && normalize(trader.email) === appEmail) fields.push('email');
          if (appPhone && normalize(trader.phone) === appPhone) fields.push('phone');
          const traderEmails = (trader.emails || []).map(e => normalize(e));
          const traderPhones = (trader.phones || []).map(p => normalize(p));
          const traderNames = (trader.contactNames || []).map(n => normalize(n));
          if (appEmail && !fields.includes('email') && traderEmails.includes(appEmail)) fields.push('email');
          if (appPhone && !fields.includes('phone') && traderPhones.includes(appPhone)) fields.push('phone');
          if (appName && !fields.includes('name') && traderNames.includes(appName)) fields.push('name');
          if (fields.length > 0) {
            matchedTraders.push({ id: trader.id, businessName: trader.businessName, fields });
            for (const f of fields) {
              if (!matchedFields.includes(f)) matchedFields.push(f);
            }
          }
        }

        if (matchedFields.length > 0) {
          duplicateMap[app.id] = { matchedFields, matchedApplications, matchedTraders };
        }
      }

      res.json(duplicateMap);
    } catch (error) {
      console.error("Error checking duplicate applications:", error);
      res.status(500).json({ error: "Failed to check duplicates" });
    }
  });

  app.get("/api/trader-applications/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.json(application);
    } catch (error) {
      console.error("Error fetching trader application:", error);
      res.status(500).json({ error: "Failed to fetch trader application" });
    }
  });

  app.post("/api/trader-applications", applicationLimiter, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderApplicationSchema.parse(req.body));

      const emailCheck = await storage.isEmailInUse(validatedData.email);
      if (emailCheck.inUse) {
        return res.status(201).json({ message: "Application received successfully" });
      }

      const application = await storage.createTraderApplication(validatedData);

      try {
        await storage.createOrganiserNotification({
          type: 'application',
          title: 'New Trader Registration',
          content: `${validatedData.companyName || validatedData.contactName} has submitted a new trader application`,
          traderName: validatedData.companyName || validatedData.contactName,
          relatedId: application.id
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
      } catch (notifError) {
        console.error("Failed to create registration notification:", notifError);
      }

      try {
        await sendApplicationReceivedEmail({
          to: validatedData.email,
          businessName: validatedData.companyName || validatedData.contactName || 'your business',
        });
      } catch (emailError) {
        console.error("Failed to send application confirmation email:", emailError);
      }

      res.status(201).json({ message: "Application received successfully" });
    } catch (error) {
      console.error("Error creating trader application:", error);
      res.status(400).json({ error: "Invalid application data" });
    }
  });

  app.patch("/api/trader-applications/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const existingApplication = await storage.getTraderApplicationById(req.params.id);
      if (!existingApplication) {
        return res.status(404).json({ error: "Application not found" });
      }

      const editableFieldsSchema = z.object({
        companyName: z.string().min(1).max(200).optional(),
        contactName: z.string().min(1).max(200).optional(),
        email: z.string().email().max(254).optional(),
        phone: z.string().max(30).optional(),
        website: z.string().max(2048).optional(),
        socialMedia: z.string().max(500).optional(),
        proposedOffer: z.string().min(1).max(5000).optional(),
        uniqueDescription: z.string().min(1).max(5000).optional(),
        experience: z.string().max(5000).optional().nullable(),
        powerRequirements: z.string().max(50).optional(),
        gasUsage: z.string().max(10).optional(),
        stallPreference: z.string().max(50).optional(),
        vehicleDimensions: z.string().max(200).optional().nullable(),
        invoiceName: z.string().max(200).optional().nullable(),
        invoiceAddress: z.string().max(500).optional().nullable(),
        invoiceCity: z.string().max(200).optional().nullable(),
        invoiceCounty: z.string().max(200).optional().nullable(),
        invoicePostcode: z.string().max(20).optional().nullable(),
        selectedMarkets: z.array(z.string()).optional(),
        tradingDates: z.string().max(200).optional(),
        qualityStandards: z.array(z.string()).optional(),
        instagram: z.string().max(500).optional().nullable(),
        twitter: z.string().max(500).optional().nullable(),
        facebook: z.string().max(500).optional().nullable(),
        marketingDescription: z.string().max(5000).optional().nullable(),
        handmadeStatus: z.string().max(10).optional().nullable(),
        handmadeByYou: z.string().max(10).optional().nullable(),
        designedByYou: z.string().max(10).optional().nullable(),
        manufacturedParts: z.string().max(5000).optional().nullable(),
        manufacturerDetails: z.string().max(5000).optional().nullable(),
        ethicalSourcing: z.string().max(10).optional().nullable(),
        ethicalSourcingDetails: z.string().max(5000).optional().nullable(),
        craftCategories: z.array(z.string()).optional(),
        craftCategoryOther: z.string().max(500).optional().nullable(),
        boothPhotoUrl: z.string().max(2048).optional().nullable(),
        workImageUrl: z.string().max(2048).optional().nullable(),
        regulatoryCompliance: z.string().max(10).optional().nullable(),
        insuranceUploadUrl: z.string().max(2048).optional().nullable(),
        insuranceCommitment: z.boolean().optional(),
        otherQuestions: z.string().max(5000).optional().nullable(),
      });

      const validatedData = sanitizeObject(editableFieldsSchema.parse(req.body));
      const application = await storage.updateTraderApplication(req.params.id, validatedData);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      io.to("staff").emit("application:updated", { applicationId: req.params.id });
      res.json(application);
    } catch (error: any) {
      console.error("Error updating trader application:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update trader application" });
    }
  });

  app.patch("/api/trader-applications/:id/status", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const statusUpdateSchema = z.object({
        status: z.enum(['pending', 'saved', 'approved', 'rejected']),
        automatedMessage: z.object({
          subject: z.string().min(1).max(500),
          content: z.string().min(1).max(10000),
        }).optional(),
        primaryTag: z.string().max(100).optional(),
        subTags: z.union([z.string().max(2000), z.array(z.string().max(100))]).optional(),
        marketCategoryIds: z.array(z.string().max(100)).optional(),
      });
      const { status, automatedMessage, primaryTag, subTags, marketCategoryIds } = statusUpdateSchema.parse(req.body);
      
      const existingApplication = await storage.getTraderApplicationById(req.params.id);
      if (!existingApplication) {
        return res.status(404).json({ error: "Application not found" });
      }

      const tagData = primaryTag ? { primaryTag: sanitizeString(primaryTag), subTags: typeof subTags === 'string' ? sanitizeString(subTags) : JSON.stringify(subTags?.map(t => sanitizeString(t))) } : undefined;
      const application = await storage.updateTraderApplicationStatus(req.params.id, status, tagData, marketCategoryIds);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }
      logSecurityEventFromRequest(req, "role_status_change", `Application ${req.params.id} status changed to ${status}`, "trader_application", req.params.id);
      io.to("staff").emit("application:updated", { applicationId: req.params.id });

      if (automatedMessage && (status === 'rejected' || status === 'saved')) {
        await storage.createApplicationMessage({
          applicationId: req.params.id,
          contactName: existingApplication.contactName,
          email: existingApplication.email,
          subject: sanitizeString(automatedMessage.subject),
          content: sanitizeString(automatedMessage.content),
          messageType: status === 'rejected' ? 'rejection' : 'repository',
          sentAt: new Date(),
        });
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating application status:", error);
      res.status(500).json({ error: "Failed to update application status" });
    }
  });

  app.post("/api/trader-applications/:id/approve", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const application = await storage.getTraderApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ error: "Application not found" });
      }

      const perMarketTagSchema = z.object({
        categoryId: z.string().max(100),
        primaryTag: z.string().max(100).optional(),
        subTags: z.string().max(5000).optional(),
      });
      const approveSchema = z.object({
        primaryTag: z.string().max(100).optional(),
        subTags: z.union([z.string().max(2000), z.array(z.string().max(100))]).optional(),
        marketCategoryIds: z.array(z.string().max(100)).optional(),
        perMarketTags: z.array(perMarketTagSchema).optional(),
      });
      const { primaryTag, subTags, marketCategoryIds, perMarketTags } = approveSchema.parse(req.body || {});

      const stallSizeMap: Record<string, string> = {
        'stall': 'medium',
        'small': 'small',
        'medium': 'medium',
        'large': 'large',
        'extra-large': 'extra-large',
        'truck': 'large',
        'trailer': 'large',
      };
      
      const isCraft = application.applicationType === 'craft';
      
      const traderData: any = {
        businessName: application.companyName,
        contactName: application.contactName,
        email: application.email,
        phone: application.phone,
        contactNames: [application.contactName],
        emails: [application.email],
        phones: [application.phone],
        category: isCraft ? (application.craftCategories?.[0] || 'Crafts') : application.proposedOffer.substring(0, 50),
        status: "active" as const,
        markets: application.selectedMarkets,
        
        description: application.uniqueDescription || application.proposedOffer,
        websiteUrl: application.website || undefined,
        instagram: application.instagram || application.socialMedia || undefined,
        foodSpecialization: application.proposedOffer,
        
        stallSize: stallSizeMap[application.stallPreference] || 'medium',
        powerRequirements: application.powerRequirements,
        gasUsage: application.gasUsage === 'yes',
        vehicleDimensions: application.vehicleDimensions || undefined,
        
        experience: application.experience || undefined,
        tradingDates: application.tradingDates || undefined,
        qualityStandards: application.qualityStandards || [],
      };

      if (isCraft) {
        traderData.primaryTag = 'crafts';
        const craftSubTags = application.craftCategories && application.craftCategories.length > 0
          ? { craftCategories: application.craftCategories }
          : {};
        traderData.subTags = subTags
          ? (typeof subTags === 'string' ? subTags : JSON.stringify(subTags))
          : JSON.stringify(craftSubTags);
      } else {
        if (primaryTag) traderData.primaryTag = primaryTag;
        if (subTags) traderData.subTags = typeof subTags === 'string' ? subTags : JSON.stringify(subTags);
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      traderData.inviteToken = hashToken(rawInviteToken);
      traderData.inviteExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      traderData.inviteStatus = "pending";

      const existingTrader = await storage.getTraderByEmail(application.email);
      if (existingTrader) {
        return res.status(409).json({ error: "A trader with this email already exists." });
      }

      const trader = await storage.createTrader(traderData);

      if (marketCategoryIds && marketCategoryIds.length > 0) {
        const perMarketTagMap = new Map<string, { primaryTag?: string; subTags?: string }>();
        if (perMarketTags) {
          for (const pmt of perMarketTags) {
            perMarketTagMap.set(pmt.categoryId, { primaryTag: pmt.primaryTag, subTags: pmt.subTags });
          }
        }
        for (const categoryId of marketCategoryIds) {
          const marketTags = perMarketTagMap.get(categoryId);
          await storage.createCategoryAccess({
            traderId: trader.id,
            categoryId,
            primaryTag: marketTags?.primaryTag || primaryTag || null,
            subTags: marketTags?.subTags || (typeof subTags === 'string' ? subTags : subTags ? JSON.stringify(subTags) : null),
          });
        }
      }
      
      const tagData = primaryTag ? { primaryTag, subTags: typeof subTags === 'string' ? subTags : JSON.stringify(subTags) } : undefined;
      await storage.updateTraderApplicationStatus(req.params.id, 'approved', tagData, marketCategoryIds);

      try {
        await sendTraderInviteEmail({
          to: application.email,
          traderName: application.contactName,
          businessName: application.companyName,
          inviteToken: rawInviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send trader invite email:", emailError);
      }

      await logActivity({
        actionType: 'application_approved',
        description: `Application from "${application.companyName}" approved and trader profile created`,
        targetType: 'trader',
        targetId: trader.id,
        targetName: application.companyName,
      });

      res.status(201).json({ trader, message: "Trader profile created and invite email sent" });
    } catch (error) {
      console.error("Error approving application:", error);
      res.status(500).json({ error: "Failed to approve application" });
    }
  });

  app.post("/api/traders/:traderId/resend-invite", requireOrganiser, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const trader = await storage.getTraderById(req.params.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      if (trader.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This trader has already accepted their invite" });
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      const inviteExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      await storage.updateTrader(trader.id, { inviteToken: hashToken(rawInviteToken), encryptedInviteToken: encryptToken(rawInviteToken), inviteExpiresAt });

      let emailSent = true;
      try {
        await sendTraderInviteEmail({
          to: trader.email,
          traderName: trader.contactName,
          businessName: trader.businessName,
          inviteToken: rawInviteToken,
        });
      } catch (emailError) {
        console.error("Failed to send trader invite email (token still updated):", emailError);
        emailSent = false;
      }

      res.json({ emailSent, message: emailSent ? "Invite email resent successfully" : "Invite token regenerated but email could not be sent" });
    } catch (error) {
      console.error("Error resending trader invite:", error);
      res.status(500).json({ error: "Failed to resend invite email" });
    }
  });

  app.post("/api/traders/:traderId/invite-link", requireOrganiser, validateParams(traderIdParamsSchema), async (req, res) => {
    try {
      const trader = await storage.getTraderById(req.params.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      if (trader.inviteStatus === "accepted") {
        return res.status(400).json({ error: "This trader has already accepted their invite" });
      }

      if (trader.encryptedInviteToken && trader.inviteExpiresAt && new Date() < trader.inviteExpiresAt) {
        const existingToken = decryptToken(trader.encryptedInviteToken);
        if (existingToken) {
          return res.json({ inviteToken: existingToken });
        }
      }

      const crypto = await import("crypto");
      const rawInviteToken = crypto.randomBytes(32).toString("hex");
      const inviteExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      await storage.updateTrader(trader.id, { inviteToken: hashToken(rawInviteToken), encryptedInviteToken: encryptToken(rawInviteToken), inviteExpiresAt });

      res.json({ inviteToken: rawInviteToken });
    } catch (error) {
      console.error("Error generating trader invite link:", error);
      res.status(500).json({ error: "Failed to generate invite link" });
    }
  });

  app.delete("/api/trader-applications/:id", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteTraderApplication(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Application not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting trader application:", error);
      res.status(500).json({ error: "Failed to delete trader application" });
    }
  });
}
