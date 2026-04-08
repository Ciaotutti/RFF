import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import type { Express, Request, Response, NextFunction } from "express";
import { z } from "zod";
import crypto from "crypto";
import { promisify } from "util";
import cookieSignature from "cookie-signature";

const randomBytesAsync = promisify(crypto.randomBytes);
import { storage } from "./storage";
import { authLimiter } from "./rateLimit";
import { pool } from "./db";
import { sendPasswordResetEmail } from "./resend";
import { getAuth0UserByEmail, updateAuth0UserPassword, extractAuth0ErrorMessage } from "./auth0Management";
import { logSecurityEventFromRequest } from "./security-audit";
import { sanitizeLogValue } from "./utils/sanitizeLog";
import { hashToken } from "./utils/tokenHash";

declare module "express-session" {
  interface SessionData {
    user?: {
      sub: string;
      email: string;
      name: string;
      picture?: string;
      email_verified?: boolean;
      role: "organiser" | "market_manager" | "trader";
      entityId: string;
    };
  }
}

const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN as string;
const AUTH0_CLIENT_ID = process.env.AUTH0_CLIENT_ID as string;
const AUTH0_CLIENT_SECRET = process.env.AUTH0_CLIENT_SECRET as string;

const PgSession = connectPgSimple(session);
const isReplit = !!process.env.REPL_ID;

function getSameSiteCookie(): "lax" | "none" | "strict" {
  const envVal = process.env.COOKIE_SAME_SITE?.toLowerCase();
  if (envVal === "none" || envVal === "strict" || envVal === "lax") {
    return envVal;
  }
  return "lax";
}

async function ensureSessionTable() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS "session" (
        "sid" varchar NOT NULL COLLATE "default",
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL,
        CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
      ) WITH (OIDS=FALSE);
      CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
    `);
  } finally {
    client.release();
  }
}

let sessionTableReady: Promise<void> | null = null;

export function getSessionTableReady(): Promise<void> {
  if (!sessionTableReady) {
    sessionTableReady = ensureSessionTable();
  }
  return sessionTableReady;
}

getSessionTableReady().catch(err => console.error("Failed to ensure session table:", err));

export const sessionStore = new PgSession({
  pool,
  pruneSessionInterval: 60 * 15,
});

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is required. Add a strong random secret to Replit Secrets before starting the application.");
}
export const sessionSecret = SESSION_SECRET;

export const sessionMiddleware = session({
  store: sessionStore,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  proxy: true,
  cookie: {
    secure: true,
    httpOnly: true,
    maxAge: 12 * 60 * 60 * 1000,
    sameSite: getSameSiteCookie(),
  },
});

async function createAuthToken(sessionId: string, userAgent: string): Promise<string> {
  const token = (await randomBytesAsync(32)).toString('hex');
  const hashedToken = hashToken(token);
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000);
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS "auth_tokens" (
        "token" varchar(64) PRIMARY KEY,
        "session_id" varchar NOT NULL,
        "user_agent" varchar NOT NULL,
        "expires_at" timestamp NOT NULL
      );
    `);
    await client.query(
      `INSERT INTO "auth_tokens" ("token", "session_id", "user_agent", "expires_at") VALUES ($1, $2, $3, $4)`,
      [hashedToken, sessionId, userAgent, expiresAt]
    );
  } finally {
    client.release();
  }
  return token;
}

