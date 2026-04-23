import { validateEnv } from "./env";
validateEnv();

import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { setupAuth, requiresAuth, sessionMiddleware, getSessionTableReady, stopTokenPruneInterval } from "./auth";
import { generalLimiter, fileServingLimiter } from "./rateLimit";
import { rlsMiddleware, getRlsDb } from "./rls";
import { securityAuditMiddleware, ensureSecurityAuditTable } from "./security-audit";
import { sanitizeLogValue } from "./utils/sanitizeLog";
import { registerRlsProvider, getPoolStats } from "./db";
import { cache } from "./cache";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { randomBytes } from "crypto";
import { promisify } from "util";

const randomBytesAsync = promisify(randomBytes);
import { storage } from "./storage";
import { runTokenHashMigration } from "./migrations/hashTokens";
import { migrateUploadsToObjectStorage } from "./migrations/migrateUploads";
import { migrateWifiPasswordsToEncrypted } from "./migrations/encryptWifiPasswords";
import { backfillCheckInDates } from "./migrations/backfillCheckInDates";
import { backfillChecklistDates } from "./migrations/backfillChecklistDates";
import { cleanDuplicateCheckIns } from "./migrations/cleanDuplicateCheckIns";
import { ensurePlannerTables } from "./migrations/add-planner-tables";
import { ensureDocumentReviewFields } from "./migrations/add-document-review-fields";
import { db as defaultDb } from "./db";

registerRlsProvider(getRlsDb);

const app = express();
app.disable('x-powered-by');

const httpServer = createServer(app);

const MAX_CONNECTIONS_PER_USER = 3;
const userConnectionCounts = new Map<string, number>();

export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: function (origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      const allowedOrigins = process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(",").map(o => o.trim())
        : [];
      const replitSlug = process.env.REPL_SLUG;
      const replitOwner = process.env.REPL_OWNER;
      if (replitSlug && replitOwner) {
        allowedOrigins.push(`https://${replitSlug}.${replitOwner}.repl.co`);
        allowedOrigins.push(`https://${replitSlug}-00-${replitOwner}.replit.dev`);
      }
      if (process.env.NODE_ENV !== "production") {
        allowedOrigins.push("http://localhost:5000");
        allowedOrigins.push("http://0.0.0.0:5000");
      }
      if (allowedOrigins.length > 0 && allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 20000,
  pingInterval: 25000,
});

io.use((socket, next) => {
  const req = socket.request as any;
  const res = { end: () => {} } as any;
  sessionMiddleware(req, res, () => {
    if (req.session?.user) {
      socket.data.user = req.session.user;
      next();
    } else {
      next(new Error("Unauthorized"));
    }
  });
});

const SOCKET_EVENT_LIMIT = 20;
const SOCKET_EVENT_WINDOW_MS = 10_000;

io.on("connection", (socket) => {
  const user = socket.data.user;
  const role = user.role;
  const entityId = user.entityId;
  const userKey = `${role}:${entityId}`;

  const currentCount = userConnectionCounts.get(userKey) || 0;
  if (currentCount >= MAX_CONNECTIONS_PER_USER) {
    log(`Connection limit reached for ${userKey} (${currentCount}/${MAX_CONNECTIONS_PER_USER}), rejecting`, "socket.io");
    socket.disconnect(true);
    return;
  }
  userConnectionCounts.set(userKey, currentCount + 1);

  let eventTimestamps: number[] = [];
  const checkEventRate = (): boolean => {
    const now = Date.now();
    eventTimestamps = eventTimestamps.filter(t => now - t < SOCKET_EVENT_WINDOW_MS);
    if (eventTimestamps.length >= SOCKET_EVENT_LIMIT) {
      log(`Event rate limit exceeded for ${userKey}, disconnecting socket ${socket.id}`, "socket.io");
      socket.emit("error", { message: "Rate limit exceeded" });
      socket.disconnect(true);
      return false;
    }
    eventTimestamps.push(now);
    return true;
  };

  if (role === 'trader') {
    socket.join(`trader_${entityId}`);
  } else {
    socket.join('staff');
  }

  socket.onAny(() => {
    checkEventRate();
  });

  socket.on("join:market", (marketId: string) => {
    if (eventTimestamps.length >= SOCKET_EVENT_LIMIT) return;
    if (role !== 'trader' && typeof marketId === 'string' && marketId.length > 0 && marketId.length <= 100) {
      const currentMarketRooms = Array.from(socket.rooms).filter(r => r.startsWith('market_'));
      for (const room of currentMarketRooms) {
        socket.leave(room);
      }
      socket.join(`market_${marketId}`);
      log(`Socket ${socket.id} joined market_${marketId}`, "socket.io");
    }
  });

  socket.on("leave:market", (marketId: string) => {
    if (eventTimestamps.length >= SOCKET_EVENT_LIMIT) return;
    if (typeof marketId === 'string') {
      socket.leave(`market_${marketId}`);
      log(`Socket ${socket.id} left market_${marketId}`, "socket.io");
    }
  });

  log(`Client connected: ${socket.id} (${role}, ${entityId}) [${currentCount + 1}/${MAX_CONNECTIONS_PER_USER}]`, "socket.io");
  
  socket.on("disconnect", () => {
    const count = userConnectionCounts.get(userKey) || 1;
    if (count <= 1) {
      userConnectionCounts.delete(userKey);
    } else {
      userConnectionCounts.set(userKey, count - 1);
    }
    log(`Client disconnected: ${socket.id}`, "socket.io");
  });
});

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

