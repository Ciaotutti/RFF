import { randomUUID } from "crypto";
import path from "path";
import fs from "fs";
import { fileTypeFromBuffer } from "file-type";
import { objectStorageClient } from "./replit_integrations/object_storage";

export class UploadValidationError extends Error {
  public statusCode = 400;
  constructor(message: string) {
    super(message);
    this.name = "UploadValidationError";
  }
}

const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

function getPrivateObjectDir(): string {
  const dir = process.env.PRIVATE_OBJECT_DIR || "";
  if (!dir) {
    throw new Error("PRIVATE_OBJECT_DIR not set.");
  }
  return dir;
}

function parseObjectPath(p: string): { bucketName: string; objectName: string } {
  if (!p.startsWith("/")) p = `/${p}`;
  const parts = p.split("/");
  if (parts.length < 3) throw new Error("Invalid path");
  return { bucketName: parts[1], objectName: parts.slice(2).join("/") };
}

export async function uploadBuffer(
  buffer: Buffer,
  originalName: string,
  contentType: string,
): Promise<string> {
  const detected = await fileTypeFromBuffer(buffer);
  if (!detected) {
    throw new UploadValidationError("Unable to verify file content type from file signature");
  }
  const MIME_EQUIVALENCES: Record<string, string[]> = {
    "application/x-cfb": ["application/msword"],
  };
  const detectedMime = detected.mime;
  const equivalentMimes = MIME_EQUIVALENCES[detectedMime] || [];
  const effectiveDetectedMimes = [detectedMime, ...equivalentMimes];
  if (!effectiveDetectedMimes.some(m => ALLOWED_UPLOAD_MIME_TYPES.includes(m))) {
    throw new UploadValidationError(`File content type '${detectedMime}' is not allowed`);
  }
  if (detectedMime !== contentType && !equivalentMimes.includes(contentType)) {
    throw new UploadValidationError(`File content does not match claimed MIME type. Detected: ${detectedMime}, claimed: ${contentType}`);
  }

  const ALLOWED_EXTENSIONS: Record<string, string[]> = {
    ".pdf": ["application/pdf"],
    ".jpg": ["image/jpeg"],
    ".jpeg": ["image/jpeg"],
    ".png": ["image/png"],
    ".doc": ["application/msword", "application/x-cfb"],
    ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ".xlsx": ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  };

  const ext = path.extname(originalName).toLowerCase();
  const allowedMimesForExt = ALLOWED_EXTENSIONS[ext];
  if (!allowedMimesForExt) {
    throw new UploadValidationError(`File extension '${ext}' is not allowed`);
  }
  if (!allowedMimesForExt.includes(detectedMime) && !equivalentMimes.some(m => allowedMimesForExt.includes(m))) {
    throw new UploadValidationError(`File extension '${ext}' does not match detected content type '${detectedMime}'`);
  }

  const objectId = `${randomUUID()}${ext}`;
  const privateDir = getPrivateObjectDir();
  const fullPath = `${privateDir}/uploads/${objectId}`;

  const { bucketName, objectName } = parseObjectPath(fullPath);
  const bucket = objectStorageClient.bucket(bucketName);
  const file = bucket.file(objectName);

  await file.save(buffer, {
    contentType,
    resumable: false,
  });

  const storedPath = `/objects/uploads/${objectId}`;
  const exists = await objectExists(storedPath);
  if (!exists) {
    console.error(`[objectStorage] Post-upload verification failed: file not found at ${storedPath}`);
    throw new Error("Upload verification failed: file was not stored successfully");
  }

  return storedPath;
}

export async function uploadFromDisk(
  filePath: string,
  originalName: string,
  contentType: string,
): Promise<string> {
  const buffer = fs.readFileSync(filePath);
  try {
    return await uploadBuffer(buffer, originalName, contentType);
  } finally {
    fs.unlink(filePath, () => {});
  }
}

export async function downloadToBuffer(objectPath: string): Promise<{ buffer: Buffer; contentType: string }> {
  const file = await getFile(objectPath);
  const [metadata] = await file.getMetadata();
  const [contents] = await file.download();
  return {
    buffer: contents,
    contentType: (metadata.contentType as string) || "application/octet-stream",
  };
}

export async function streamToResponse(objectPath: string, res: import("express").Response, inline = false): Promise<void> {
  const file = await getFile(objectPath);
  const [metadata] = await file.getMetadata();

  const rawFileName = objectPath.split("/").pop() || "download";
  const fileName = rawFileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const disposition = inline ? `inline; filename="${fileName}"` : `attachment; filename="${fileName}"`;
  res.set({
    "Content-Type": (metadata.contentType as string) || "application/octet-stream",
    "Content-Length": String(metadata.size),
    "Cache-Control": "private, max-age=3600",
    "Content-Disposition": disposition,
  });

  const stream = file.createReadStream();
  stream.on("error", (err) => {
    console.error("Stream error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Error streaming file" });
    }
  });
  stream.pipe(res);
}

export async function deleteObject(objectPath: string): Promise<void> {
  try {
    const file = await getFile(objectPath);
    await file.delete();
  } catch (err: any) {
    if (err?.code === 404) return;
    throw err;
  }
}

export async function objectExists(objectPath: string): Promise<boolean> {
  try {
    const file = await getFile(objectPath);
    const [exists] = await file.exists();
    return exists;
  } catch {
    return false;
  }
}

async function getFile(objectPath: string) {
  if (!objectPath.startsWith("/objects/")) {
    throw new Error(`Invalid object path: ${objectPath}`);
  }
  const entityId = objectPath.slice("/objects/".length);
  let entityDir = getPrivateObjectDir();
  if (!entityDir.endsWith("/")) entityDir += "/";
  const fullPath = `${entityDir}${entityId}`;
  const { bucketName, objectName } = parseObjectPath(fullPath);
  const bucket = objectStorageClient.bucket(bucketName);
  return bucket.file(objectName);
}
