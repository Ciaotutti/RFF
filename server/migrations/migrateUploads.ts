import fs from "fs";
import path from "path";
import { uploadBuffer } from "../objectStorage";
import { eq, like } from "drizzle-orm";
import { complianceDocuments, marketDocuments, marketCategories } from "@shared/schema";
import type * as schema from "@shared/schema";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

function sanitizeFilename(name: string): string {
  const basename = path.basename(name);
  if (basename.includes('..') || basename.includes('\0')) {
    throw new Error(`Unsafe filename detected: ${basename}`);
  }
  return basename;
}

function resolveAndValidatePath(baseDir: string, filename: string): string {
  const resolved = path.resolve(baseDir, filename);
  const normalizedBase = path.resolve(baseDir);
  if (!resolved.startsWith(normalizedBase + path.sep) && resolved !== normalizedBase) {
    throw new Error("Path traversal detected");
  }
  return resolved;
}

export async function migrateUploadsToObjectStorage(db: NodePgDatabase<typeof schema>) {
  const uploadsDir = path.join(process.cwd(), "uploads");
  const uploadsExist = fs.existsSync(uploadsDir);

  if (uploadsExist) {
    const compDocs = await db.select().from(complianceDocuments).where(like(complianceDocuments.fileUrl, "/uploads/%"));
    const mktDocsCheck = await db.select().from(marketDocuments).where(like(marketDocuments.fileUrl, "/uploads/%"));

    if (compDocs.length > 0 || mktDocsCheck.length > 0) {
      console.log("[migration] Found legacy /uploads/ references, migrating to Object Storage...");
      let migratedCount = 0;
      let errorCount = 0;
      for (const doc of compDocs) {
        try {
          const filename = sanitizeFilename(doc.fileUrl);
          const filePath = resolveAndValidatePath(uploadsDir, filename);
          if (!fs.existsSync(filePath)) {
            console.warn(`[migration] File not found for compliance doc ${doc.id}: ${filePath}`);
            continue;
          }
          const buffer = fs.readFileSync(filePath);
          const contentType = getContentType(filename);
          const newUrl = await uploadBuffer(buffer, filename, contentType);
          await db.update(complianceDocuments).set({ fileUrl: newUrl }).where(eq(complianceDocuments.id, doc.id));
          migratedCount++;
        } catch (err) {
          console.error(`[migration] Failed to migrate compliance doc ${doc.id}:`, err);
          errorCount++;
        }
      }

      for (const doc of mktDocsCheck) {
        try {
          const filename = sanitizeFilename(doc.fileUrl);
          const filePath = resolveAndValidatePath(uploadsDir, filename);
          if (!fs.existsSync(filePath)) {
            console.warn(`[migration] File not found for market doc ${doc.id}: ${filePath}`);
            continue;
          }
          const buffer = fs.readFileSync(filePath);
          const contentType = getContentType(filename);
          const newUrl = await uploadBuffer(buffer, filename, contentType);
          await db.update(marketDocuments).set({ fileUrl: newUrl }).where(eq(marketDocuments.id, doc.id));
          migratedCount++;
        } catch (err) {
          console.error(`[migration] Failed to migrate market doc ${doc.id}:`, err);
          errorCount++;
        }
      }

      const categories = await db.select().from(marketCategories);
      for (const cat of categories) {
        try {
          let newManualUrl: string | undefined;
          let newConductUrl: string | undefined;

          if (cat.marketManualUrl?.startsWith("/uploads/")) {
            const filename = sanitizeFilename(cat.marketManualUrl);
            const filePath = resolveAndValidatePath(uploadsDir, filename);
            if (fs.existsSync(filePath)) {
              const buffer = fs.readFileSync(filePath);
              newManualUrl = await uploadBuffer(buffer, filename, getContentType(filename));
              migratedCount++;
            }
          }
          if (cat.codeOfConductUrl?.startsWith("/uploads/")) {
            const filename = sanitizeFilename(cat.codeOfConductUrl);
            const filePath = resolveAndValidatePath(uploadsDir, filename);
            if (fs.existsSync(filePath)) {
              const buffer = fs.readFileSync(filePath);
              newConductUrl = await uploadBuffer(buffer, filename, getContentType(filename));
              migratedCount++;
            }
          }
          if (newManualUrl || newConductUrl) {
            await db.update(marketCategories).set({
              ...(newManualUrl ? { marketManualUrl: newManualUrl } : {}),
              ...(newConductUrl ? { codeOfConductUrl: newConductUrl } : {}),
            }).where(eq(marketCategories.id, cat.id));
          }
        } catch (err) {
          console.error(`[migration] Failed to migrate category ${cat.id}:`, err);
          errorCount++;
        }
      }

      console.log(`[migration] File migration complete: ${migratedCount} files migrated, ${errorCount} errors.`);
    }
  }

  const allCategories = await db.select().from(marketCategories);
  let cleanedCount = 0;
  for (const cat of allCategories) {
    const updates: Record<string, null> = {};
    if (cat.marketManualUrl && cat.marketManualUrl.startsWith("/uploads/")) {
      updates.marketManualUrl = null;
      updates.marketManualFileName = null;
    }
    if (cat.codeOfConductUrl && cat.codeOfConductUrl.startsWith("/uploads/")) {
      updates.codeOfConductUrl = null;
      updates.codeOfConductFileName = null;
    }
    if (cat.floorplanUrl && cat.floorplanUrl.startsWith("/uploads/")) {
      updates.floorplanUrl = null;
      updates.floorplanFileName = null;
    }
    if (Object.keys(updates).length > 0) {
      await db.update(marketCategories).set(updates).where(eq(marketCategories.id, cat.id));
      cleanedCount++;
      console.log(`[migration] Cleared stale document URLs for category "${cat.name}" (${cat.id})`);
    }
  }
  if (cleanedCount > 0) {
    console.log(`[migration] Cleaned up stale document URLs in ${cleanedCount} market categories.`);
  }
}

function getContentType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const mimeTypes: Record<string, string> = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".doc": "application/msword",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  return mimeTypes[ext] || "application/octet-stream";
}
