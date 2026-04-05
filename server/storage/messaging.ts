import {
  messageTemplates, messages, traderMessages, conversationThreads, conversationMessages,
  marketBroadcasts, traders,
  type MessageTemplate, type InsertMessageTemplate,
  type Message, type InsertMessage,
  type TraderMessage, type InsertTraderMessage,
  type ConversationThread, type InsertConversationThread,
  type ConversationMessage, type InsertConversationMessage,
  type MarketBroadcast, type InsertMarketBroadcast,
} from "@shared/schema";
import { getDb } from "../db";
import { eq, and, sql, desc } from "drizzle-orm";

function db() { return getDb(); }

export async function getAllMessageTemplates(): Promise<MessageTemplate[]> {
  return await db().select().from(messageTemplates).orderBy(messageTemplates.name);
}

export async function getMessageTemplateById(id: string): Promise<MessageTemplate | undefined> {
  const [template] = await db().select().from(messageTemplates).where(eq(messageTemplates.id, id));
  return template || undefined;
}

export async function createMessageTemplate(template: InsertMessageTemplate): Promise<MessageTemplate> {
  const [created] = await db().insert(messageTemplates).values(template).returning();
  return created;
}

export async function updateMessageTemplate(id: string, template: Partial<InsertMessageTemplate>): Promise<MessageTemplate | undefined> {
  const [updated] = await db()
    .update(messageTemplates)
    .set({ ...template, updatedAt: new Date() })
    .where(eq(messageTemplates.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteMessageTemplate(id: string): Promise<boolean> {
  const result = await db().delete(messageTemplates).where(eq(messageTemplates.id, id)).returning();
  return result.length > 0;
}

export async function getAllMessages(limit?: number, offset?: number): Promise<Message[]> {
  const base = db().select().from(messages).orderBy(desc(messages.sentAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getMessageById(id: string): Promise<Message | undefined> {
  const [message] = await db().select().from(messages).where(eq(messages.id, id));
  return message || undefined;
}

export async function createMessage(message: InsertMessage): Promise<Message> {
  const [created] = await db().insert(messages).values(message).returning();
  return created;
}

export async function updateMessage(id: string, message: Partial<InsertMessage>): Promise<Message | undefined> {
  const [updated] = await db()
    .update(messages)
    .set(message)
    .where(eq(messages.id, id))
    .returning();
  return updated || undefined;
}

export async function deleteMessage(id: string): Promise<boolean> {
  const result = await db().delete(messages).where(eq(messages.id, id)).returning();
  return result.length > 0;
}

export async function getTraderMessagesByTraderId(traderId: string): Promise<TraderMessage[]> {
  return await db().select().from(traderMessages).where(eq(traderMessages.traderId, traderId));
}

export async function getTraderMessageById(id: string): Promise<TraderMessage | undefined> {
  const [msg] = await db().select().from(traderMessages).where(eq(traderMessages.id, id));
  return msg || undefined;
}

export async function getTraderMessagesWithDetails(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
  const results = await db()
    .select()
    .from(traderMessages)
    .innerJoin(messages, eq(traderMessages.messageId, messages.id))
    .where(eq(traderMessages.traderId, traderId))
    .orderBy(desc(messages.sentAt));
  return results.map(r => ({
    ...r.trader_messages,
    message: r.messages
  }));
}

export async function getUnreadTraderMessages(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
  const results = await db()
    .select()
    .from(traderMessages)
    .innerJoin(messages, eq(traderMessages.messageId, messages.id))
    .where(and(
      eq(traderMessages.traderId, traderId),
      eq(traderMessages.isRead, false)
    ))
    .orderBy(desc(messages.sentAt));
  return results.map(r => ({
    ...r.trader_messages,
    message: r.messages
  }));
}

export async function getUnacknowledgedAlerts(traderId: string): Promise<(TraderMessage & { message: Message })[]> {
  const results = await db()
    .select()
    .from(traderMessages)
    .innerJoin(messages, eq(traderMessages.messageId, messages.id))
    .where(and(
      eq(traderMessages.traderId, traderId),
      eq(traderMessages.isAcknowledged, false),
      eq(messages.category, 'alert')
    ))
    .orderBy(desc(messages.sentAt));
  return results.map(r => ({
    ...r.trader_messages,
    message: r.messages
  }));
}

export async function createTraderMessage(traderMessage: InsertTraderMessage): Promise<TraderMessage> {
  const [created] = await db().insert(traderMessages).values(traderMessage).returning();
  return created;
}

export async function markAsRead(id: string): Promise<TraderMessage | undefined> {
  const [updated] = await db()
    .update(traderMessages)
    .set({ isRead: true, readAt: new Date() })
    .where(eq(traderMessages.id, id))
    .returning();
  return updated || undefined;
}

export async function markAsAcknowledged(id: string): Promise<TraderMessage | undefined> {
  const [updated] = await db()
    .update(traderMessages)
    .set({ isAcknowledged: true, acknowledgedAt: new Date(), isRead: true, readAt: new Date() })
    .where(eq(traderMessages.id, id))
    .returning();
  return updated || undefined;
}

export async function getUnreadCount(traderId: string): Promise<number> {
  const result = await db()
    .select({ count: sql<number>`count(*)` })
    .from(traderMessages)
    .where(and(
      eq(traderMessages.traderId, traderId),
      eq(traderMessages.isRead, false)
    ));
  return Number(result[0]?.count) || 0;
}

export async function markAllTraderMessagesAsRead(): Promise<void> {
  await db()
    .update(traderMessages)
    .set({ isRead: true, readAt: new Date(), isAcknowledged: true, acknowledgedAt: new Date() })
    .where(eq(traderMessages.isRead, false));
}

export async function getConversationThreadsByTrader(traderId: string): Promise<(ConversationThread & { traderName: string })[]> {
  const results = await db().select({
    id: conversationThreads.id,
    traderId: conversationThreads.traderId,
    subject: conversationThreads.subject,
    lastMessageAt: conversationThreads.lastMessageAt,
    traderUnreadCount: conversationThreads.traderUnreadCount,
    organiserUnreadCount: conversationThreads.organiserUnreadCount,
    createdAt: conversationThreads.createdAt,
    traderName: traders.businessName,
  }).from(conversationThreads)
    .innerJoin(traders, eq(conversationThreads.traderId, traders.id))
    .where(eq(conversationThreads.traderId, traderId))
    .orderBy(desc(conversationThreads.lastMessageAt));
  return results;
}

export async function getAllConversationThreads(limit?: number, offset?: number): Promise<(ConversationThread & { traderName: string })[]> {
  const base = db().select({
    id: conversationThreads.id,
    traderId: conversationThreads.traderId,
    subject: conversationThreads.subject,
    lastMessageAt: conversationThreads.lastMessageAt,
    traderUnreadCount: conversationThreads.traderUnreadCount,
    organiserUnreadCount: conversationThreads.organiserUnreadCount,
    createdAt: conversationThreads.createdAt,
    traderName: traders.businessName,
  }).from(conversationThreads)
    .innerJoin(traders, eq(conversationThreads.traderId, traders.id))
    .orderBy(desc(conversationThreads.lastMessageAt));
  if (limit !== undefined && offset !== undefined) return await base.limit(limit).offset(offset);
  if (limit !== undefined) return await base.limit(limit);
  if (offset !== undefined) return await base.offset(offset);
  return await base;
}

export async function getConversationThread(id: string): Promise<ConversationThread | undefined> {
  const [thread] = await db().select().from(conversationThreads).where(eq(conversationThreads.id, id));
  return thread || undefined;
}

export async function createConversationThread(thread: InsertConversationThread): Promise<ConversationThread> {
  const [created] = await db().insert(conversationThreads).values(thread).returning();
  return created;
}

export async function getConversationMessages(threadId: string): Promise<ConversationMessage[]> {
  return await db().select().from(conversationMessages)
    .where(eq(conversationMessages.threadId, threadId))
    .orderBy(conversationMessages.createdAt);
}

export async function createConversationMessage(message: InsertConversationMessage): Promise<ConversationMessage> {
  const [created] = await db().insert(conversationMessages).values(message).returning();
  return created;
}

export async function updateThreadLastMessage(threadId: string): Promise<void> {
  await db().update(conversationThreads)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversationThreads.id, threadId));
}

export async function incrementThreadUnread(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
  if (side === 'trader') {
    await db().update(conversationThreads)
      .set({ traderUnreadCount: sql`${conversationThreads.traderUnreadCount} + 1` })
      .where(eq(conversationThreads.id, threadId));
  } else {
    await db().update(conversationThreads)
      .set({ organiserUnreadCount: sql`${conversationThreads.organiserUnreadCount} + 1` })
      .where(eq(conversationThreads.id, threadId));
  }
}

export async function markThreadRead(threadId: string, side: 'trader' | 'organiser'): Promise<void> {
  if (side === 'trader') {
    await db().update(conversationThreads)
      .set({ traderUnreadCount: 0 })
      .where(eq(conversationThreads.id, threadId));
  } else {
    await db().update(conversationThreads)
      .set({ organiserUnreadCount: 0 })
      .where(eq(conversationThreads.id, threadId));
  }
}

export async function getTraderTotalUnreadThreads(traderId: string): Promise<number> {
  const result = await db().select({ count: sql<number>`count(*)` })
    .from(conversationThreads)
    .where(and(
      eq(conversationThreads.traderId, traderId),
      sql`${conversationThreads.traderUnreadCount} > 0`
    ));
  return Number(result[0]?.count || 0);
}

export async function getOrganiserTotalUnreadThreads(): Promise<number> {
  const result = await db().select({ count: sql<number>`count(*)` })
    .from(conversationThreads)
    .where(sql`${conversationThreads.organiserUnreadCount} > 0`);
  return Number(result[0]?.count || 0);
}

export async function batchCreateCancellationNotifications(
  traderIds: string[],
  subject: string,
  messageContent: string,
  marketName: string
): Promise<{ traderId: string; threadId: string }[]> {
  if (traderIds.length === 0) return [];
  const { db: rawDb } = await import("../db");
  const { traderNotifications } = await import("@shared/schema");

  return await rawDb.transaction(async (tx) => {
    const threadValues = traderIds.map(traderId => ({
      traderId,
      subject,
    }));

    const createdThreads = await tx.insert(conversationThreads).values(threadValues).returning();

    const messageValues = createdThreads.map(thread => ({
      threadId: thread.id,
      senderType: 'organiser' as const,
      senderName: null,
      content: messageContent,
    }));

    await tx.insert(conversationMessages).values(messageValues);

    const threadIds = createdThreads.map(t => t.id);
    const { inArray } = await import("drizzle-orm");
    await tx.update(conversationThreads)
      .set({
        lastMessageAt: new Date(),
        traderUnreadCount: sql`${conversationThreads.traderUnreadCount} + 1`,
      })
      .where(inArray(conversationThreads.id, threadIds));

    const notificationValues = createdThreads.map(thread => ({
      traderId: thread.traderId,
      type: "cancellation_alert",
      title: "Event Cancelled",
      content: `${marketName} has been cancelled`,
      relatedId: thread.id,
      isRead: false,
    }));

    await tx.insert(traderNotifications).values(notificationValues);

    return createdThreads.map(thread => ({
      traderId: thread.traderId,
      threadId: thread.id,
    }));
  });
}

export async function getBroadcastsByMarketId(marketId: string): Promise<MarketBroadcast[]> {
  return await db().select().from(marketBroadcasts)
    .where(eq(marketBroadcasts.marketId, marketId))
    .orderBy(desc(marketBroadcasts.sentAt));
}

export async function createBroadcast(broadcast: InsertMarketBroadcast): Promise<MarketBroadcast> {
  const [newBroadcast] = await db().insert(marketBroadcasts).values(broadcast).returning();
  return newBroadcast;
}
