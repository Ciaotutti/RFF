import type { Request, Response } from "express";
import { storage } from "../storage";
import { z } from "zod";
import { parseISO, isToday, isBefore, startOfDay } from "date-fns";
import { isDocumentExpired } from "../services/documentParser";
import multer from "multer";
import path from "path";
import os from "os";
import fs from "fs";
import { ALLOWED_MIME_TYPES } from "../validation";
import type { InsertActivityLog, InsertTraderMarketInvitation, TraderMarketInvitation } from "@shared/schema";
import type { Server as SocketIOServer } from "socket.io";

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

export function isTraderRole(req: Request): boolean {
  return req.session.user?.role === "trader";
}

export function getSessionTraderId(req: Request): string | undefined {
  return req.session.user?.role === "trader" ? req.session.user.entityId : undefined;
}

export function denyAccess(res: Response): void {
  res.status(403).json({ error: "Access denied" });
}

export function computeMarketStatus(market: { status: string; date: string; endDate?: string | null }): string {
  if (market.status === 'cancelled') return 'cancelled';
  const today = startOfDay(new Date());
  const eventDate = startOfDay(parseISO(market.date));
  const finalDate = market.endDate ? startOfDay(parseISO(market.endDate)) : eventDate;
  if (isToday(eventDate) || isToday(finalDate) || (today >= eventDate && today <= finalDate)) return 'live';
  if (isBefore(finalDate, today)) return 'completed';
  return 'upcoming';
}

export function withAutoStatus<T extends { status: string; date: string; endDate?: string | null }>(market: T): T {
  return { ...market, status: computeMarketStatus(market) };
}

export async function hasExpiredDocuments(traderId: string): Promise<{ hasExpired: boolean; expiredDocs: string[] }> {
  const docs = await storage.getDocumentsByTraderId(traderId);
  const DOCUMENT_TYPE_LABELS: Record<string, string> = {
    insurance: 'Insurance', food_hygiene_certificate: 'Food Hygiene Certificate',
    haccp: 'HACCP', risk_assessment: 'Risk Assessment', fire_risk_assessment: 'Fire Risk Assessment',
    food_business_registration: 'Food Business Registration', food_hygiene_rating: 'Food Hygiene Rating',
    gas_safety_certificate: 'Gas Safety Certificate', pat_certificate: 'PAT Certificate'
  };
  const byType: Record<string, typeof docs> = {};
  for (const doc of docs) {
    if (!byType[doc.documentType]) byType[doc.documentType] = [];
    byType[doc.documentType].push(doc);
  }
  const expiredDocs: string[] = [];
  for (const [docType, typeDocs] of Object.entries(byType)) {
    const hasValidApproved = typeDocs.some(d => d.status === 'approved' && (!d.expiryDate || !isDocumentExpired(d.expiryDate)));
    if (hasValidApproved) continue;
    const hasExpired = typeDocs.some(d => d.expiryDate && isDocumentExpired(d.expiryDate));
    if (hasExpired) {
      const label = DOCUMENT_TYPE_LABELS[docType] || docType;
      expiredDocs.push(label);
    }
  }
  return { hasExpired: expiredDocs.length > 0, expiredDocs };
}

const optionalDateField = z.union([
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  z.literal(""),
]).transform(val => val === "" ? null : val).optional().nullable();

const optionalStringField = z.string().transform(val => val === "" ? null : val).optional().nullable();

export const documentConfirmSchema = z.object({
  expiryDate: optionalDateField,
  issueDate: optionalDateField,
  extractedBusinessName: optionalStringField,
  coverageAmount: optionalStringField,
  insurerName: optionalStringField,
  policyNumber: optionalStringField,
  insuredPartyName: optionalStringField,
  certificateNumber: optionalStringField,
  issuingAuthority: optionalStringField,
  hygieneRating: optionalStringField,
  engineerName: optionalStringField,
});

/**
 * Shared booking/invitation creation pathway used by both POST /api/invitations
 * and POST /api/markets/:id/copy-invitation-to-series. Centralises the
 * expired-document check, status normalisation, conversation thread + trader
 * notification, and the staff/trader socket emits so all entry points behave
 * identically.
 *
 * Returns null when the trader cannot be booked (e.g. expired documents or
 * trader/market not found) along with an HTTP-shaped error the caller can
 * forward, or a record describing the resulting invitation.
 */
export async function createInvitationWithSideEffects(
  io: SocketIOServer,
  input: InsertTraderMarketInvitation,
  options: { skipNotifications?: boolean } = {},
): Promise<
  | { ok: true; invitation: TraderMarketInvitation }
  | { ok: false; status: number; error: string }
