import {
  organiserNotifications, traderNotifications, pushSubscriptions,
  type OrganiserNotification, type InsertOrganiserNotification,
  type TraderNotification, type InsertTraderNotification,
  type PushSubscription, type InsertPushSubscription,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc } from "drizzle-orm";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";

function db() { return getDb(); }

export async function getAllOrganiserNotifications(limit?: number, offset?: number): Promise<OrganiserNotification[]> {
  const base = db().select().from(organiserNotifications).orderBy(desc(organiserNotifications.createdAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getUnreadOrganiserNotifications(): Promise<OrganiserNotification[]> {
  return await db().select().from(organiserNotifications)
    .where(eq(organiserNotifications.isRead, false))
    .orderBy(desc(organiserNotifications.createdAt));
}

export async function getOrganiserNotificationCount(): Promise<number> {
  const cached = cache.get<number>(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
  if (cached !== undefined) return cached;
  const result = await db().select({ count: sql<number>`count(*)` })
    .from(organiserNotifications)
    .where(eq(organiserNotifications.isRead, false));
  const count = Number(result[0]?.count || 0);
  cache.set(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT, count, CACHE_TTL.ORGANISER_NOTIFICATION_COUNT);
  return count;
}

export async function getOrganiserUnreadMessageCount(): Promise<number> {
  const cached = cache.get<number>(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
  if (cached !== undefined) return cached;
  const result = await db().select({ count: sql<number>`count(*)` })
    .from(organiserNotifications)
    .where(and(eq(organiserNotifications.isRead, false), eq(organiserNotifications.type, 'message')));
  const count = Number(result[0]?.count || 0);
  cache.set(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT, count, CACHE_TTL.ORGANISER_UNREAD_MESSAGE_COUNT);
  return count;
}

export async function createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification> {
  const [created] = await db().insert(organiserNotifications).values(notification).returning();
  cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
  cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
  const shouldPush = notification.type === 'message' || created.title === 'New Trader Registration';
  if (shouldPush) {
    import('../services/pushNotifications').then(({ sendPushToAllStaff }) => {
      sendPushToAllStaff(created.title, created.content).catch((err) => {
        console.error('[push] Failed to send push to all staff:', err);
      });
    }).catch((err) => {
      console.error('[push] Failed to import pushNotifications module:', err);
    });
  }
  return created;
}

export async function markOrganiserNotificationAsRead(id: string): Promise<OrganiserNotification | undefined> {
  const [updated] = await db().update(organiserNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(eq(organiserNotifications.id, id))
    .returning();
  cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
  cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
  return updated || undefined;
}

export async function markAllOrganiserNotificationsAsRead(): Promise<void> {
  await db().update(organiserNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(eq(organiserNotifications.isRead, false));
  cache.invalidate(CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT);
  cache.invalidate(CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT);
}

export async function getTraderNotifications(traderId: string): Promise<TraderNotification[]> {
  return await db().select().from(traderNotifications)
    .where(eq(traderNotifications.traderId, traderId))
    .orderBy(desc(traderNotifications.createdAt));
}

export async function getUnreadTraderNotifications(traderId: string): Promise<TraderNotification[]> {
  return await db().select().from(traderNotifications)
    .where(and(
      eq(traderNotifications.traderId, traderId),
      eq(traderNotifications.isRead, false)
    ))
    .orderBy(desc(traderNotifications.createdAt));
}

export async function getTraderNotificationCount(traderId: string): Promise<number> {
  const result = await db().select({ count: sql<number>`count(*)` })
    .from(traderNotifications)
    .where(and(
      eq(traderNotifications.traderId, traderId),
      eq(traderNotifications.isRead, false)
    ));
  return Number(result[0]?.count || 0);
}

export async function createTraderNotification(notification: InsertTraderNotification): Promise<TraderNotification> {
  const [created] = await db().insert(traderNotifications).values(notification).returning();
  import('../services/pushNotifications').then(({ sendPushToTrader }) => {
    sendPushToTrader(notification.traderId, created.title, created.content).catch((err) => {
      console.error(`[push] Failed to send push to trader ${notification.traderId}:`, err);
    });
  }).catch((err) => {
    console.error('[push] Failed to import pushNotifications module:', err);
  });
  return created;
}

export async function getTraderNotificationById(id: string): Promise<TraderNotification | undefined> {
  const [notif] = await db().select().from(traderNotifications).where(eq(traderNotifications.id, id));
  return notif || undefined;
}

export async function markTraderNotificationAsRead(id: string): Promise<TraderNotification | undefined> {
  const [updated] = await db().update(traderNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(eq(traderNotifications.id, id))
    .returning();
  return updated || undefined;
}

export async function markAllTraderNotificationsAsRead(traderId: string): Promise<void> {
  await db().update(traderNotifications)
    .set({ isRead: true, readAt: new Date() })
    .where(and(
      eq(traderNotifications.traderId, traderId),
      eq(traderNotifications.isRead, false)
    ));
}

export async function savePushSubscription(data: InsertPushSubscription): Promise<PushSubscription> {
  const [result] = await db()
    .insert(pushSubscriptions)
    .values(data)
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        p256dh: data.p256dh,
        auth: data.auth,
        traderId: data.traderId,
        staffMemberId: data.staffMemberId,
      },
    })
    .returning();
  return result;
}

export async function getPushSubscriptionsByTraderId(traderId: string): Promise<PushSubscription[]> {
  return await db().select().from(pushSubscriptions).where(eq(pushSubscriptions.traderId, traderId));
}

export async function getAllStaffPushSubscriptions(): Promise<PushSubscription[]> {
  return await db().select().from(pushSubscriptions).where(sql`${pushSubscriptions.staffMemberId} IS NOT NULL`);
}

export async function deletePushSubscription(endpoint: string): Promise<boolean> {
  const result = await db().delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint)).returning();
  return result.length > 0;
}

export async function deletePushSubscriptionForUser(endpoint: string, entityId: string, entityType: string): Promise<boolean> {
  const ownerCol = entityType === 'trader' ? pushSubscriptions.traderId : pushSubscriptions.staffMemberId;
  const result = await db().delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, endpoint), eq(ownerCol, entityId)))
    .returning();
  return result.length > 0;
}
