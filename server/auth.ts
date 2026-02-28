import expressOpenIdConnect from "express-openid-connect";
import type { Express, Request, Response } from "express";

const { auth, requiresAuth } = expressOpenIdConnect;

export function setupAuth(app: Express) {
  const baseURL = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : process.env.REPLIT_DEPLOYMENT_URL
    ? `https://${process.env.REPLIT_DEPLOYMENT_URL}`
    : `http://localhost:${process.env.PORT || 5000}`;

  const config = {
    authRequired: false,
    auth0Logout: true,
    secret: process.env.AUTH0_CLIENT_SECRET || process.env.SESSION_SECRET || "a-long-random-string-for-dev",
    baseURL,
    clientID: process.env.AUTH0_CLIENT_ID,
    issuerBaseURL: `https://${process.env.AUTH0_DOMAIN}`,
    routes: {
      login: "/api/auth/login",
      logout: "/api/auth/logout",
      callback: "/api/auth/callback",
    },
    afterCallback: (_req: Request, _res: Response, session: any) => {
      return session;
    },
  };

  app.use(auth(config));

  app.get("/api/auth/me", (req: Request, res: Response) => {
    if (req.oidc?.isAuthenticated()) {
      const user = req.oidc.user;
      res.json({
        isAuthenticated: true,
        user: {
          sub: user?.sub,
          email: user?.email,
          name: user?.name,
          picture: user?.picture,
          email_verified: user?.email_verified,
        },
      });
    } else {
      res.json({ isAuthenticated: false, user: null });
    }
  });

  app.get("/api/auth/status", (req: Request, res: Response) => {
    res.json({ isAuthenticated: req.oidc?.isAuthenticated() || false });
  });
}

export { requiresAuth };