> {
  const skipNotifications = options.skipNotifications === true;
  const stallNumber = input.stallNumber?.trim() || undefined;

  const { hasExpired, expiredDocs } = await hasExpiredDocuments(input.traderId);
  if (hasExpired) {
    return {
      ok: false,
      status: 400,
      error: `Cannot book trader - expired documents: ${expiredDocs.join(", ")}. The trader must upload renewed documents before they can be booked.`,
    };
  }

  const invitationStatus: "pending" | "accepted" | "declined" =
    skipNotifications
      ? ((input.status as "pending" | "accepted" | "declined" | undefined) ?? "pending")
      : "accepted";
  const invitation = await storage.createInvitation({
    ...input,
    stallNumber,
    status: invitationStatus,
    respondedAt: invitationStatus === "accepted" ? new Date() : undefined,
  });

  if (!skipNotifications) {
    const market = await storage.getMarketById(invitation.marketId);
    if (market) {
      const stallInfo = invitation.stallNumber ? ` You have been assigned stall ${invitation.stallNumber}.` : "";
      const subject = `Market Booking Confirmed - ${market.name}`;
      const msgContent = `You have been booked to trade at ${market.name} on ${market.date}.${stallInfo} You can log in to your trader portal to view and manage your booking.`;
      const thread = await storage.createConversationThread({ traderId: invitation.traderId, subject });
      await storage.createConversationMessage({
        threadId: thread.id,
        senderType: "organiser",
        senderName: null,
        content: msgContent,
      });
      await storage.updateThreadLastMessage(thread.id);
      await storage.incrementThreadUnread(thread.id, "trader");
      await storage.createTraderNotification({
        traderId: invitation.traderId,
        type: "market_invitation",
        title: "Market Booking Confirmed",
        content: `You've been booked to trade at ${market.name} on ${market.date}.${stallInfo}`,
        relatedId: invitation.marketId,
        isRead: false,
      });
      io.to(`trader_${invitation.traderId}`).emit("conversation:updated", { threadId: thread.id, traderId: invitation.traderId });
    }
  }

  io.to("staff").emit("invitation:created", { marketId: invitation.marketId, traderId: invitation.traderId });
  if (!skipNotifications) {
    io.to(`trader_${invitation.traderId}`).emit("invitation:created", {
      marketId: invitation.marketId,
      traderId: invitation.traderId,
      alsoInvalidate: ["notifications:trader"],
    });
  }

  return { ok: true, invitation };
}

export async function logActivity(data: Omit<InsertActivityLog, 'actorType'> & { actorType?: string }) {
  try {
    await storage.createActivityLog({
      actionType: data.actionType,
      description: data.description,
      actorType: data.actorType || 'organiser',
      actorName: data.actorName || null,
      targetType: data.targetType || null,
      targetId: data.targetId || null,
      targetName: data.targetName || null,
      metadata: data.metadata || null,
    });
  } catch (err) {
    console.error("Failed to write activity log:", err);
  }
}

const uploadTmpDir = path.join(os.tmpdir(), 'rff-uploads');
if (!fs.existsSync(uploadTmpDir)) {
  fs.mkdirSync(uploadTmpDir, { recursive: true });
}

const diskStorageConfig = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadTmpDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `upload-${uniqueSuffix}${ext}`);
  },
});

const MAX_CONCURRENT_UPLOADS = 5;
let activeUploads = 0;

export function uploadSemaphoreMiddleware(req: Request, res: Response, next: Function) {
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    return res.status(503).json({ error: "Server is busy processing other uploads. Please try again in a moment." });
  }
  activeUploads++;
  let decremented = false;
  const decrement = () => {
    if (!decremented) {
      decremented = true;
      activeUploads = Math.max(0, activeUploads - 1);
    }
  };
  res.on('finish', decrement);
  res.on('close', decrement);
  next();
}

export function cleanupTempUpload(filePath: string | undefined) {
  if (filePath) {
    fs.unlink(filePath, () => {});
  }
}

export const upload = multer({
  storage: diskStorageConfig,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return cb(new Error('Invalid file type. Only PDF, JPG, PNG, DOC, DOCX allowed.'));
    }
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Invalid file MIME type. File content does not match expected type.'));
    }
    cb(null, true);
  }
});

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'];

export const photoUpload = multer({
  storage: diskStorageConfig,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = ['.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      return cb(new Error('Invalid file type. Only JPG and PNG images allowed.'));
    }
    if (!IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(new Error('Invalid file MIME type. Only image files are allowed.'));
    }
    cb(null, true);
  }
});
