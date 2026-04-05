import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireStaff, enforceTraderScope } from "../auth";
import { expensiveOpLimiter } from "../rateLimit";
import { insertMessageTemplateSchema } from "@shared/schema";
import { z } from "zod";
import {
  sanitizeString, sanitizeObject, validateParams,
  idParamsSchema, traderIdParamsSchema, marketIdParamsSchema, threadIdParamsSchema, zodUUID
} from "../validation";
import { isTraderRole, denyAccess, logActivity, paginationSchema } from "./shared";
import { sendTraderMessageEmail } from "../resend";

export function registerMessagingRoutes(app: Express): void {
  app.get("/api/message-templates", requireStaff, async (_req, res) => {
    try {
      const templates = await storage.getAllMessageTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching message templates:", error);
      res.status(500).json({ error: "Failed to fetch message templates" });
    }
  });

  app.get("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const template = await storage.getMessageTemplateById(req.params.id);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error) {
      console.error("Error fetching message template:", error);
      res.status(500).json({ error: "Failed to fetch message template" });
    }
  });

  app.post("/api/message-templates", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMessageTemplateSchema.parse(req.body));
      const template = await storage.createMessageTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating message template:", error);
      res.status(400).json({ error: "Invalid message template data" });
    }
  });

  app.patch("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertMessageTemplateSchema.partial().parse(req.body));
      const template = await storage.updateMessageTemplate(req.params.id, validatedData);
      if (!template) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.json(template);
    } catch (error: any) {
      console.error("Error updating message template:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update message template" });
    }
  });

  app.delete("/api/message-templates/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const success = await storage.deleteMessageTemplate(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Message template not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting message template:", error);
      res.status(500).json({ error: "Failed to delete message template" });
    }
  });

  app.get("/api/messages", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const allMessages = await storage.getAllMessages(limit, offset);
      res.json(allMessages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.get("/api/messages/:id", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const message = await storage.getMessageById(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error fetching message:", error);
      res.status(500).json({ error: "Failed to fetch message" });
    }
  });


  app.get("/api/trader-messages/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const messages = await storage.getTraderMessagesWithDetails(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching trader messages:", error);
      res.status(500).json({ error: "Failed to fetch trader messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/unread", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const messages = await storage.getUnreadTraderMessages(req.params.traderId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching unread messages:", error);
      res.status(500).json({ error: "Failed to fetch unread messages" });
    }
  });

  app.get("/api/trader-messages/:traderId/alerts", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const alerts = await storage.getUnacknowledgedAlerts(req.params.traderId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching unacknowledged alerts:", error);
      res.status(500).json({ error: "Failed to fetch unacknowledged alerts" });
    }
  });

  app.get("/api/trader-messages/:traderId/count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getUnreadCount(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.patch("/api/trader-messages/:id/read", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderMessageById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const message = await storage.markAsRead(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error marking message as read:", error);
      res.status(500).json({ error: "Failed to mark message as read" });
    }
  });

  app.patch("/api/trader-messages/:id/acknowledge", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderMessageById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const message = await storage.markAsAcknowledged(req.params.id);
      if (!message) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.json(message);
    } catch (error) {
      console.error("Error acknowledging message:", error);
      res.status(500).json({ error: "Failed to acknowledge message" });
    }
  });

  app.get("/api/markets/:marketId/broadcasts", requiresAuth, validateParams(marketIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const traderId = req.session.user!.entityId;
        const acceptedMarkets = await storage.getAcceptedMarketsForTrader(traderId);
        const availableMarkets = await storage.getAvailableMarketsForTrader(traderId);
        const hasAccess = acceptedMarkets.some(m => m.id === req.params.marketId)
          || availableMarkets.some(m => m.id === req.params.marketId);
        if (!hasAccess) {
          return denyAccess(res);
        }
      }
      const broadcasts = await storage.getBroadcastsByMarketId(req.params.marketId);
      res.json(broadcasts);
    } catch (error) {
      console.error("Error fetching market broadcasts:", error);
      res.status(500).json({ error: "Failed to fetch broadcasts" });
    }
  });

  app.post("/api/markets/:marketId/broadcasts", requireStaff, validateParams(marketIdParamsSchema), expensiveOpLimiter, async (req, res) => {
    try {
      const { marketId } = req.params;
      const broadcastSchema = z.object({
        message: z.string().min(1, "Message is required").max(5000),
        recipientGroup: z.string().max(100).optional(),
        channel: z.enum(['all', 'sms', 'push', 'whatsapp']).optional(),
        urgency: z.enum(['normal', 'urgent', 'emergency']).optional(),
        traderIds: z.array(zodUUID).optional(),
      });
      const { message: rawMessage, recipientGroup, channel, urgency, traderIds } = broadcastSchema.parse(req.body);
      const message = sanitizeString(rawMessage);
      
      const invitations = await storage.getInvitationsByMarketId(marketId);
      let confirmedInvitations = invitations.filter(inv => inv.status === 'accepted');
      
      if (traderIds && traderIds.length > 0) {
        const traderIdSet = new Set(traderIds);
        confirmedInvitations = confirmedInvitations.filter(inv => traderIdSet.has(inv.traderId));
      }
      
      let recipientCount = confirmedInvitations.length;
      
      const broadcast = await storage.createBroadcast({
        marketId,
        message: message.trim(),
        recipientGroup: traderIds && traderIds.length > 0 ? 'selected' : (recipientGroup || 'all'),
        recipientCount,
        channel: channel || 'all',
        urgency: urgency || 'normal',
        status: 'sent'
      });
      
      for (const invitation of confirmedInvitations) {
        await storage.createTraderNotification({
          traderId: invitation.traderId,
          type: 'message',
          title: urgency === 'emergency' ? 'Emergency Alert' : urgency === 'urgent' ? 'Urgent Message' : 'Market Update',
          content: message.trim(),
          relatedId: marketId,
          isRead: false
        });
        io.to(`trader_${invitation.traderId}`).emit('notifications:updated', { type: 'trader', traderId: invitation.traderId });
      }
      
      res.status(201).json(broadcast);
    } catch (error) {
      console.error("Error sending market broadcast:", error);
      res.status(500).json({ error: "Failed to send broadcast" });
    }
  });

  app.get("/api/conversations/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const threads = await storage.getConversationThreadsByTrader(req.params.traderId);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching trader conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/organiser", requireStaff, async (req, res) => {
    try {
      const { limit, offset } = paginationSchema.parse(req.query);
      const threads = await storage.getAllConversationThreads(limit, offset);
      res.json(threads);
    } catch (error) {
      console.error("Error fetching organiser conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  app.get("/api/conversations/:threadId/messages", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const thread = await storage.getConversationThread(req.params.threadId);
        if (!thread || thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const messages = await storage.getConversationMessages(req.params.threadId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching conversation messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/conversations", requiresAuth, async (req, res) => {
    try {
      const conversationSchema = z.object({
        traderId: zodUUID,
        subject: z.string().min(1).max(500),
        message: z.string().min(1).max(10000),
      });
      const { traderId, subject, message } = conversationSchema.parse(req.body);
      if (isTraderRole(req) && traderId !== req.session.user!.entityId) return denyAccess(res);
      const senderType = isTraderRole(req) ? 'trader' : 'organiser';

      let senderName: string | null = null;
      if (senderType === 'organiser') {
        const staffMember = await storage.getStaffMemberById(req.session.user!.entityId);
        senderName = staffMember?.name || null;
      }

      const thread = await storage.createConversationThread({ traderId, subject: sanitizeString(subject) });
      const msg = await storage.createConversationMessage({
        threadId: thread.id,
        senderType,
        senderName,
        content: sanitizeString(message),
      });
      await storage.updateThreadLastMessage(thread.id);

      if (senderType === 'trader') {
        await storage.incrementThreadUnread(thread.id, 'organiser');
        const trader = await storage.getTraderById(traderId);
        await storage.createOrganiserNotification({
          type: 'message',
          title: subject,
          content: message.length > 100 ? message.substring(0, 100) + '...' : message,
          traderId,
          traderName: trader?.businessName || 'Unknown Trader',
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
        io.to('staff').emit('conversation:updated', { threadId: thread.id, traderId });
      } else {
        await storage.incrementThreadUnread(thread.id, 'trader');
        await storage.createTraderNotification({
          traderId,
          type: 'message',
          title: 'New Message',
          content: subject.length > 50 ? subject.substring(0, 50) + '...' : subject,
          relatedId: thread.id,
          isRead: false,
        });
        io.to(`trader_${traderId}`).emit('notifications:updated', { type: 'trader', traderId });
        io.to(`trader_${traderId}`).emit('conversation:updated', { threadId: thread.id, traderId });

        const traderForEmail = await storage.getTraderById(traderId);
        if (traderForEmail?.email) {
          const baseUrl = process.env.REPLIT_DEPLOYMENT === '1'
            ? 'https://realfoodfestival.app'
            : process.env.REPLIT_DEV_DOMAIN
              ? `https://${process.env.REPLIT_DEV_DOMAIN}`
              : 'http://localhost:5000';
          sendTraderMessageEmail({
            to: traderForEmail.email,
            traderName: traderForEmail.contactName || traderForEmail.businessName,
            senderName: senderName || 'Real Food Festival Team',
            messagePreview: sanitizeString(message),
            conversationUrl: `${baseUrl}/messages`,
            subject,
          }).catch((err) => console.error('Failed to send trader message email:', err));
        }
      }

      res.status(201).json({ thread, message: msg });
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  app.post("/api/conversations/:threadId/messages", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      const replySchema = z.object({ content: z.string().min(1, "content is required").max(10000) });
      const { content } = replySchema.parse(req.body);

      const thread = await storage.getConversationThread(req.params.threadId);
      if (!thread) {
        return res.status(404).json({ error: "Thread not found" });
      }
      if (isTraderRole(req) && thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      const senderType = isTraderRole(req) ? 'trader' : 'organiser';
      const sanitizedContent = sanitizeString(content);

      let senderName: string | null = null;
      if (senderType === 'organiser') {
        const staffMember = await storage.getStaffMemberById(req.session.user!.entityId);
        senderName = staffMember?.name || null;
      }

      const msg = await storage.createConversationMessage({
        threadId: thread.id,
        senderType,
        senderName,
        content: sanitizedContent,
      });
      await storage.updateThreadLastMessage(thread.id);

      if (senderType === 'trader') {
        await storage.incrementThreadUnread(thread.id, 'organiser');
        const trader = await storage.getTraderById(thread.traderId);
        await storage.createOrganiserNotification({
          type: 'message',
          title: `Re: ${thread.subject}`,
          content: sanitizedContent.length > 100 ? sanitizedContent.substring(0, 100) + '...' : sanitizedContent,
          traderId: thread.traderId,
          traderName: trader?.businessName || 'Unknown Trader',
        });
        io.to('staff').emit('notifications:updated', { type: 'organiser' });
      } else {
        await storage.incrementThreadUnread(thread.id, 'trader');
        await storage.createTraderNotification({
          traderId: thread.traderId,
          type: 'message',
          title: 'New Message',
          content: `Re: ${thread.subject}`.length > 50 ? `Re: ${thread.subject}`.substring(0, 50) + '...' : `Re: ${thread.subject}`,
          relatedId: thread.id,
          isRead: false,
        });
        io.to(`trader_${thread.traderId}`).emit('notifications:updated', { type: 'trader', traderId: thread.traderId });

        const traderForEmail = await storage.getTraderById(thread.traderId);
        if (traderForEmail?.email) {
          const baseUrl = process.env.REPLIT_DEPLOYMENT === '1'
            ? 'https://realfoodfestival.app'
            : process.env.REPLIT_DEV_DOMAIN
              ? `https://${process.env.REPLIT_DEV_DOMAIN}`
              : 'http://localhost:5000';
          sendTraderMessageEmail({
            to: traderForEmail.email,
            traderName: traderForEmail.contactName || traderForEmail.businessName,
            senderName: senderName || 'Real Food Festival Team',
            messagePreview: sanitizedContent,
            conversationUrl: `${baseUrl}/messages`,
            subject: `Re: ${thread.subject}`,
          }).catch((err) => console.error('Failed to send trader message email:', err));
        }
      }

      io.to(`trader_${thread.traderId}`).to('staff').emit('conversation:updated', { threadId: thread.id, traderId: thread.traderId });
      res.status(201).json(msg);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  app.patch("/api/conversations/:threadId/read", requiresAuth, validateParams(threadIdParamsSchema), async (req, res) => {
    try {
      const sideSchema = z.object({ side: z.enum(['trader', 'organiser']).optional() });
      const parsed = sideSchema.parse(req.body);
      const side = isTraderRole(req) ? 'trader' : (parsed.side || 'organiser');
      if (isTraderRole(req)) {
        const thread = await storage.getConversationThread(req.params.threadId);
        if (!thread || thread.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      await storage.markThreadRead(req.params.threadId, side);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking thread as read:", error);
      res.status(500).json({ error: "Failed to mark as read" });
    }
  });

  app.get("/api/conversations/trader/:traderId/unread-count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getTraderTotalUnreadThreads(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.get("/api/conversations/organiser/unread-count", requireStaff, async (req, res) => {
    try {
      const count = await storage.getOrganiserTotalUnreadThreads();
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread count:", error);
      res.status(500).json({ error: "Failed to fetch unread count" });
    }
  });

  app.post("/api/booking-summary/send", requireStaff, expensiveOpLimiter, async (req, res) => {
    try {
      const bookingSummarySchema = z.object({
        traderIds: z.array(zodUUID).min(1, "traderIds array is required").max(1000),
        startDate: z.string().max(20),
        endDate: z.string().max(20),
      });
      const { traderIds, startDate, endDate } = bookingSummarySchema.parse(req.body);
      if (startDate > endDate) {
        return res.status(400).json({ error: "startDate must be before or equal to endDate" });
      }

      const allMarkets = await storage.getAllMarkets();
      const bookingSenderStaffMember = await storage.getStaffMemberById(req.session.user!.entityId);
      const bookingSenderName = bookingSenderStaffMember?.name || null;
      const results: { traderId: string; success: boolean; error?: string; bookingCount?: number }[] = [];

      const BATCH_SIZE = 15;
      const formatDate = (dateStr: string) => {
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
      };

      const processTrader = async (traderId: string) => {
        const trader = await storage.getTraderById(traderId);
        if (!trader) {
          return { traderId, success: false as const, error: "Trader not found" };
        }

        const interestRequests = await storage.getInterestRequestsByTraderId(traderId);
        const acceptedRequests = interestRequests.filter(r => r.status === 'accepted');

        const invitations = await storage.getInvitationsByTraderId(traderId);
        const acceptedInvitations = invitations.filter(inv => inv.status === 'accepted' || inv.status === 'pending');

        const bookedMarketIdsSet = new Set<string>();
        acceptedRequests.forEach(r => bookedMarketIdsSet.add(r.marketId));
        acceptedInvitations.forEach(inv => bookedMarketIdsSet.add(inv.marketId));
        const bookedMarketIds = Array.from(bookedMarketIdsSet);

        const bookings: { market: typeof allMarkets[0]; stallNumber?: string | null }[] = [];
        for (const marketId of bookedMarketIds) {
          const market = allMarkets.find(m => m.id === marketId);
          if (!market) continue;

          if (market.date >= startDate && market.date <= endDate) {
            const inv = acceptedInvitations.find(i => i.marketId === marketId);
            const req = acceptedRequests.find(r => r.marketId === marketId);
            bookings.push({
              market,
              stallNumber: inv?.stallNumber || req?.assignedStallNumber || null,
            });
          }
        }

        bookings.sort((a, b) => a.market.date.localeCompare(b.market.date));

        if (bookings.length === 0) {
          return { traderId, success: true as const, bookingCount: 0 };
        }

        let summaryLines: string[] = [];
        summaryLines.push(`Booking Summary for ${trader.businessName}`);
        summaryLines.push(`Period: ${formatDate(startDate)} - ${formatDate(endDate)}`);
        summaryLines.push(`Total Bookings: ${bookings.length}`);
        summaryLines.push('');
        summaryLines.push('---');

        bookings.forEach((b, index) => {
          summaryLines.push('');
          summaryLines.push(`${index + 1}. ${b.market.name}`);
          summaryLines.push(`   Date: ${formatDate(b.market.date)}${b.market.endDate ? ' - ' + formatDate(b.market.endDate) : ''}`);
          summaryLines.push(`   Location: ${b.market.location}`);
          summaryLines.push(`   Time: ${b.market.startTime} - ${b.market.endTime}`);
          if (b.stallNumber) {
            summaryLines.push(`   Stall: ${b.stallNumber}`);
          }
        });

        const messageContent = summaryLines.join('\n');
        const subject = `Booking Summary: ${formatDate(startDate)} - ${formatDate(endDate)}`;

        const thread = await storage.createConversationThread({ traderId, subject });
        await storage.createConversationMessage({
          threadId: thread.id,
          senderType: 'organiser',
          senderName: bookingSenderName,
          content: messageContent,
        });
        await storage.updateThreadLastMessage(thread.id);
        await storage.incrementThreadUnread(thread.id, 'trader');

        await storage.createTraderNotification({
          traderId,
          type: 'message',
          title: 'Booking Summary',
          content: `Your booking summary for ${formatDate(startDate)} - ${formatDate(endDate)} is ready.`,
          relatedId: thread.id,
          isRead: false,
        });

        io.to(`trader_${traderId}`).emit('notifications:updated', { type: 'trader', traderId });
        io.to(`trader_${traderId}`).to('staff').emit('conversation:updated', { threadId: thread.id, traderId });

        return { traderId, success: true as const, bookingCount: bookings.length };
      };

      for (let i = 0; i < traderIds.length; i += BATCH_SIZE) {
        const batch = traderIds.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.allSettled(
          batch.map(async (traderId) => {
            try {
              return await processTrader(traderId);
            } catch (err) {
              console.error(`Error processing booking summary for trader ${String(traderId).replace(/[\r\n]/g, " ").slice(0, 100)}:`, err);
              return { traderId, success: false as const, error: "Failed to process" };
            }
          })
        );
        for (const result of batchResults) {
          if (result.status === 'fulfilled') {
            results.push(result.value);
          }
        }
      }

      const successCount = results.filter(r => r.success).length;
      const failedCount = results.filter(r => !r.success).length;
      res.json({ results, successCount, failedCount });
    } catch (error) {
      console.error("Error sending booking summaries:", error);
      res.status(500).json({ error: "Failed to send booking summaries" });
    }
  });

  app.get("/api/booking-summary/preview/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const dateQuerySchema = z.object({
        startDate: z.string().max(20),
        endDate: z.string().max(20),
      });
      const { startDate, endDate } = dateQuerySchema.parse(req.query);

      const trader = await storage.getTraderById(req.params.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }

      const allMarkets = await storage.getAllMarkets();
      const interestRequests = await storage.getInterestRequestsByTraderId(req.params.traderId);
      const acceptedRequests = interestRequests.filter(r => r.status === 'accepted');
      const invitations = await storage.getInvitationsByTraderId(req.params.traderId);
      const acceptedInvitations = invitations.filter(inv => inv.status === 'accepted' || inv.status === 'pending');

      const bookedMarketIdsSet2 = new Set<string>();
      acceptedRequests.forEach(r => bookedMarketIdsSet2.add(r.marketId));
      acceptedInvitations.forEach(inv => bookedMarketIdsSet2.add(inv.marketId));
      const bookedMarketIds2 = Array.from(bookedMarketIdsSet2);

      const bookings: { marketName: string; date: string; endDate?: string | null; location: string; startTime: string; endTime: string; stallNumber?: string | null }[] = [];
      for (const marketId of bookedMarketIds2) {
        const market = allMarkets.find(m => m.id === marketId);
        if (!market) continue;
        if (market.date >= (startDate as string) && market.date <= (endDate as string)) {
          const inv = acceptedInvitations.find(i => i.marketId === marketId);
          const req = acceptedRequests.find(r => r.marketId === marketId);
          bookings.push({
            marketName: market.name,
            date: market.date,
            endDate: market.endDate,
            location: market.location,
            startTime: market.startTime,
            endTime: market.endTime,
            stallNumber: inv?.stallNumber || req?.assignedStallNumber || null,
          });
        }
      }

      bookings.sort((a, b) => a.date.localeCompare(b.date));

      res.json({ trader: { id: trader.id, businessName: trader.businessName }, bookings, totalBookings: bookings.length });
    } catch (error) {
      console.error("Error previewing booking summary:", error);
      res.status(500).json({ error: "Failed to preview booking summary" });
    }
  });
}
