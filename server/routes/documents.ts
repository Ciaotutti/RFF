import type { Express } from "express";
import { storage } from "../storage";
import { io } from "../index";
import { requiresAuth, requireStaff, enforceTraderScope } from "../auth";
import { uploadLimiter, expensiveOpLimiter } from "../rateLimit";
import { insertComplianceDocumentSchema, DOCUMENT_TYPES, DocumentType } from "@shared/schema";
import { z } from "zod";
import { sanitizeString, sanitizeObject, validateParams, idParamsSchema, traderIdParamsSchema, zodUUID } from "../validation";
import { uploadFromDisk, deleteObject, UploadValidationError } from "../objectStorage";
import { parseDocument, isDocumentExpiringSoon, isDocumentExpired } from "../services/documentParser";

const KEY_FORMAT = /^[a-z0-9_]{1,100}$/;

/**
 * Validates a document type key for a new upload. Allowed cases:
 *  - Active global catalogue key
 *  - Custom key already used by an existing document for this trader
 *  - Brand-new custom key that matches the format and does not collide with an
 *    archived global key
 * Rejects: archived global keys, keys with invalid format, empty.
 */
async function validateDocumentTypeKey(
  documentType: string,
  traderId: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!documentType || !KEY_FORMAT.test(documentType)) {
    return { ok: false, reason: "Document type key must be lowercase letters, numbers and underscores (max 100 chars)" };
  }
  const def = await storage.getDocumentTypeDefinitionByKey(documentType);
  if (def) {
    if (!def.active) {
      return { ok: false, reason: `Document type "${documentType}" has been archived and can no longer be uploaded` };
    }
    return { ok: true };
  }
  // Not in the global catalogue — must be an explicitly registered per-trader custom key.
  const custom = await storage.getTraderCustomDocumentCategoryByKey(traderId, documentType);
  if (custom) return { ok: true };
  return { ok: false, reason: `Document type "${documentType}" is not registered. Add it as a custom category before uploading.` };
}
import { isTraderRole, denyAccess, logActivity, documentConfirmSchema, upload, uploadSemaphoreMiddleware } from "./shared";
import { logSecurityEventFromRequest } from "../security-audit";

