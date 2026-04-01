import { randomUUID } from "crypto";
import path from "path";
import { objectStorageClient } from "./replit_integrations/object_storage";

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
  const ext = path.extname(originalName).toLowerCase();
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

export async function downloadToBuffer(objectPath: string): Promise<{ buffer: Buffer; contentType: string }> {
  const file = await getFile(objectPath);
  const [metadata] = await file.getMetadata();
  const [contents] = await file.download();
  return {
    buffer: contents,
    contentType: (metadata.contentType as string) || "application/octet-stream",
  };
}

export async function streamToResponse(objectPath: string, res: import("express").Response): Promise<void> {
  const file = await getFile(objectPath);
  const [metadata] = await file.getMetadata();

  res.set({
    "Content-Type": (metadata.contentType as string) || "application/octet-stream",
    "Content-Length": String(metadata.size),
    "Cache-Control": "private, max-age=3600",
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