let startupComplete = false;
const STARTUP_TIMEOUT_MS = 30_000;
setTimeout(() => {
  if (!startupComplete) {
    console.warn("[startup] Startup tasks did not complete within timeout, opening API routes");
    startupComplete = true;
  }
}, STARTUP_TIMEOUT_MS);

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    pool: getPoolStats(),
    cache: cache.getStats(),
    connections: io.engine?.clientsCount ?? 0,
    uptime: Math.floor(process.uptime()),
    memoryMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
  });
});

const isProduction = process.env.NODE_ENV === "production";

if (isProduction) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
    if (proto === 'http' && !req.headers.upgrade) {
      return res.redirect(301, `https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

app.use((req: Request, res: Response, next: NextFunction) => {
  if (!startupComplete && req.path.startsWith("/api")) {
    return res.status(503).json({ message: "Server is starting up, please retry shortly" });
  }
  next();
});

app.use(async (req: Request, res: Response, next: NextFunction) => {
  const nonce = (await randomBytesAsync(16)).toString('base64');
  res.locals.cspNonce = nonce;

  const scriptSrc = isProduction
    ? `'self' 'nonce-${nonce}'`
    : `'self' 'unsafe-inline' 'unsafe-eval'`;
  const styleSrc = isProduction
    ? `'self' https://fonts.googleapis.com`
    : `'self' 'unsafe-inline' https://fonts.googleapis.com`;
  const connectSrc = isProduction
    ? `'self' wss: https://*.push.services.mozilla.com https://fcm.googleapis.com https://*.notify.windows.com`
    : `'self' wss: ws: https://*.push.services.mozilla.com https://fcm.googleapis.com https://*.notify.windows.com`;

  const isReplit = !!process.env.REPL_ID;
  const frameAncestorsPart = isReplit
    ? '; frame-ancestors *.replit.dev *.repl.co \'self\''
    : '; frame-ancestors \'self\'';

  res.setHeader('Content-Security-Policy',
    `default-src 'self'; script-src ${scriptSrc}; style-src ${styleSrc}; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src ${connectSrc}; object-src 'none'; base-uri 'self'${frameAncestorsPart}`
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!isReplit) {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()');

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (forwardedProto === 'https' || req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
});

app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.use("/api", securityAuditMiddleware);

setupAuth(app);

import cookieParser from "cookie-parser";
app.use(cookieParser());

import { csrfProtection, csrfTokenRoute } from "./csrf";
app.get("/api/csrf-token", csrfTokenRoute);
app.use("/api", csrfProtection);

app.use("/api", rlsMiddleware);
app.use("/api", generalLimiter);

import { streamToResponse } from "./objectStorage";

app.get('/objects/*', requiresAuth, fileServingLimiter, rlsMiddleware, async (req, res) => {
  try {
    const objectPath = req.path;

    const userRole = req.session.user?.role;
    if (userRole === 'trader') {
      const traderId = req.session.user!.entityId;
      const traderDocs = await storage.getDocumentsByTraderId(traderId);
      const ownsFile = traderDocs.some(doc => doc.fileUrl === objectPath);

      if (!ownsFile) {
        const acceptedMarkets = await storage.getAcceptedMarketsForTrader(traderId);
        let isMarketOrCategoryFile = false;

        for (const market of acceptedMarkets) {
          const marketDocs = await storage.getMarketDocuments(market.id);
          if (marketDocs.some(doc => doc.fileUrl === objectPath)) {
            isMarketOrCategoryFile = true;
            break;
          }
        }

        if (!isMarketOrCategoryFile) {
          const categoryAccess = await storage.getCategoryAccessByTraderId(traderId);
          for (const access of categoryAccess) {
            const cat = await storage.getMarketCategoryById(access.categoryId);
            if (cat && (cat.marketManualUrl === objectPath || cat.codeOfConductUrl === objectPath)) {
              isMarketOrCategoryFile = true;
              break;
            }
          }
        }

        if (!isMarketOrCategoryFile) {
          return res.status(403).json({ error: "Access denied" });
        }
      }
    }

    const viewInline = req.query.view === 'true';
    await streamToResponse(objectPath, res, viewInline);
  } catch (error: any) {
    if (error?.code === 404) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Document Not Found</title>
        <style>body{font-family:system-ui,sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f9fafb;color:#111827}
        .container{text-align:center;max-width:400px;padding:2rem}.icon{font-size:3rem;margin-bottom:1rem}h1{font-size:1.25rem;margin-bottom:0.5rem}
        p{color:#6b7280;font-size:0.875rem;line-height:1.5}a{color:#2563eb;text-decoration:none}a:hover{text-decoration:underline}</style></head>
        <body><div class="container"><div class="icon">&#128196;</div><h1>Document Not Found</h1>
        <p>This document is no longer available. It may need to be re-uploaded by an organiser.</p>
        <p style="margin-top:1rem"><a href="javascript:history.back()">Go back</a></p></div></body></html>
      `);
    }
    console.error("Error serving uploaded file:", error);
    res.status(500).json({ error: "Failed to serve file" });
  }
});

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  if (!isProduction) {
    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };
  }

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${sanitizeLogValue(path)} ${res.statusCode} in ${duration}ms`;
      if (!isProduction && capturedJsonResponse) {
        const sensitiveKeys = new Set(['authToken', 'password', 'token', 'email', 'phone', 'resetToken', 'sessionId']);
        function redactDeep(obj: any): any {
          if (obj === null || obj === undefined || typeof obj !== 'object') return obj;
          if (Array.isArray(obj)) return obj.map(redactDeep);
          const result: Record<string, any> = {};
          for (const [key, value] of Object.entries(obj)) {
            if (sensitiveKeys.has(key)) {
              result[key] = '[REDACTED]';
            } else {
              result[key] = redactDeep(value);
            }
          }
          return result;
        }
        logLine += ` :: ${JSON.stringify(redactDeep(capturedJsonResponse))}`;
      }

      log(logLine);
    }
  });

  next();
});

import { startDocumentExpiryScheduler, stopDocumentExpiryScheduler } from "./services/documentExpiryScheduler";
import { startTempCleanupScheduler, stopTempCleanupScheduler } from "./services/documentParser";
import { startDailySummaryAutoSubmitScheduler, stopDailySummaryAutoSubmitScheduler } from "./services/dailySummaryAutoSubmitScheduler";

(async () => {
  await getSessionTableReady();
  log("[startup] Session table ensured");

  await registerRoutes(httpServer, app);

  const { zodErrorHandler } = await import("./validation");
  app.use(zodErrorHandler);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = isProduction
      ? "An unexpected error occurred"
      : (err.message || "Internal Server Error");

    res.status(status).json({ message });
    console.error("Unhandled error:", err);
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    async () => {
      log(`serving on port ${port}`);

      try {
        const { pool } = await import("./db");
        const client = await pool.connect();
        try {
          await client.query(`
            DO $$
            BEGIN
              IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
                CREATE ROLE app_user NOLOGIN;
              END IF;
            END
            $$;
            GRANT USAGE ON SCHEMA public TO app_user;
            GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
            GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
            ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_user;
            ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_user;
            GRANT app_user TO CURRENT_USER;
          `);
          log("[startup] app_user role ensured");
        } finally {
          client.release();
        }
      } catch (err) {
        console.error("[startup] app_user role setup failed:", err);
      }

      try {
        await ensureSecurityAuditTable();
        log("[startup] Security audit table ensured");
      } catch (err) {
        console.error("[startup] CRITICAL: Security audit table setup failed — audit logging will be unavailable:", err);
      }

      try {
        const { pool: dbPool } = await import("./db");
        const migClient = await dbPool.connect();
        try {
          await migClient.query(`ALTER TABLE traders ADD COLUMN IF NOT EXISTS encrypted_invite_token text`);
          await migClient.query(`ALTER TABLE traders ADD COLUMN IF NOT EXISTS invite_expires_at timestamp`);
          await migClient.query(`ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS invite_expires_at timestamp`);
          log("[migration] invite token columns ensured");
        } finally {
          migClient.release();
        }
      } catch (err) {
        console.error("[migration] invite token column migration failed:", err);
      }

      try {
        const { pool: dbPool } = await import("./db");
        const migClient = await dbPool.connect();
        try {
          await migClient.query(`ALTER TABLE market_checklists ADD COLUMN IF NOT EXISTS started_at timestamp`);
          await migClient.query(`ALTER TABLE market_checklists ADD COLUMN IF NOT EXISTS started_by text`);
          log("[migration] market checklist start columns ensured");
        } finally {
          migClient.release();
        }
      } catch (err) {
        console.error("[migration] market checklist start columns migration failed:", err);
      }

      try {
        await runTokenHashMigration(defaultDb);
      } catch (err) {
        console.error("[migration] Token hash migration failed:", err);
      }

      try {
        await migrateWifiPasswordsToEncrypted();
      } catch (err) {
        console.error("[migration] WiFi password encryption migration failed:", err);
      }

      try {
        const { migrateSeriesAndVenueFields } = await import("./migrations/seriesAndVenueMigration");
        await migrateSeriesAndVenueFields();
      } catch (err) {
        console.error("[migration] Series + venue field migration failed:", err);
      }

      try {
        await migrateUploadsToObjectStorage(defaultDb);
      } catch (err) {
        console.error("[migration] File upload migration failed:", err);
      }

      try {
        await backfillCheckInDates(defaultDb);
      } catch (err) {
        console.error("[migration] Check-in date backfill failed:", err);
      }

      try {
        await backfillChecklistDates(defaultDb);
      } catch (err) {
        console.error("[migration] Checklist date backfill failed:", err);
      }

      try {
        await cleanDuplicateCheckIns();
      } catch (err) {
        console.error("[migration] Duplicate check-in cleanup failed:", err);
      }

      try {
        const { pool: plannerPool } = await import("./db");
        await ensurePlannerTables(plannerPool);
        log("[migration] Planner tables ensured");
      } catch (err) {
        console.error("[migration] Planner tables migration failed:", err);
      }

      try {
        const { pool: docReviewPool } = await import("./db");
        await ensureDocumentReviewFields(docReviewPool);
        log("[migration] Document review fields ensured");
      } catch (err) {
        console.error("[migration] Document review fields migration failed:", err);
      }

      try {
        const { pool: notifPool } = await import("./db");
        const { ensureOrganiserNotificationRecipientsTable } = await import("./migrations/add-organiser-notification-recipients");
        await ensureOrganiserNotificationRecipientsTable(notifPool);
        log("[migration] Organiser notification recipients table ensured");
      } catch (err) {
        console.error("[migration] Organiser notification recipients table migration failed:", err);
      }

      try {
        const { storage } = await import("./storage");
        await storage.markAllTraderMessagesAsRead();
        log("[migration] Marked all old-style trader messages as read");
      } catch (err) {
        console.error("[migration] Trader messages cleanup failed:", err);
      }

      try {
        const { storage } = await import("./storage");
        const result = await storage.backfillOrganiserNotificationRecipients();
        if (result.created > 0) {
          log(`[migration] Backfilled ${result.created} organiser notification recipient row(s) (marked as already read)`);
        }
      } catch (err) {
        console.error("[migration] Organiser notification recipient backfill failed:", err);
      }

      try {
        const { seedRegistrationMarkets } = await import("./seedMarkets");
        await seedRegistrationMarkets();
        log("[seed] Registration markets seeded");
      } catch (err) {
        console.error("[seed] Market seeding failed:", err);
      }

      try {
        const { ensureDocumentTypeDefinitionsTable, seedDocumentTypeDefinitions } = await import("./migrations/seedDocumentTypes");
        await ensureDocumentTypeDefinitionsTable();
        await seedDocumentTypeDefinitions();
        log("[seed] Document type definitions ensured");
      } catch (err) {
        console.error("[seed] Document type definitions seeding failed:", err);
      }

      startupComplete = true;
      log("[startup] All startup tasks complete, server fully ready");

      setTimeout(() => {
        startDocumentExpiryScheduler();
        startTempCleanupScheduler();
        startDailySummaryAutoSubmitScheduler();
      }, 5000);
    },
  );

  const shutdown = () => {
    log("[shutdown] Graceful shutdown initiated...");
    stopTokenPruneInterval();
    stopDocumentExpiryScheduler();
    stopTempCleanupScheduler();
    stopDailySummaryAutoSubmitScheduler();
    httpServer.close(() => {
      log("[shutdown] HTTP server closed");
      process.exit(0);
    });
    setTimeout(() => {
      console.error("[shutdown] Forced exit after timeout");
      process.exit(1);
    }, 10_000);
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
})();
