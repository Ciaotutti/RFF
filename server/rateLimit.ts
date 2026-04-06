import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";
import { sanitizeLogValue } from "./utils/sanitizeLog";

function logRateLimit(message: string) {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [rate-limit] ${message}`);
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function logViolation(req: Request, limiterName: string) {
  const ip = sanitizeLogValue(getClientIp(req));
  const userId = sanitizeLogValue(req.session?.user?.entityId || "anonymous");
  const role = sanitizeLogValue(req.session?.user?.role || "unauthenticated");
  logRateLimit(
    `Rate limit exceeded [${limiterName}]: IP=${ip} user=${userId} role=${role} ${req.method} ${sanitizeLogValue(req.path)}`
  );
}

function rateLimitHandler(limiterName: string) {
  return (req: Request, res: Response) => {
    logViolation(req, limiterName);
    res.status(429).json({
      error: "Too many requests. Please slow down and try again later.",
      retryAfter: res.getHeader("Retry-After"),
    });
  };
}

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => getClientIp(req),
  handler: rateLimitHandler("general"),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const ip = getClientIp(req);
    const email =
      req.body?.email || req.session?.user?.email || "";
    return `${ip}:${email}`;
  },
  handler: (req: Request, res: Response) => {
    logViolation(req, "auth");
    const retryAfter = res.getHeader("Retry-After");
    res.status(429).json({
      error:
        "Too many authentication attempts. Please wait before trying again.",
      retryAfter,
    });
  },
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const userId = req.session?.user?.entityId;
    if (userId) return `user:${userId}`;
    return getClientIp(req);
  },
  handler: rateLimitHandler("upload"),
});

export const expensiveOpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const userId = req.session?.user?.entityId;
    if (userId) return `user:${userId}`;
    return getClientIp(req);
  },
  handler: rateLimitHandler("expensive"),
});

export const inviteTokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => getClientIp(req),
  handler: rateLimitHandler("invite-token"),
});

export const applicationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => getClientIp(req),
  handler: rateLimitHandler("application"),
});

export const fileServingLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const userId = req.session?.user?.entityId;
    if (userId) return `file:${userId}`;
    return getClientIp(req);
  },
  handler: rateLimitHandler("file-serving"),
});

export const reauthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    const ip = getClientIp(req);
    const email = req.session?.user?.email || "";
    return `reauth:${ip}:${email}`;
  },
  handler: (req: Request, res: Response) => {
    logViolation(req, "reauth");
    const retryAfter = res.getHeader("Retry-After");
    const retryMinutes = retryAfter
      ? Math.ceil(Number(retryAfter) / 60)
      : 15;
    res.status(429).json({
      error: `Too many failed attempts. Please try again in ${retryMinutes} minute(s).`,
      retryAfter,
    });
  },
});
