import type { Request, Response, NextFunction } from "express";
import { pool } from "./db";
import type { InsertSecurityAuditLog } from "@shared/schema";

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

export async function logSecurityEvent(event: InsertSecurityAuditLog): Promise<void> {
  try {
    const client = await pool.connect();
    try {
      await client.query(
        `INSERT INTO "security_audit_logs" ("event_type", "user_id", "user_role", "ip_address", "details", "resource_type", "resource_id")
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          event.eventType,
          event.userId || null,
          event.userRole || null,
          event.ipAddress || null,
          event.details || null,
          event.resourceType || null,
          event.resourceId || null,
        ]
      );
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("[security-audit] Failed to write audit log:", String(err));
  }
}

export function logSecurityEventFromRequest(
  req: Request,
  eventType: string,
  details?: string,
  resourceType?: string,
  resourceId?: string
): void {
  logSecurityEvent({
    eventType,
    userId: req.session?.user?.entityId || null,
    userRole: req.session?.user?.role || null,
    ipAddress: getClientIp(req),
    details: details || null,
    resourceType: resourceType || null,
    resourceId: resourceId || null,
  });
}

export function securityAuditMiddleware(req: Request, res: Response, next: NextFunction) {
  res.on("finish", () => {
    if (res.statusCode === 403) {
      logSecurityEvent({
        eventType: "permission_denied",
        userId: req.session?.user?.entityId || null,
        userRole: req.session?.user?.role || null,
        ipAddress: getClientIp(req),
        details: `${req.method} ${req.path}`,
        resourceType: null,
        resourceId: null,
      });
    }

    if (res.statusCode === 429) {
      logSecurityEvent({
        eventType: "rate_limit_exceeded",
        userId: req.session?.user?.entityId || null,
        userRole: req.session?.user?.role || null,
        ipAddress: getClientIp(req),
        details: `${req.method} ${req.path}`,
        resourceType: null,
        resourceId: null,
      });
    }
  });
  next();
}

export async function ensureSecurityAuditTable(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS "security_audit_logs" (
        "id" varchar PRIMARY KEY DEFAULT gen_random_uuid(),
        "event_type" text NOT NULL,
        "user_id" text,
        "user_role" text,
        "ip_address" text,
        "details" text,
        "resource_type" text,
        "resource_id" text,
        "created_at" timestamp NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS "security_audit_logs_event_type_idx" ON "security_audit_logs" ("event_type");
      CREATE INDEX IF NOT EXISTS "security_audit_logs_created_at_idx" ON "security_audit_logs" ("created_at");
      CREATE INDEX IF NOT EXISTS "security_audit_logs_user_id_idx" ON "security_audit_logs" ("user_id");
    `);
  } finally {
    client.release();
  }
}
