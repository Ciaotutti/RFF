import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireOrganiser, requireStaff, enforceTraderScope } from "../auth";
import { insertTraderMarketInvitationSchema, insertTraderInterestRequestSchema, updateInvitationDetailsSchema } from "@shared/schema";
import { z } from "zod";
import {
  sanitizeString, sanitizeObject, validateParams,
  idParamsSchema, traderIdParamsSchema, marketIdParamsSchema,
  traderIdAndMarketIdParamsSchema
} from "../validation";
import { isTraderRole, denyAccess, hasExpiredDocuments, logActivity, paginationSchema } from "./shared";

export function registerInvitationRoutes(app: Express): void {
  app.get("/api/invitations/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByMarketId(req.params.marketId);
      const enriched = await Promise.all(
        invitations.map(async (inv) => {
          const trader = await storage.getTraderById(inv.traderId);
          return {
            ...inv,
            traderBusinessName: trader?.businessName ?? null,
            traderContactName: trader?.contactName ?? null,
          };
        })
      );
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching market invitations:", error);
      res.status(500).json({ error: "Failed to fetch market invitations" });
    }
  });

  app.get("/api/invitations/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const invitations = await storage.getInvitationsByTraderId(req.params.traderId);
      res.json(invitations);
    } catch (error) {
      console.error("Error fetching trader invitations:", error);
      res.status(500).json({ error: "Failed to fetch trader invitations" });
    }
  });

  app.post("/api/invitations", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderMarketInvitationSchema.parse(req.body));
      const skipNotifications = req.query.skipNotifications === 'true';
      
      if (validatedData.stallNumber !== undefined) {
        validatedData.stallNumber = validatedData.stallNumber.trim() || undefined;
      }
      
      const { hasExpired, expiredDocs } = await hasExpiredDocuments(validatedData.traderId);
      if (hasExpired) {
        return res.status(400).json({ 
          error: `Cannot book trader - expired documents: ${expiredDocs.join(', ')}. The trader must upload renewed documents before they can be booked.`
        });
      }
      
      const invitationStatus = skipNotifications ? (validatedData.status || 'pending') : 'accepted';
      const invitation = await storage.createInvitation({
        ...validatedData,
        status: invitationStatus,
        respondedAt: invitationStatus === 'accepted' ? new Date() : undefined,
      });
      
      if (!skipNotifications) {
        const market = await storage.getMarketById(invitation.marketId);
        if (market) {
          const stallInfo = invitation.stallNumber ? ` You have been assigned stall ${invitation.stallNumber}.` : '';
          const msgContent = `You have been booked to trade at ${market.name} on ${market.date}.${stallInfo} You can log in to your trader portal to view and manage your booking.`;
          const subject = `Market Booking Confirmed - ${market.name}`;
          
          const thread = await storage.createConversationThread({ traderId: invitation.traderId, subject });
          await storage.createConversationMessage({
            threadId: thread.id,
            senderType: 'organiser',
            senderName: null,
            content: msgContent,
          });
          await storage.updateThreadLastMessage(thread.id);
          await storage.incrementThreadUnread(thread.id, 'trader');
          
          await storage.createTraderNotification({
            traderId: invitation.traderId,
            type: 'market_invitation',
            title: 'Market Booking Confirmed',
            content: `You've been booked to trade at ${market.name} on ${market.date}.${stallInfo}`,
            relatedId: invitation.marketId,
            isRead: false
          });
          
          io.to(`trader_${invitation.traderId}`).emit('conversation:updated', { threadId: thread.id, traderId: invitation.traderId });
        }
      }
      
      const trader = await storage.getTraderById(invitation.traderId);
      const marketForLog = await storage.getMarketById(invitation.marketId);
      await logActivity({
        actionType: 'invitation_sent',
        description: `Invitation sent to "${trader?.businessName || 'Unknown'}" for "${marketForLog?.name || 'Unknown market'}"`,
        targetType: 'invitation',
        targetId: invitation.id,
        targetName: trader?.businessName || undefined,
      });
      
      io.to("staff").emit("invitation:created", { marketId: invitation.marketId, traderId: invitation.traderId });
      if (!skipNotifications) {
        io.to(`trader_${invitation.traderId}`).emit("invitation:created", { marketId: invitation.marketId, traderId: invitation.traderId, alsoInvalidate: ['notifications:trader'] });
      }
      res.status(201).json(invitation);
    } catch (error) {
      console.error("Error creating invitation:", error);
      res.status(400).json({ error: "Invalid invitation data" });
    }
  });

  app.patch("/api/invitations/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInvitationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertTraderMarketInvitationSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
        delete (validatedData as any).marketId;
      }
      const invitation = await storage.updateInvitation(req.params.id, validatedData);
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      io.to("staff").emit("invitation:updated", { marketId: invitation.marketId, traderId: invitation.traderId });
      io.to(`trader_${invitation.traderId}`).emit("invitation:updated", { marketId: invitation.marketId, traderId: invitation.traderId });
      res.json(invitation);
    } catch (error: any) {
      console.error("Error updating invitation:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update invitation" });
    }
  });

  app.delete("/api/invitations/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const existing = await storage.getInvitationById(req.params.id);
      const success = await storage.deleteInvitation(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      if (existing) {
        io.to("staff").emit("invitation:deleted", { marketId: existing.marketId, traderId: existing.traderId });
        io.to(`trader_${existing.traderId}`).emit("invitation:deleted", { marketId: existing.marketId, traderId: existing.traderId });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  app.delete("/api/invitations/trader/:traderId/market/:marketId", requireStaff, validateParams(traderIdAndMarketIdParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteInvitationByTraderAndMarket(req.params.traderId, req.params.marketId);
      if (!success) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting invitation:", error);
      res.status(500).json({ error: "Failed to delete invitation" });
    }
  });

  app.patch("/api/invitations/:id/details", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInvitationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const parseResult = updateInvitationDetailsSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid request body", details: parseResult.error.errors });
      }
      
      const { productsToSell, arrivalTime, staffCount, assignedStaffIds, specialRequests } = parseResult.data;
      
      if (assignedStaffIds && assignedStaffIds.length > 0) {
        const existing = await storage.getInvitationById(req.params.id);
        if (existing) {
          const market = await storage.getMarketById(existing.marketId);
          if (market?.categoryId) {
            for (const staffId of assignedStaffIds) {
              const staffMember = await storage.getStaffById(staffId);
              if (!staffMember || staffMember.traderId !== existing.traderId) {
                return res.status(400).json({ error: `Invalid staff member: ${staffId}` });
              }
              const inductions = await storage.getInductionsByStaffId(staffId);
              const categoryInduction = inductions.find(ind => ind.categoryId === market.categoryId);
              if (!categoryInduction || categoryInduction.status !== 'completed') {
                return res.status(400).json({ error: `Staff member "${staffMember.name}" has not completed induction for this market category` });
              }
            }
          }
        }
      }
      
      const invitation = await storage.updateInvitation(req.params.id, {
        productsToSell,
        arrivalTime,
        staffCount,
        assignedStaffIds,
        specialRequests,
        detailsSubmittedAt: new Date()
      });
      if (!invitation) {
        return res.status(404).json({ error: "Invitation not found" });
      }
      io.to("staff").emit("invitation:updated", { marketId: invitation.marketId, traderId: invitation.traderId });
      io.to(`trader_${invitation.traderId}`).emit("invitation:updated", { marketId: invitation.marketId, traderId: invitation.traderId });
      res.json(invitation);
    } catch (error) {
      console.error("Error updating invitation details:", error);
      res.status(500).json({ error: "Failed to update invitation details" });
    }
  });

  app.get("/api/interest-requests/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const requests = await storage.getInterestRequestsByTraderId(req.params.traderId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/market/:marketId", requireStaff, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      const requests = await storage.getInterestRequestsByMarketId(req.params.marketId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/all", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const requests = await storage.getAllInterestRequests(limit, offset);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching all interest requests:", error);
      res.status(500).json({ error: "Failed to fetch interest requests" });
    }
  });

  app.get("/api/interest-requests/pending", requireStaff, async (_req, res) => {
    try {
      const requests = await storage.getPendingInterestRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching pending interest requests:", error);
      res.status(500).json({ error: "Failed to fetch pending interest requests" });
    }
  });

  app.get("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      if (isTraderRole(req) && request.traderId !== req.session.user!.entityId) return denyAccess(res);
      res.json(request);
    } catch (error) {
      console.error("Error fetching interest request:", error);
      res.status(500).json({ error: "Failed to fetch interest request" });
    }
  });

  app.post("/api/interest-requests", requiresAuth, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertTraderInterestRequestSchema.parse(req.body));
      if (isTraderRole(req) && validatedData.traderId !== req.session.user!.entityId) return denyAccess(res);
      const existing = await storage.getInterestRequestByTraderAndMarket(validatedData.traderId, validatedData.marketId);
      if (existing) {
        return res.status(400).json({ error: "You have already registered interest in this market" });
      }
      
      const request = await storage.createInterestRequest(validatedData);
      
      const [trader, market] = await Promise.all([
        storage.getTraderById(validatedData.traderId),
        storage.getMarketById(validatedData.marketId)
      ]);
      if (trader && market) {
        await storage.createOrganiserNotification({
          type: 'application',
          title: 'New Interest Request',
          content: `${trader.businessName} has registered interest in ${market.name}`,
          traderId: trader.id,
          traderName: trader.businessName,
          relatedId: request.id
        });
      }
      
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating interest request:", error);
      res.status(500).json({ error: "Failed to create interest request" });
    }
  });

  app.patch("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInterestRequestById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertTraderInterestRequestSchema.partial().parse(req.body));
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
        delete (validatedData as any).marketId;
      }
      const request = await storage.updateInterestRequest(req.params.id, validatedData);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      res.json(request);
    } catch (error: any) {
      console.error("Error updating interest request:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update interest request" });
    }
  });

  app.post("/api/interest-requests/:id/accept", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      
      const { hasExpired, expiredDocs } = await hasExpiredDocuments(request.traderId);
      if (hasExpired) {
        return res.status(400).json({ 
          error: `Cannot accept - trader has expired documents: ${expiredDocs.join(', ')}. The trader must upload renewed documents first.`
        });
      }
      
      const acceptSchema = z.object({
        stallNumber: z.string().max(50).optional(),
        message: z.string().max(5000).optional(),
      });
      const parsed = acceptSchema.parse(req.body);
      const stallNumber = parsed.stallNumber?.trim() || undefined;
      const message = parsed.message;
      
      const updatedRequest = await storage.updateInterestRequest(req.params.id, {
        status: 'accepted',
        organiserResponse: message ? sanitizeString(message) : 'Your interest has been accepted!',
        assignedStallNumber: stallNumber ? sanitizeString(stallNumber) : undefined
      });
      
      await storage.createInvitation({
        traderId: request.traderId,
        marketId: request.marketId,
        stallNumber: stallNumber,
        status: 'pending'
      });
      
      const market = await storage.getMarketById(request.marketId);
      if (market) {
        const stallInfo = stallNumber ? ` You have been assigned stall ${stallNumber}.` : '';
        const msgContent = message || `Great news! Your interest in ${market.name} has been accepted.${stallInfo} Please check your invitations to confirm.`;
        const subject = `Interest Accepted - ${market.name}`;
        
        const thread = await storage.createConversationThread({ traderId: request.traderId, subject });
        await storage.createConversationMessage({
          threadId: thread.id,
          senderType: 'organiser',
          senderName: null,
          content: msgContent,
        });
        await storage.updateThreadLastMessage(thread.id);
        await storage.incrementThreadUnread(thread.id, 'trader');
        
        await storage.createTraderNotification({
          traderId: request.traderId,
          type: 'market_invitation',
          title: `Market Request Accepted`,
          content: `Your interest in ${market.name} has been accepted!${stallNumber ? ` You've been assigned stall ${stallNumber}.` : ''}`,
          relatedId: request.marketId,
          isRead: false
        });
        
        io.to(`trader_${request.traderId}`).to('staff').emit('interest-request:updated', { traderId: request.traderId, requestId: request.id, status: 'accepted', alsoInvalidate: ['notifications:trader', 'conversation'] });
        io.to(`trader_${request.traderId}`).emit('conversation:updated', { threadId: thread.id, traderId: request.traderId });
      }
      
      const [trader, marketForLog] = await Promise.all([
        storage.getTraderById(request.traderId),
        storage.getMarketById(request.marketId)
      ]);
      await logActivity({
        actionType: 'interest_accepted',
        description: `Interest request from "${trader?.businessName || 'Unknown'}" accepted for "${marketForLog?.name || 'Unknown'}"`,
        targetType: 'interest_request',
        targetId: request.id,
        targetName: trader?.businessName || undefined,
      });
      
      res.json(updatedRequest);
    } catch (error) {
      console.error("Error accepting interest request:", error);
      res.status(500).json({ error: "Failed to accept interest request" });
    }
  });

  app.post("/api/interest-requests/:id/reject", requireOrganiser, validateParams(idParamsSchema), async (req, res) => {
    try {
      const request = await storage.getInterestRequestById(req.params.id);
      if (!request) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      
      const rejectSchema = z.object({ message: z.string().max(5000).optional() });
      const { message } = rejectSchema.parse(req.body);
      
      const updatedRequest = await storage.updateInterestRequest(req.params.id, {
        status: 'rejected',
        organiserResponse: message ? sanitizeString(message) : 'Unfortunately, we cannot accommodate your request at this time.'
      });
      
      const market = await storage.getMarketById(request.marketId);
      if (market) {
        const msgContent = message || `We regret to inform you that your interest request for ${market.name} could not be accommodated at this time.`;
        const subject = `Interest Request Update - ${market.name}`;
        
        const thread = await storage.createConversationThread({ traderId: request.traderId, subject });
        await storage.createConversationMessage({
          threadId: thread.id,
          senderType: 'organiser',
          senderName: null,
          content: msgContent,
        });
        await storage.updateThreadLastMessage(thread.id);
        await storage.incrementThreadUnread(thread.id, 'trader');
        
        await storage.createTraderNotification({
          traderId: request.traderId,
          type: 'market_rejected',
          title: `Market Request Update`,
          content: `Your interest request for ${market.name} could not be accommodated at this time.`,
          relatedId: request.marketId,
          isRead: false
        });
        
        io.to(`trader_${request.traderId}`).to('staff').emit('interest-request:updated', { traderId: request.traderId, requestId: request.id, status: 'rejected', alsoInvalidate: ['notifications:trader', 'conversation'] });
        io.to(`trader_${request.traderId}`).emit('conversation:updated', { threadId: thread.id, traderId: request.traderId });
      }
      
      const [trader, marketForLog] = await Promise.all([
        storage.getTraderById(request.traderId),
        storage.getMarketById(request.marketId)
      ]);
      await logActivity({
        actionType: 'interest_rejected',
        description: `Interest request from "${trader?.businessName || 'Unknown'}" rejected for "${marketForLog?.name || 'Unknown'}"`,
        targetType: 'interest_request',
        targetId: request.id,
        targetName: trader?.businessName || undefined,
      });
      
      res.json(updatedRequest);
    } catch (error) {
      console.error("Error rejecting interest request:", error);
      res.status(500).json({ error: "Failed to reject interest request" });
    }
  });

  app.delete("/api/interest-requests/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getInterestRequestById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const success = await storage.deleteInterestRequest(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Interest request not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting interest request:", error);
      res.status(500).json({ error: "Failed to delete interest request" });
    }
  });
}
