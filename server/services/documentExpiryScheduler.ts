import { storage } from "../storage";
import { io } from "../index";
import { log } from "../index";

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

function getDocLabel(docType: string): string {
  return DOCUMENT_TYPE_LABELS[docType] || docType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getDaysUntilExpiry(expiryDate: string): number {
  const expiry = new Date(expiryDate);
  const now = new Date();
  expiry.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  return Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function isExpired(expiryDate: string): boolean {
  return getDaysUntilExpiry(expiryDate) <= 0;
}

export async function checkDocumentExpiry(): Promise<void> {
  try {
    log("Running daily document expiry check...", "scheduler");
    const allDocuments = await storage.getAllComplianceDocuments();
    let alertsSent = 0;

    const byTraderType: Record<string, typeof allDocuments> = {};
    for (const doc of allDocuments) {
      const key = `${doc.traderId}::${doc.documentType}`;
      if (!byTraderType[key]) byTraderType[key] = [];
      byTraderType[key].push(doc);
    }

    const typeHasValidApproved = (docs: typeof allDocuments): boolean => {
      return docs.some(d => d.status === 'approved' && (!d.expiryDate || !isExpired(d.expiryDate)));
    };

    for (const doc of allDocuments) {
      if (!doc.expiryDate) continue;

      const daysLeft = getDaysUntilExpiry(doc.expiryDate);
      const trader = await storage.getTraderById(doc.traderId);
      if (!trader) continue;

      const key = `${doc.traderId}::${doc.documentType}`;
      const typeDocs = byTraderType[key] || [];

      if (daysLeft <= 0 && !doc.alertExpiredSent) {
        await storage.updateDocument(doc.id, {
          status: 'expired',
          alertExpiredSent: true,
        } as any);

        if (!typeHasValidApproved(typeDocs)) {
          const docLabel = getDocLabel(doc.documentType);
          await storage.createTraderNotification({
            traderId: doc.traderId,
            type: 'document_rejected',
            title: `Document Expired: ${docLabel}`,
            content: `Your ${docLabel} has expired (${doc.expiryDate}). Please upload a new document to continue trading.`,
            relatedId: doc.id,
            isRead: false,
          });

          await storage.createOrganiserNotification({
            type: 'document',
            title: `Document Expired: ${trader.businessName}`,
            content: `${docLabel} for ${trader.businessName} has expired (${doc.expiryDate}). This trader cannot be booked until a valid document is uploaded.`,
            traderId: doc.traderId,
            traderName: trader.businessName,
            relatedId: doc.id,
          });

          io.to(`trader_${doc.traderId}`).emit('notifications:updated', { type: 'trader', traderId: doc.traderId });
          io.to('staff').emit('notifications:updated', { type: 'organiser' });
          alertsSent++;
        }
      } else if (daysLeft <= 7 && daysLeft > 0 && !doc.alert7DaySent) {
        await storage.updateDocument(doc.id, {
          alert7DaySent: true,
        } as any);

        if (!typeHasValidApproved(typeDocs.filter(d => d.id !== doc.id))) {
          const docLabel = getDocLabel(doc.documentType);
          await storage.createTraderNotification({
            traderId: doc.traderId,
            type: 'system',
            title: `Urgent: ${docLabel} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`,
            content: `Your ${docLabel} expires on ${doc.expiryDate}. Please upload a renewed document as soon as possible to avoid disruption.`,
            relatedId: doc.id,
            isRead: false,
          });

          await storage.createOrganiserNotification({
            type: 'document',
            title: `Urgent: Document Expiring - ${trader.businessName}`,
            content: `${docLabel} for ${trader.businessName} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${doc.expiryDate}).`,
            traderId: doc.traderId,
            traderName: trader.businessName,
            relatedId: doc.id,
          });

          io.to(`trader_${doc.traderId}`).emit('notifications:updated', { type: 'trader', traderId: doc.traderId });
          io.to('staff').emit('notifications:updated', { type: 'organiser' });
          alertsSent++;
        }
      } else if (daysLeft <= 30 && daysLeft > 7 && !doc.alert30DaySent) {
        await storage.updateDocument(doc.id, {
          alert30DaySent: true,
        } as any);

        if (!typeHasValidApproved(typeDocs.filter(d => d.id !== doc.id))) {
          const docLabel = getDocLabel(doc.documentType);
          await storage.createTraderNotification({
            traderId: doc.traderId,
            type: 'system',
            title: `${docLabel} expiring soon`,
            content: `Your ${docLabel} expires in ${daysLeft} days (${doc.expiryDate}). Please arrange a renewal.`,
            relatedId: doc.id,
            isRead: false,
          });

          await storage.createOrganiserNotification({
            type: 'document',
            title: `Document Expiring Soon: ${trader.businessName}`,
            content: `${docLabel} for ${trader.businessName} expires in ${daysLeft} days (${doc.expiryDate}).`,
            traderId: doc.traderId,
            traderName: trader.businessName,
            relatedId: doc.id,
          });

          io.to(`trader_${doc.traderId}`).emit('notifications:updated', { type: 'trader', traderId: doc.traderId });
          io.to('staff').emit('notifications:updated', { type: 'organiser' });
          alertsSent++;
        }
      }
    }

    log(`Document expiry check complete. ${alertsSent} alert(s) sent.`, "scheduler");
  } catch (error) {
    log(`Error during document expiry check: ${error}`, "scheduler");
  }
}

let schedulerInterval: NodeJS.Timeout | null = null;

export function startDocumentExpiryScheduler(): void {
  checkDocumentExpiry();

  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  schedulerInterval = setInterval(() => {
    checkDocumentExpiry();
  }, ONE_DAY_MS);

  log("Document expiry scheduler started (runs daily)", "scheduler");
}

export function stopDocumentExpiryScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    log("Document expiry scheduler stopped", "scheduler");
  }
}
