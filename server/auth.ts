import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import type { Express, Request, Response } from "express";
import { z } from "zod";

declare module "express-session" {
  interface SessionData {
    user?: {
      sub: string;
      email: string;
      name: string;
      picture?: string;
      email_verified?: boolean;
    };
  }
}

const AUTH0_DOMAIN = process.env.AUTH0_DOMAIN!;
const AUTH0_CLIENT_ID = process.env.AUTH0_CLIENT_ID!;
const AUTH0_CLIENT_SECRET = process.env.AUTH0_CLIENT_SECRET!;

export function setupAuth(app: Express) {
  const PgSession = connectPgSimple(session);

  app.use(
    session({
      store: new PgSession({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: true,
      }),
      secret: AUTH0_CLIENT_SECRET || "dev-session-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: "lax",
      },
    })
  );

  app.post("/api/auth/login", async (req: Request, res: Response) => {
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
        console.error("Auth0 login failed:", error);
        if (error.error === "invalid_grant") {
          return res.status(401).json({ error: "Invalid email or password" });
        }
        return res.status(401).json({ error: "Login failed. Please check your credentials." });
      }

      const tokenData = await tokenResponse.json();

      const userInfoResponse = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });

      if (!userInfoResponse.ok) {
        return res.status(500).json({ error: "Failed to get user info" });
      }

      const userInfo = await userInfoResponse.json();

      req.session.user = {
        sub: userInfo.sub,
        email: userInfo.email,
        name: userInfo.name || userInfo.email,
        picture: userInfo.picture,
        email_verified: userInfo.email_verified,
      };

      res.json({
        isAuthenticated: true,
        user: req.session.user,
      });
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Please provide a valid email and password" });
      }
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }
      res.clearCookie("connect.sid");
      res.json({ success: true });
    });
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

export function requiresAuth(req: Request, res: Response, next: Function) {
  if (req.session.user) {
    next();
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
}
