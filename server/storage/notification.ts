import {
  organiserNotifications, organiserNotificationRecipients, staffMembers,
  traderNotifications, pushSubscriptions, devicePushTokens,
  type OrganiserNotification, type InsertOrganiserNotification,
  type OrganiserNotificationWithRead,
  type TraderNotification, type InsertTraderNotification,
  type PushSubscription, type InsertPushSubscription,
  type DevicePushToken, type InsertDevicePushToken,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, or, sql, desc } from "drizzle-orm";
import { cache, CACHE_KEYS, CACHE_TTL } from "../cache";

function db() { return getDb(); }

const COUNT_KEY_PREFIX = `${CACHE_KEYS.ORGANISER_NOTIFICATION_COUNT}:`;
const MSG_COUNT_KEY_PREFIX = `${CACHE_KEYS.ORGANISER_UNREAD_MESSAGE_COUNT}:`;

const NOTIFICATION_LIST_COLUMNS = {
  id: organiserNotifications.id,
  type: organiserNotifications.type,
  title: organiserNotifications.title,
  content: organiserNotifications.content,
  traderId: organiserNotifications.traderId,
  traderName: organiserNotifications.traderName,
  relatedId: organiserNotifications.relatedId,
  createdAt: organiserNotifications.createdAt,
  isRead: organiserNotificationRecipients.isRead,
  readAt: organiserNotificationRecipients.readAt,
} as const;

function invalidateCountCaches() {
  cache.invalidatePrefix(COUNT_KEY_PREFIX);
  cache.invalidatePrefix(MSG_COUNT_KEY_PREFIX);
}

function activeStaffWhere() {
  return and(
    or(
      eq(staffMembers.role, 'organiser'),
      eq(staffMembers.role, 'market_manager'),
    ),
    eq(staffMembers.inviteStatus, 'accepted'),
  );
}

function listQueryFor(staffMemberId: string) {
  return db()
    .select(NOTIFICATION_LIST_COLUMNS)
    .from(organiserNotifications)
    .innerJoin(
      organiserNotificationRecipients,
      and(
        eq(organiserNotificationRecipients.notificationId, organiserNotifications.id),
        eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
      ),
    )
    .orderBy(desc(organiserNotifications.createdAt));
}