async function lookupAuthToken(token: string, userAgent: string): Promise<string | null> {
  const hashedToken = hashToken(token);
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT "session_id", "user_agent" FROM "auth_tokens" WHERE "token" = $1 AND "expires_at" > NOW()`,
      [hashedToken]
    );
    if (result.rows.length === 0) return null;
    if (result.rows[0].user_agent !== userAgent) return null;
    await client.query(`DELETE FROM "auth_tokens" WHERE "token" = $1`, [hashedToken]);
    return result.rows[0].session_id;
  } finally {
    client.release();
  }
}

async function revokeAuthToken(token: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`DELETE FROM "auth_tokens" WHERE "token" = $1`, [hashToken(token)]);
  } finally {
    client.release();
  }
}

async function pruneExpiredAuthTokens(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`DELETE FROM "auth_tokens" WHERE "expires_at" <= NOW()`);
  } catch {}
  finally {
    client.release();
  }
}

const tokenPruneInterval = setInterval(() => pruneExpiredAuthTokens(), 60 * 60 * 1000);

export function stopTokenPruneInterval(): void {
  clearInterval(tokenPruneInterval);
}

export function setupAuth(app: Express) {
  app.set("trust proxy", 1);

  if (isReplit) {
    app.use(async (req: Request, _res: Response, next: NextFunction) => {
      const authToken = req.headers['x-auth-token'] as string | undefined;
      if (authToken && !req.headers.cookie?.includes('connect.sid')) {
        try {
          const sessionId = await lookupAuthToken(authToken, req.headers['user-agent'] || '');
          if (sessionId) {
            const signed = cookieSignature.sign(sessionId, sessionSecret);
            req.headers.cookie = `connect.sid=s:${signed}${req.headers.cookie ? '; ' + req.headers.cookie : ''}`;
          }
        } catch {}
      }
      next();
    });
  }

  app.use(sessionMiddleware);

  app.post("/api/auth/login", authLimiter, async (req: Request, res: Response) => {
    try {
      const loginSchema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const { email, password } = loginSchema.parse(req.body);

      const tokenResponse = await fetch(`https://${AUTH0_DOMAIN}/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          grant_type: "password",
          username: email,
          password,
          client_id: AUTH0_CLIENT_ID,
          client_secret: AUTH0_CLIENT_SECRET,
          audience: `https://${AUTH0_DOMAIN}/api/v2/`,
          scope: "openid profile email",
        }),
      });

      if (!tokenResponse.ok) {
        const error = await tokenResponse.json();
        const errorCode = error.error;
        const errorDesc: string = error.error_description || "";
        logSecurityEventFromRequest(req, "login_failed", `reason=${sanitizeLogValue(errorCode)}`);
        if (errorCode === "invalid_grant") {
          if (/blocked/i.test(errorDesc)) {
            return res.status(401).json({ error: "Your account has been blocked. Please contact support." });
          }
          if (/not verified/i.test(errorDesc) || /verify/i.test(errorDesc)) {
            return res.status(401).json({ error: "Your email address has not been verified. Please check your inbox for an invitation or verification email." });
          }
          return res.status(401).json({ error: "Incorrect email or password. Please try again." });
        }
        if (errorCode === "access_denied") {
          return res.status(401).json({ error: "Access denied. Your account may not be set up yet — please check your email for an invitation link." });
        }
        if (errorCode === "too_many_attempts") {
          return res.status(429).json({ error: "Too many failed login attempts. Please wait a few minutes before trying again." });
        }
        return res.status(401).json({ error: "Login failed. Please check your credentials and try again." });
      }

      const tokenData = await tokenResponse.json();

      const userInfoResponse = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userInfoResponse.ok) {
        return res.status(500).json({ error: "Failed to get user info" });
      }

      const userInfo = await userInfoResponse.json();
      const auth0UserId = userInfo.sub;

      const staffMember = await storage.getStaffMemberByAuth0UserId(auth0UserId);
      const trader = await storage.getTraderByAuth0UserId(auth0UserId);

      let role: "organiser" | "market_manager" | "trader";
      let entityId: string;

      if (staffMember) {
        role = staffMember.role as "organiser" | "market_manager";
        entityId = staffMember.id;
      } else if (trader) {
        role = "trader";
        entityId = trader.id;
      } else {
        logSecurityEventFromRequest(req, "login_no_account", `auth0_sub=${sanitizeLogValue(auth0UserId)}`);
        return res.status(403).json({ error: "No account found. Please contact your organiser for an invitation." });
      }

      const userData = {
        sub: auth0UserId,
        email: userInfo.email,
        name: userInfo.name || userInfo.email,
        picture: userInfo.picture,
        email_verified: userInfo.email_verified,
        role,
        entityId,
      };

      let redirectTo = "/login";
      if (role === "organiser") redirectTo = "/organiser/dashboard";
      else if (role === "market_manager") redirectTo = "/market-manager";
      else if (role === "trader") redirectTo = "/dashboard";

      logSecurityEventFromRequest(req, "login_success", `role=${sanitizeLogValue(role)}`);

      req.session.regenerate((regenErr) => {
        if (regenErr) {
          console.error("Session regeneration error:", String(regenErr));
          return res.status(500).json({ error: "Failed to create session" });
        }

        req.session.user = userData;

        req.session.save(async (err) => {
          if (err) {
            console.error("Session save error:", String(err));
            return res.status(500).json({ error: "Failed to save session" });
          }
          let authToken: string | undefined;
          if (isReplit) {
            try {
              authToken = await createAuthToken(req.sessionID, req.headers['user-agent'] || '');
            } catch (e) {
              console.error("Auth token creation failed:", e);
            }
          }
          res.json({
            isAuthenticated: true,
            user: req.session.user,
            redirectTo,
            ...(authToken ? { authToken } : {}),
          });
        });
      });
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Please provide a valid email and password" });
      }
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", async (req: Request, res: Response) => {
    const authToken = req.headers['x-auth-token'] as string | undefined;
    if (authToken) {
      try { await revokeAuthToken(authToken); } catch {}
    }
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }
      res.clearCookie("connect.sid", {
        secure: true,
        httpOnly: true,
        sameSite: getSameSiteCookie(),
      });
      res.json({ success: true });
    });
  });

  app.post("/api/auth/forgot-password", authLimiter, async (req: Request, res: Response) => {
    try {
      const schema = z.object({ email: z.string().email() });
      const { email } = schema.parse(req.body);

      const trader = await storage.getTraderByEmail(email);
      const staffMember = await storage.getStaffMemberByEmail(email);

      if (trader?.auth0UserId || staffMember?.auth0UserId) {
        const resetToken = (await randomBytesAsync(32)).toString("hex");
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

        await storage.createPasswordResetToken(email, resetToken, expiresAt);

        const name = trader ? trader.contactName : (staffMember?.name || "there");

        try {
          await sendPasswordResetEmail({ to: email, name, resetToken });
        } catch (emailError) {
          console.error("Failed to send password reset email:", emailError);
        }
      }

      res.json({ success: true, message: "If an account with that email exists, a password reset link has been sent." });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Please provide a valid email address" });
      }
      console.error("Forgot password error:", error);
      res.json({ success: true, message: "If an account with that email exists, a password reset link has been sent." });
    }
  });

  app.post("/api/auth/reset-password", authLimiter, async (req: Request, res: Response) => {
    try {
      const schema = z.object({
        token: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid token format"),
        password: z.string().min(8, "Password must be at least 8 characters"),
      });
      const { token, password } = schema.parse(req.body);

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(400).json({ error: "Invalid or expired reset link. Please request a new one." });
      }

      if (resetToken.usedAt) {
        return res.status(400).json({ error: "This reset link has already been used. Please request a new one." });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ error: "This reset link has expired. Please request a new one." });
      }

      const trader = await storage.getTraderByEmail(resetToken.email);
      const staffMember = await storage.getStaffMemberByEmail(resetToken.email);

      const auth0UserId = trader?.auth0UserId || staffMember?.auth0UserId;

      if (!auth0UserId) {
        return res.status(400).json({ error: "No account found for this email address." });
      }

      await updateAuth0UserPassword(auth0UserId, password);
      await storage.markPasswordResetTokenUsed(token);

      logSecurityEventFromRequest(req, "password_reset");

      res.json({ success: true, message: "Your password has been reset successfully. You can now sign in." });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: error.errors?.[0]?.message || "Invalid input" });
      }
      console.error("Reset password error:", error);
      const friendlyMessage = extractAuth0ErrorMessage(error);
      if (friendlyMessage) {
        return res.status(400).json({ error: friendlyMessage });
      }
      res.status(500).json({ error: "Something went wrong. Please try again." });
    }
  });

  app.get("/api/auth/reset-password/:token", authLimiter, async (req: Request, res: Response) => {
    try {
      const { token } = req.params;
      if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
        return res.json({ valid: false, reason: "invalid" });
      }

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.json({ valid: false, reason: "invalid" });
      }

      if (resetToken.usedAt) {
        return res.json({ valid: false, reason: "used" });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.json({ valid: false, reason: "expired" });
      }

      res.json({ valid: true });
    } catch (error) {
      console.error("Token validation error:", error);
      res.json({ valid: false, reason: "error" });
    }
  });

  app.get("/api/auth/me", (req: Request, res: Response) => {
    
    if (req.session.user) {
      res.json({
        isAuthenticated: true,
        user: req.session.user,
      });
    } else {
      res.json({ isAuthenticated: false, user: null });
    }
  });
}

