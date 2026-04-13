import type { Express } from "express";
import type { Server } from "http";
import { registerAuthRoutes } from "./routes/auth";
import { registerTraderRoutes } from "./routes/traders";
import { registerMarketRoutes } from "./routes/markets";
import { registerNotificationRoutes } from "./routes/notifications";
import { registerInvitationRoutes } from "./routes/invitations";
import { registerTraderStaffRoutes } from "./routes/trader-staff";
import { registerMessagingRoutes } from "./routes/messaging";
import { registerApplicationRoutes } from "./routes/applications";
import { registerDocumentRoutes } from "./routes/documents";
import { registerMarketManagerRoutes } from "./routes/market-manager";
import { registerStaffMemberRoutes } from "./routes/staff-members";
import { registerScorecardRoutes } from "./routes/scorecard";
import { registerCalendarEventRoutes } from "./routes/calendar-events";
import { registerHsChecklistRoutes } from "./routes/hs-checklist";
import { registerSiteChecksTemplateRoutes } from "./routes/site-checks-template";
import { registerTraderImportRoutes } from "./routes/trader-import";
import { registerPlannerRoutes } from "./routes/planner";

export async function registerRoutes(_httpServer: Server, app: Express) {
  registerAuthRoutes(app);
  registerTraderImportRoutes(app);
  registerTraderRoutes(app);
  registerMarketRoutes(app);
  registerNotificationRoutes(app);
  registerInvitationRoutes(app);
  registerTraderStaffRoutes(app);
  registerMessagingRoutes(app);
  registerApplicationRoutes(app);
  registerDocumentRoutes(app);
  registerMarketManagerRoutes(app);
  registerStaffMemberRoutes(app);
  registerScorecardRoutes(app);
  registerCalendarEventRoutes(app);
  registerHsChecklistRoutes(app);
  registerSiteChecksTemplateRoutes(app);
  registerPlannerRoutes(app);
}