export async function getAllOrganiserNotifications(
  staffMemberId: string,
  limit?: number,
  offset?: number,
): Promise<OrganiserNotificationWithRead[]> {
  const base = listQueryFor(staffMemberId);
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getUnreadOrganiserNotifications(
  staffMemberId: string,
): Promise<OrganiserNotificationWithRead[]> {
  return await db()
    .select(NOTIFICATION_LIST_COLUMNS)
    .from(organiserNotifications)
    .innerJoin(
      organiserNotificationRecipients,
      and(
        eq(organiserNotificationRecipients.notificationId, organiserNotifications.id),
        eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
      ),
    )
    .where(eq(organiserNotificationRecipients.isRead, false))
    .orderBy(desc(organiserNotifications.createdAt));
}

export async function getOrganiserNotificationCount(staffMemberId: string): Promise<number> {
  const cacheKey = `${COUNT_KEY_PREFIX}${staffMemberId}`;
  const cached = cache.get<number>(cacheKey);
  if (cached !== undefined) return cached;
  const result = await db()
    .select({ count: sql<number>`count(*)` })
    .from(organiserNotificationRecipients)
    .where(and(
      eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
      eq(organiserNotificationRecipients.isRead, false),
    ));
  const count = Number(result[0]?.count || 0);
  cache.set(cacheKey, count, CACHE_TTL.ORGANISER_NOTIFICATION_COUNT);
  return count;
}

export async function getOrganiserUnreadMessageCount(staffMemberId: string): Promise<number> {
  const cacheKey = `${MSG_COUNT_KEY_PREFIX}${staffMemberId}`;
  const cached = cache.get<number>(cacheKey);
  if (cached !== undefined) return cached;
  const result = await db()
    .select({ count: sql<number>`count(*)` })
    .from(organiserNotificationRecipients)
    .innerJoin(
      organiserNotifications,
      eq(organiserNotifications.id, organiserNotificationRecipients.notificationId),
    )
    .where(and(
      eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
      eq(organiserNotificationRecipients.isRead, false),
      eq(organiserNotifications.type, 'message'),
    ));
  const count = Number(result[0]?.count || 0);
  cache.set(cacheKey, count, CACHE_TTL.ORGANISER_UNREAD_MESSAGE_COUNT);
  return count;
}

export async function createOrganiserNotification(notification: InsertOrganiserNotification): Promise<OrganiserNotification> {
  const created = await db().transaction(async (tx) => {
    const [row] = await tx.insert(organiserNotifications).values(notification).returning();
    const staff = await tx
      .select({ id: staffMembers.id })
      .from(staffMembers)
      .where(activeStaffWhere());
    if (staff.length > 0) {
      await tx.insert(organiserNotificationRecipients).values(
        staff.map((s) => ({
          notificationId: row.id,
          staffMemberId: s.id,
          isRead: false,
          readAt: null,
        })),
      );
    }
    return row;
  });
  invalidateCountCaches();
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

export async function markOrganiserNotificationAsRead(
  staffMemberId: string,
  id: string,
): Promise<OrganiserNotificationWithRead | undefined> {
  await db().update(organiserNotificationRecipients)
    .set({ isRead: true, readAt: new Date() })
    .where(and(
      eq(organiserNotificationRecipients.notificationId, id),
      eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
    ));
  invalidateCountCaches();
  const [row] = await buildListQuery(staffMemberId).where(eq(organiserNotifications.id, id)).limit(1);
  return row ? rowToWithRead(row) : undefined;
}

export async function markAllOrganiserNotificationsAsRead(staffMemberId: string): Promise<void> {
  await db().update(organiserNotificationRecipients)
    .set({ isRead: true, readAt: new Date() })
    .where(and(
      eq(organiserNotificationRecipients.staffMemberId, staffMemberId),
      eq(organiserNotificationRecipients.isRead, false),
    ));
  invalidateCountCaches();
}

export async function backfillOrganiserNotificationRecipients(): Promise<{ created: number }> {
  const result = await db().execute(sql`
    INSERT INTO organiser_notification_recipients (notification_id, staff_member_id, is_read, read_at)
    SELECT n.id, s.id, TRUE, NOW()
    FROM organiser_notifications n
    CROSS JOIN staff_members s
    WHERE s.role IN ('organiser', 'market_manager')
      AND s.invite_status = 'accepted'
    ON CONFLICT (notification_id, staff_member_id) DO NOTHING
  `);
  const created = Number((result as { rowCount?: number }).rowCount ?? 0);
  if (created > 0) invalidateCountCaches();
  return { created };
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

// --- Native device push tokens (Capacitor APNs / FCM) ---

export async function saveDevicePushToken(data: InsertDevicePushToken): Promise<DevicePushToken> {
  const [result] = await db()
    .insert(devicePushTokens)
    .values(data)
    .onConflictDoUpdate({
      target: devicePushTokens.token,
      set: {
        platform: data.platform,
        traderId: data.traderId,
        staffMemberId: data.staffMemberId,
      },
    })
    .returning();
  return result;
}

export async function getDeviceTokensByTraderId(traderId: string): Promise<DevicePushToken[]> {
  return await db().select().from(devicePushTokens).where(eq(devicePushTokens.traderId, traderId));
}

export async function getAllStaffDeviceTokens(): Promise<DevicePushToken[]> {
  return await db().select().from(devicePushTokens).where(sql`${devicePushTokens.staffMemberId} IS NOT NULL`);
}

export async function deleteDeviceToken(token: string): Promise<boolean> {
  const result = await db().delete(devicePushTokens).where(eq(devicePushTokens.token, token)).returning();
  return result.length > 0;
}