export function requiresAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
}

export function requireOrganiser(req: Request, res: Response, next: NextFunction) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (req.session.user.role !== "organiser") {
    return res.status(403).json({ error: "Access denied. Organiser access required." });
  }
  next();
}

export function requireStaff(req: Request, res: Response, next: NextFunction) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (req.session.user.role !== "organiser" && req.session.user.role !== "market_manager") {
    return res.status(403).json({ error: "Access denied. Staff access required." });
  }
  next();
}

export function requireTrader(req: Request, res: Response, next: NextFunction) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (req.session.user.role !== "trader") {
    return res.status(403).json({ error: "Access denied. Trader access required." });
  }
  next();
}

export function enforceTraderScope(paramName: string = "traderId") {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session.user) return res.status(401).json({ error: "Not authenticated" });
    if (req.session.user.role !== "trader") return next();
    const requestedId = req.params[paramName];
    if (requestedId && requestedId !== req.session.user.entityId) {
      return res.status(403).json({ error: "Access denied" });
    }
    next();
  };
}

export async function verifyAuth0Credentials(email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const tokenResponse = await fetch(`https://${AUTH0_DOMAIN}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "password",
        username: email,
        password,
        client_id: AUTH0_CLIENT_ID,
        client_secret: AUTH0_CLIENT_SECRET,
        audience: `https://${AUTH0_DOMAIN}/api/v2/`,
        scope: "openid profile email",
      }),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.json();
      if (error.error === "invalid_grant") {
        return { success: false, error: "Invalid password" };
      }
      return { success: false, error: "Verification failed" };
    }

    return { success: true };
  } catch {
    return { success: false, error: "Verification failed" };
  }
}
