import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireStaff, enforceTraderScope } from "../auth";
import { insertOrganiserNotificationSchema } from "@shared/schema";
import { sanitizeObject, sanitizeString, validateParams, idParamsSchema, traderIdParamsSchema, zodUUID } from "../validation";
import { z } from "zod";
import { isTraderRole, denyAccess, paginationSchema } from "./shared";

export function registerNotificationRoutes(app: Express): void {
  app.get("/api/push/vapid-key", (_req, res) => {
    const vapidKey = process.env.VAPID_PUBLIC_KEY;
    if (!vapidKey) {
      return res.json({ configured: false });
    }
    res.json({ configured: true, publicKey: vapidKey });
  });

  app.post("/api/push/subscribe", requiresAuth, async (req, res) => {
    try {
      const subscribeSchema = z.object({
        subscription: z.object({
          endpoint: z.string().url("Invalid endpoint URL").max(2048, "Endpoint URL too long"),
          keys: z.object({
            p256dh: z.string().min(1).max(256, "p256dh key too long"),
            auth: z.string().min(1).max(256, "auth key too long"),
          }),
        }),
      });
      const parseResult = subscribeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid subscription data", details: parseResult.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
      }
      const { subscription } = parseResult.data;

      const user = req.session.user;
      if (!user?.role || !user?.entityId) {
        return res.status(400).json({ error: "Unable to determine user role" });
      }

      const data: any = {
        endpoint: sanitizeString(subscription.endpoint),
        p256dh: sanitizeString(subscription.keys.p256dh),
        auth: sanitizeString(subscription.keys.auth),
      };

      if (user.role === 'trader') {
        data.traderId = user.entityId;
      } else if (user.role === 'organiser' || user.role === 'market_manager') {
        data.staffMemberId = user.entityId;
      } else {
        return res.status(400).json({ error: "Unable to determine user role" });
      }

      await storage.savePushSubscription(data);
      res.json({ success: true });
    } catch (error) {
      console.error("Error saving push subscription:", error);
      res.status(500).json({ error: "Failed to save subscription" });
    }
  });

  app.post("/api/push/native-register", requiresAuth, async (req, res) => {
    try {
      const nativeSchema = z.object({
        token: z.string().min(1).max(4096),
        platform: z.enum(['ios', 'android']),
      });
      const parseResult = nativeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid native push registration", details: parseResult.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
      }
      const user = req.session.user;
      if (!user?.role || !user?.entityId) {
        return res.status(400).json({ error: "Unable to determine user role" });
      }
      const data: any = {
        token: sanitizeString(parseResult.data.token),
        platform: parseResult.data.platform,
      };
      if (user.role === 'trader') data.traderId = user.entityId;
      else if (user.role === 'organiser' || user.role === 'market_manager') data.staffMemberId = user.entityId;
      else return res.status(400).json({ error: "Unable to determine user role" });

      await storage.saveDevicePushToken(data);
      res.json({ success: true });
    } catch (error) {
      console.error("Error saving native push token:", error);
      res.status(500).json({ error: "Failed to save native push token" });
    }
  });

  app.delete("/api/push/native-unregister", requiresAuth, async (req, res) => {
    try {
      const schema = z.object({ token: z.string().min(1).max(4096) });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Token required" });
      }
      await storage.deleteDeviceToken(parsed.data.token);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing native push token:", error);
      res.status(500).json({ error: "Failed to remove native push token" });
    }
  });

  app.delete("/api/push/unsubscribe", requiresAuth, async (req, res) => {
    try {
      const unsubscribeSchema = z.object({
        endpoint: z.string().url("Invalid endpoint URL").max(2048, "Endpoint URL too long"),
      });
      const parseResult = unsubscribeSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Endpoint required", details: parseResult.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
      }
      const { endpoint } = parseResult.data;
      const user = req.session.user;
      if (!user?.entityId || !user?.role) {
        return res.status(400).json({ error: "Unable to determine user" });
      }
      await storage.deletePushSubscriptionForUser(endpoint, user.entityId, user.role);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing push subscription:", error);
      res.status(500).json({ error: "Failed to remove subscription" });
    }
  });

  app.get("/api/organiser-notifications", requireStaff, async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      const { limit, offset } = paginationSchema.parse(req.query);
      const notifications = await storage.getAllOrganiserNotifications(staffId, limit, offset);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching organiser notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/organiser-notifications/unread", requireStaff, async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      const notifications = await storage.getUnreadOrganiserNotifications(staffId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ error: "Failed to fetch unread notifications" });
    }
  });

  app.get("/api/organiser-notifications/count", requireStaff, async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      const count = await storage.getOrganiserNotificationCount(staffId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ error: "Failed to fetch notification count" });
    }
  });

  app.get("/api/organiser-notifications/message-count", requireStaff, async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      const count = await storage.getOrganiserUnreadMessageCount(staffId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread message count:", error);
      res.status(500).json({ error: "Failed to fetch unread message count" });
    }
  });

  app.post("/api/organiser-notifications", requireStaff, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertOrganiserNotificationSchema.parse(req.body));
      const notification = await storage.createOrganiserNotification(validatedData);
      io.to('staff').emit('notifications:updated', { type: 'organiser' });
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.patch("/api/organiser-notifications/:id/read", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      const notification = await storage.markOrganiserNotificationAsRead(staffId, req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/organiser-notifications/mark-all-read", requireStaff, async (req, res) => {
    try {
      const staffId = req.session.user!.entityId!;
      await storage.markAllOrganiserNotificationsAsRead(staffId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });

  app.get("/api/trader-notifications/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const notifications = await storage.getTraderNotifications(req.params.traderId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching trader notifications:", error);
      res.status(500).json({ error: "Failed to fetch notifications" });
    }
  });

  app.get("/api/trader-notifications/:traderId/unread", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const notifications = await storage.getUnreadTraderNotifications(req.params.traderId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
      res.status(500).json({ error: "Failed to fetch unread notifications" });
    }
  });

  app.get("/api/trader-notifications/:traderId/count", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const count = await storage.getTraderNotificationCount(req.params.traderId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching notification count:", error);
      res.status(500).json({ error: "Failed to fetch notification count" });
    }
  });

  app.post("/api/trader-notifications", requireStaff, async (req, res) => {
    try {
      const { insertTraderNotificationSchema } = await import("@shared/schema");
      const validationResult = insertTraderNotificationSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ error: "Invalid notification data", details: validationResult.error.flatten() });
      }
      const notification = await storage.createTraderNotification(validationResult.data);
      res.status(201).json(notification);
    } catch (error) {
      console.error("Error creating trader notification:", error);
      res.status(500).json({ error: "Failed to create notification" });
    }
  });

  app.patch("/api/trader-notifications/:id/read", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getTraderNotificationById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const notification = await storage.markTraderNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ error: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ error: "Failed to mark notification as read" });
    }
  });

  app.post("/api/trader-notifications/:traderId/mark-all-read", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      await storage.markAllTraderNotificationsAsRead(req.params.traderId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ error: "Failed to mark all notifications as read" });
    }
  });
}