export function registerDocumentRoutes(app: Express): void {
  app.get("/api/documents/types", requiresAuth, async (_req, res) => {
    try {
      const defs = await storage.getActiveDocumentTypeDefinitions();
      res.json(defs.map(d => d.key));
    } catch (error) {
      console.error("Error fetching document types:", error);
      res.json(DOCUMENT_TYPES);
    }
  });

  app.get("/api/documents/pending", requireStaff, async (_req, res) => {
    try {
      const documents = await storage.getAllPendingDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching pending documents:", error);
      res.status(500).json({ error: "Failed to fetch pending documents" });
    }
  });

  app.get("/api/documents/expired", requireStaff, async (_req, res) => {
    try {
      const documents = await storage.getAllExpiredDocuments();
      res.json(documents);
    } catch (error) {
      console.error("Error fetching expired documents:", error);
      res.status(500).json({ error: "Failed to fetch expired documents" });
    }
  });

  app.get("/api/documents/stats", requireStaff, async (_req, res) => {
    try {
      const stats = await storage.getDocumentStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching document stats:", error);
      res.status(500).json({ error: "Failed to fetch document stats" });
    }
  });

  app.get("/api/documents/compliance-map", requireStaff, async (_req, res) => {
    try {
      const map = await storage.getComplianceMap();
      res.json(map);
    } catch (error) {
      console.error("Error fetching compliance map:", error);
      res.status(500).json({ error: "Failed to fetch compliance map" });
    }
  });

  app.get("/api/documents/trader/:traderId", requiresAuth, validateParams(traderIdParamsSchema), enforceTraderScope(), async (req, res) => {
    try {
      const documents = await storage.getDocumentsByTraderId(req.params.traderId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching trader documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.get("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);
      res.json(document);
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  app.post("/api/documents/upload", requiresAuth, uploadLimiter, uploadSemaphoreMiddleware, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const uploadDocSchema = z.object({
        traderId: zodUUID,
        documentType: z.string().min(1).max(100).regex(/^[a-z0-9_]+$/, "Document type must contain only lowercase letters, numbers, and underscores"),
        expiryDate: z.string().max(50).optional(),
      });
      const parseResult = uploadDocSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: "Invalid upload data", details: parseResult.error.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
      }
      const { traderId, documentType, expiryDate } = parseResult.data;

      const typeCheck = await validateDocumentTypeKey(documentType, traderId);
      if (!typeCheck.ok) {
        return res.status(400).json({ error: typeCheck.reason });
      }
      
      if (isTraderRole(req) && traderId !== req.session.user!.entityId) {
        return denyAccess(res);
      }

      const trader = await storage.getTraderById(traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }

      const userRole = req.session.user?.role;
      const isStaffUpload = userRole === 'organiser' || userRole === 'market_manager';
      const fallbackStaffLabel = userRole === 'organiser' ? 'Organiser' : 'Market Manager';
      const uploaderName = isStaffUpload
        ? (req.session.user?.name || fallbackStaffLabel)
        : trader.businessName;
      const uploaderUserId = req.session.user?.entityId;

      const fileUrl = await uploadFromDisk(req.file.path!, req.file.originalname, req.file.mimetype);
      const fileName = req.file.originalname;

      const document = await storage.createDocument({
        traderId,
        documentType,
        fileName,
        fileUrl,
        expiryDate: expiryDate || undefined,
        status: 'pending',
        uploadedByUserId: uploaderUserId,
        uploadedByName: uploaderName,
      });

      const docLabel = documentType.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
      const actorType = isStaffUpload ? 'staff' : 'trader';
      const notificationContent = isStaffUpload
        ? `${uploaderName} uploaded a new ${documentType.replace(/_/g, ' ')} for ${trader.businessName} — awaiting review.`
        : `${uploaderName} has uploaded a new ${documentType.replace(/_/g, ' ')} document for ${trader.businessName} for review.`;

      await storage.createOrganiserNotification({
        type: 'document',
        title: 'New Document Uploaded',
        content: notificationContent,
        traderId,
        traderName: trader.businessName,
        relatedId: document.id
      });

      await logActivity({
        actionType: 'document_uploaded',
        description: `${uploaderName} uploaded ${docLabel} document for ${trader.businessName}`,
        actorType,
        actorName: uploaderName,
        targetType: 'document',
        targetId: document.id,
        targetName: docLabel,
      });

      io.to(`trader_${traderId}`).to('staff').emit('document:created', { traderId, documentId: document.id, alsoInvalidate: ['notifications:organiser'] });

      res.status(201).json(document);
    } catch (error) {
      if (error instanceof UploadValidationError) {
        return res.status(400).json({ error: error.message });
      }
      console.error("Error uploading document:", error);
      res.status(500).json({ error: "Failed to upload document" });
    }
  });

  app.post("/api/documents", requiresAuth, async (req, res) => {
    try {
      const validatedData = sanitizeObject(insertComplianceDocumentSchema.parse(req.body));
      
      if (validatedData.fileUrl && !validatedData.fileUrl.startsWith('/objects/')) {
        return res.status(400).json({ error: "Invalid fileUrl: must reference an internal /objects/ path" });
      }
      
      if (isTraderRole(req) && validatedData.traderId !== req.session.user!.entityId) return denyAccess(res);

      const typeCheck = await validateDocumentTypeKey(validatedData.documentType, validatedData.traderId);
      if (!typeCheck.ok) {
        return res.status(400).json({ error: typeCheck.reason });
      }

      const trader = await storage.getTraderById(validatedData.traderId);
      if (!trader) {
        return res.status(404).json({ error: "Trader not found" });
      }
      
      const userRole = req.session.user?.role;
      const isStaffUpload = userRole === 'organiser' || userRole === 'market_manager';
      const fallbackStaffLabel = userRole === 'organiser' ? 'Organiser' : 'Market Manager';
      const uploaderName = isStaffUpload
        ? (req.session.user?.name || fallbackStaffLabel)
        : trader.businessName;
      const uploaderUserId = req.session.user?.entityId;

      const document = await storage.createDocument({
        ...validatedData,
        status: 'pending',
        uploadedByUserId: uploaderUserId,
        uploadedByName: uploaderName,
      });
      
      const notificationContent = isStaffUpload
        ? `${uploaderName} uploaded a new ${validatedData.documentType.replace(/_/g, ' ')} for ${trader.businessName} — awaiting review.`
        : `${trader.businessName} has uploaded a new ${validatedData.documentType.replace(/_/g, ' ')} document for review.`;
      await storage.createOrganiserNotification({
        type: 'document',
        title: 'New Document Uploaded',
        content: notificationContent,
        traderId: validatedData.traderId,
        traderName: trader.businessName,
        relatedId: document.id
      });
      
      res.status(201).json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(400).json({ error: "Invalid document data" });
    }
  });

  app.patch("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      if (isTraderRole(req)) {
        const existing = await storage.getDocumentById(req.params.id);
        if (!existing || existing.traderId !== req.session.user!.entityId) return denyAccess(res);
      }
      const validatedData = sanitizeObject(insertComplianceDocumentSchema.partial().parse(req.body));
      // Audit fields must never be set via PATCH — they are only written by the
      // upload and review routes. Strip for all callers (trader and staff).
      delete (validatedData as any).uploadedByUserId;
      delete (validatedData as any).uploadedByName;
      delete (validatedData as any).reviewedByUserId;
      delete (validatedData as any).reviewedByName;
      if (isTraderRole(req)) {
        delete (validatedData as any).traderId;
        delete (validatedData as any).status;
        delete (validatedData as any).reviewNotes;
      }
      const document = await storage.updateDocument(req.params.id, validatedData);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      res.json(document);
    } catch (error: any) {
      console.error("Error updating document:", error);
      if (error.name === "ZodError") return res.status(400).json({ error: "Invalid data", details: error.errors });
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  app.delete("/api/documents/:id", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const existingDoc = await storage.getDocumentById(req.params.id);
      if (!existingDoc) {
        return res.status(404).json({ error: "Document not found" });
      }
      if (isTraderRole(req) && existingDoc.traderId !== req.session.user!.entityId) return denyAccess(res);
      
      if (existingDoc.fileUrl?.startsWith("/objects/")) {
        try { await deleteObject(existingDoc.fileUrl); } catch (e) { /* ignore - DB cleanup still proceeds */ }
      }
      const success = await storage.deleteDocument(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Document not found" });
      }
      logSecurityEventFromRequest(req, "document_deleted", `Compliance document ${req.params.id} deleted`, "compliance_document", req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  app.post("/api/documents/:id/review", requireStaff, validateParams(idParamsSchema), async (req, res) => {
    try {
      const reviewSchema = z.object({
        status: z.enum(['approved', 'rejected']),
        reviewNotes: z.string().max(5000).optional(),
      });
      const { status, reviewNotes: rawReviewNotes } = reviewSchema.parse(req.body);
      const reviewNotes = rawReviewNotes ? sanitizeString(rawReviewNotes) : undefined;
      
      if (status === 'rejected' && (!reviewNotes || !reviewNotes.trim())) {
        return res.status(400).json({ error: "Review notes are required when rejecting a document" });
      }
      
      const existingDoc = await storage.getDocumentById(req.params.id);
      if (!existingDoc) {
        return res.status(404).json({ error: "Document not found" });
      }
      
      if (status === 'approved' && existingDoc.expiryDate && isDocumentExpired(existingDoc.expiryDate)) {
        return res.status(400).json({ error: "Cannot approve an expired document. The trader must upload a new, valid document before it can be approved." });
      }
      
      const reviewerId = req.session.user?.entityId;
      const reviewerName = req.session.user?.name || (req.session.user?.role === 'organiser' ? 'Organiser' : 'Market Manager');
      const reviewer = reviewerId ? { id: reviewerId, name: reviewerName } : undefined;
      const document = await storage.reviewDocument(req.params.id, status, reviewNotes, reviewer);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }
      
      const docTypeName = document.documentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      await storage.createTraderNotification({
        traderId: document.traderId,
        type: status === 'approved' ? 'document_approved' : 'document_rejected',
        title: status === 'approved' ? `Document Approved` : `Document Needs Attention`,
        content: status === 'approved' 
          ? `Your ${docTypeName} document has been approved.`
          : `Your ${docTypeName} document was not approved. ${reviewNotes || 'Please check the feedback and resubmit.'}`,
        relatedId: document.id,
        isRead: false
      });
      
      io.to(`trader_${document.traderId}`).to('staff').emit('document:reviewed', { traderId: document.traderId, documentId: document.id, status, alsoInvalidate: ['notifications:trader'] });
      
      const traderForLog = await storage.getTraderById(document.traderId);
      await logActivity({
        actionType: status === 'approved' ? 'document_approved' : 'document_rejected',
        description: `${docTypeName} document ${status} for "${traderForLog?.businessName || 'Unknown'}"`,
        targetType: 'document',
        targetId: document.id,
        targetName: traderForLog?.businessName || undefined,
      });
      
      res.json(document);
    } catch (error) {
      console.error("Error reviewing document:", error);
      res.status(500).json({ error: "Failed to review document" });
    }
  });

  app.post("/api/documents/:id/parse", requiresAuth, validateParams(idParamsSchema), expensiveOpLimiter, async (req, res) => {
    try {
      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);

      await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "processing",
      });

      const extractedData = await parseDocument(
        document.documentType as DocumentType,
        document.fileUrl
      );

      const updatedDoc = await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "completed",
        ...extractedData,
      });

      res.json(updatedDoc);
    } catch (error) {
      console.error("Error parsing document:", error);
      await storage.updateDocument(req.params.id, {
        aiExtractionStatus: "failed",
        aiExtractionError: error instanceof Error ? error.message : "Unknown error",
      });
      res.status(500).json({ error: "Failed to parse document" });
    }
  });

  app.post("/api/documents/:id/confirm", requiresAuth, validateParams(idParamsSchema), async (req, res) => {
    try {
      const validationResult = documentConfirmSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: "Invalid request data", 
          details: validationResult.error.format() 
        });
      }

      const extractedData = validationResult.data;

      const document = await storage.getDocumentById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (isTraderRole(req) && document.traderId !== req.session.user!.entityId) return denyAccess(res);

      const alertResetFields = extractedData.expiryDate !== undefined ? {
        alert30DaySent: false,
        alert7DaySent: false,
        alertExpiredSent: false,
      } : {};
      
      const updatedDoc = await storage.updateDocument(req.params.id, {
        confirmedByTrader: true,
        confirmedAt: new Date(),
        ...extractedData,
        ...alertResetFields,
      } as any);

      io.to(`trader_${document.traderId}`).to('staff').emit('document:updated', { traderId: document.traderId, documentId: req.params.id, alsoInvalidate: ['notifications:organiser'] });

      res.json(updatedDoc);
    } catch (error) {
      console.error("Error confirming document:", error);
      res.status(500).json({ error: "Failed to confirm document" });
    }
  });

  app.get("/api/documents/expiring", requireStaff, async (_req, res) => {
    try {
      const expiringDocuments = await storage.getExpiringDocuments(30);

      const byTrader = new Map<string, typeof expiringDocuments>();
      for (const doc of expiringDocuments) {
        if (!byTrader.has(doc.traderId)) {
          byTrader.set(doc.traderId, []);
        }
        byTrader.get(doc.traderId)!.push(doc);
      }

      res.json({
        documents: expiringDocuments,
        byTrader: Object.fromEntries(byTrader),
        count: expiringDocuments.length,
      });
    } catch (error) {
      console.error("Error fetching expiring documents:", error);
      res.status(500).json({ error: "Failed to fetch expiring documents" });
    }
  });

  app.get("/api/documents/pending-confirmation", requireStaff, async (_req, res) => {
    try {
      const allDocuments = await storage.getAllComplianceDocuments();
      const pendingConfirmation = allDocuments.filter(
        (doc) => doc.aiExtractionStatus === "completed" && !doc.confirmedByTrader
      );
      res.json(pendingConfirmation);
    } catch (error) {
      console.error("Error fetching documents pending confirmation:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents/send-expiry-alerts", requireStaff, expensiveOpLimiter, async (_req, res) => {
    try {
      const expiringDocuments = await storage.getExpiringDocuments(30);

      const notifications: Array<{ traderId: string; type: string; documentType: string; expiryDate: string }> = [];

      for (const doc of expiringDocuments) {
        const trader = await storage.getTraderById(doc.traderId);
        if (trader && doc.expiryDate) {
          const daysUntilExpiry = Math.floor(
            (new Date(doc.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );
          
          await storage.createOrganiserNotification({
            type: "document",
            title: `Document Expiring Soon: ${trader.businessName}`,
            content: `${doc.documentType} for ${trader.businessName} expires in ${daysUntilExpiry} days (${doc.expiryDate})`,
            traderId: doc.traderId,
            traderName: trader.businessName,
            relatedId: doc.id,
          });

          notifications.push({
            traderId: doc.traderId,
            type: "expiring",
            documentType: doc.documentType,
            expiryDate: doc.expiryDate,
          });
        }
      }

      res.json({
        message: `Sent ${notifications.length} expiry alerts`,
        notifications,
      });
    } catch (error) {
      console.error("Error sending expiry alerts:", error);
      res.status(500).json({ error: "Failed to send expiry alerts" });
    }
  });
}
