import { doubleCsrf, type DoubleCsrfConfigOptions } from "csrf-csrf";
import type { Request, Response, NextFunction } from "express";

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  throw new Error("SESSION_SECRET is required for CSRF protection");
}

const isReplit = !!process.env.REPL_ID;

const csrfConfig: DoubleCsrfConfigOptions = {
  getSecret: () => SESSION_SECRET,
  getSessionIdentifier: (req: Request) => (req as Record<string, unknown>).sessionID as string || "anonymous",
  cookieName: "__csrf",
  cookieOptions: {
    httpOnly: true,
    sameSite: isReplit ? "none" as const : "lax" as const,
    secure: true,
    path: "/",
  },
  getCsrfTokenFromRequest: (req: Request) => {
    return req.headers["x-csrf-token"];
  },
};

const { generateCsrfToken, doubleCsrfProtection } = doubleCsrf(csrfConfig);

const CSRF_EXEMPT_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/trader-applications",
  "/api/setup/initial",
]);

const CSRF_EXEMPT_PREFIXES = [
  "/api/invite/",
  "/api/staff-invite/",
  "/api/trader-invite/",
];

function isCsrfExempt(req: Request): boolean {
  if (CSRF_EXEMPT_PATHS.has(req.path)) return true;
  for (const prefix of CSRF_EXEMPT_PREFIXES) {
    if (req.path.startsWith(prefix)) return true;
  }
  return false;
}

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return next();
  }

  if (isCsrfExempt(req)) {
    return next();
  }

  if (!req.session?.user) {
    return next();
  }

  doubleCsrfProtection(req, res, (err?: Error | null) => {
    if (err) {
      return res.status(403).json({ error: "Invalid or missing CSRF token" });
    }
    next();
  });
}

export function csrfTokenRoute(req: Request, res: Response) {
  const token = generateCsrfToken(req, res);
  res.json({ csrfToken: token });
}
