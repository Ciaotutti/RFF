import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useCapacitorBridge } from "@/hooks/useCapacitorBridge";
import { useNativePush } from "@/hooks/useNativePush";
import { Loader2 } from "lucide-react";
import React, { useCallback, useEffect } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import PwaInstallBanner from "@/components/PwaInstallBanner";
import PullToRefresh from "@/components/PullToRefresh";

import NotFound from "@/pages/not-found";
import Login from "@/pages/trader/Login";
import Setup from "@/pages/Setup";
import Register from "@/pages/trader/Register";
import CraftRegister from "@/pages/trader/CraftRegister";
import Dashboard from "@/pages/trader/Dashboard";
import Profile from "@/pages/trader/Profile";
import StaffInductions from "@/pages/trader/StaffInductions";
import Schedule from "@/pages/trader/Schedule";
import MarketDetails from "@/pages/trader/MarketDetails";
import TraderStallMap from "@/pages/trader/TraderStallMap";
import Documents from "@/pages/trader/Documents";
import Messages from "@/pages/trader/Messages";
import Booking from "@/pages/trader/Booking";
import Notifications from "@/pages/trader/Notifications";
import OrganiserDashboard from "@/pages/organiser/OrganiserDashboard";
import OrganiserTraders from "@/pages/organiser/OrganiserTraders";
import TraderImport from "@/pages/organiser/TraderImport";
import OrganiserEvents from "@/pages/organiser/OrganiserEvents";
import Markets from "@/pages/organiser/Markets";
import OrganiserTraderDetail from "@/pages/organiser/OrganiserTraderDetail";
import ManageMarket from "@/pages/organiser/ManageMarket";
import StallMap from "@/pages/organiser/StallMap";
import StallMapSelection from "@/pages/organiser/StallMapSelection";
import Waitlist from "@/pages/organiser/Waitlist";
import BulkMessaging from "@/pages/organiser/BulkMessaging";
import OrganiserInterestRequests from "@/pages/organiser/OrganiserInterestRequests";
import OrganiserApprovals from "@/pages/organiser/OrganiserApprovals";
import OrganiserDocumentTypes from "@/pages/organiser/OrganiserDocumentTypes";
import Staffing from "@/pages/organiser/Staffing";
import Planner from "@/pages/organiser/Planner";
import DailySummaries from "@/pages/organiser/DailySummaries";
import ChecklistHistory from "@/pages/organiser/ChecklistHistory";
import ManagerActivity from "@/pages/organiser/ManagerActivity";
import Checklists from "@/pages/organiser/Checklists";
import TraderScorecards from "@/pages/organiser/TraderScorecards";
import TraderScorecardDetail from "@/pages/organiser/TraderScorecardDetail";
import StaffInvite from "@/pages/StaffInvite";
import TraderInvite from "@/pages/TraderInvite";
import ResetPassword from "@/pages/ResetPassword";
import StaffMyProfile from "@/pages/StaffMyProfile";
import OrganiserLayout from "@/components/OrganiserLayout";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import MarketSelect from "@/pages/market-manager/MarketSelect";
import MarketManagerDashboard from "@/pages/market-manager/Dashboard";
import SiteChecklist from "@/pages/market-manager/SiteChecklist";
import SiteDiary from "@/pages/market-manager/SiteDiary";
import MMStallMap from "@/pages/market-manager/StallMap";
import QuickComms from "@/pages/market-manager/QuickComms";
import DailySummary from "@/pages/market-manager/DailySummary";
import EmergencyProcedures from "@/pages/market-manager/EmergencyProcedures";
import TraderChecks from "@/pages/market-manager/TraderChecks";
import TraderCheckForm from "@/pages/market-manager/TraderCheckForm";
import ShiftSignInOut from "@/pages/market-manager/ShiftSignInOut";
import IssuesDashboard from "@/pages/market-manager/IssuesDashboard";
import MMDocuments from "@/pages/market-manager/Documents";
import MMEquipment from "@/pages/market-manager/Equipment";
import MMTraderProfile from "@/pages/market-manager/MMTraderProfile";

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);
  return null;
}

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );
}

function OrganiserStaffProfile() {
  const { user } = useAuth();
  if (!user?.entityId) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12 text-muted-foreground">No staff profile found. Please set up a staff member first.</div>
      </OrganiserLayout>
    );
  }
  return <StaffMyProfile staffId={user.entityId} layout={OrganiserLayout} />;
}

function MarketManagerStaffProfile({ marketId }: { marketId: string }) {
  const { user } = useAuth();
  if (!user?.entityId) {
    return (
      <MarketManagerLayout>
        <div className="text-center py-12 text-muted-foreground">No staff profile found. Please set up a staff member first.</div>
      </MarketManagerLayout>
    );
  }
  return <StaffMyProfile staffId={user.entityId} layout={MarketManagerLayout} />;
}

type UserRole = "organiser" | "market_manager" | "trader";

const ROLE_DASHBOARDS: Record<UserRole, string> = {
  organiser: "/organiser/dashboard",
  market_manager: "/market-manager",
  trader: "/dashboard",
};

function ProtectedRoute({ component: Component, allowedRoles, ...rest }: { component: React.ComponentType<any>; path: string; allowedRoles?: UserRole[] }) {
  const { isAuthenticated, isLoading, role } = useAuth();
  if (isLoading) {
    return <LoadingFallback />;
  }
  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }
  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <Redirect to={role ? ROLE_DASHBOARDS[role] : "/login"} />;
  }
  return <Component {...rest} />;
}

function Router() {
  return (
    <>
    <ScrollToTop />
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/login" component={Login} />
      <Route path="/register/craft" component={CraftRegister} />
      <Route path="/register" component={Register} />
      <Route path="/setup" component={Setup} />
      <Route path="/staff-invite/:token" component={StaffInvite} />
      <Route path="/trader-invite/:token" component={TraderInvite} />
      <Route path="/reset-password/:token">{(params) => <ResetPassword token={(params as any).token} />}</Route>
      
      {/* Trader Routes (protected) */}
      <Route path="/dashboard">{() => <ProtectedRoute path="/dashboard" component={Dashboard} allowedRoles={["trader"]} />}</Route>
      <Route path="/market/:id">{(params) => <ProtectedRoute path="/market/:id" component={MarketDetails} allowedRoles={["trader"]} {...params} />}</Route>
      <Route path="/market/:marketId/stall-map">{(params) => <ProtectedRoute path="/market/:marketId/stall-map" component={TraderStallMap} allowedRoles={["trader"]} {...params} />}</Route>
      <Route path="/documents">{() => <ProtectedRoute path="/documents" component={Documents} allowedRoles={["trader"]} />}</Route>
      <Route path="/schedule">{() => <ProtectedRoute path="/schedule" component={Schedule} allowedRoles={["trader"]} />}</Route>
      <Route path="/staff-inductions">{() => <ProtectedRoute path="/staff-inductions" component={StaffInductions} allowedRoles={["trader"]} />}</Route>
      <Route path="/profile">{() => <ProtectedRoute path="/profile" component={Profile} allowedRoles={["trader"]} />}</Route>
      <Route path="/messages">{() => <ProtectedRoute path="/messages" component={Messages} allowedRoles={["trader"]} />}</Route>
      <Route path="/booking">{() => <ProtectedRoute path="/booking" component={Booking} allowedRoles={["trader"]} />}</Route>
      <Route path="/notifications">{() => <ProtectedRoute path="/notifications" component={Notifications} allowedRoles={["trader"]} />}</Route>

      {/* Organiser Routes (protected) */}
      <Route path="/organiser">{() => <ProtectedRoute path="/organiser" component={OrganiserDashboard} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/dashboard">{() => <ProtectedRoute path="/organiser/dashboard" component={OrganiserDashboard} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/traders">{() => <ProtectedRoute path="/organiser/traders" component={OrganiserTraders} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/traders/import">{() => <ProtectedRoute path="/organiser/traders/import" component={TraderImport} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/traders/:id">{(params) => <ProtectedRoute path="/organiser/traders/:id" component={OrganiserTraderDetail} allowedRoles={["organiser"]} {...params} />}</Route>
      <Route path="/organiser/markets">{() => <ProtectedRoute path="/organiser/markets" component={Markets} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/events">{() => <ProtectedRoute path="/organiser/events" component={OrganiserEvents} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/market/:id">{(params) => <ProtectedRoute path="/organiser/market/:id" component={ManageMarket} allowedRoles={["organiser"]} {...params} />}</Route>
      <Route path="/organiser/approvals">{() => <ProtectedRoute path="/organiser/approvals" component={OrganiserApprovals} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/document-types">{() => <ProtectedRoute path="/organiser/document-types" component={OrganiserDocumentTypes} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/stall-map">{() => <ProtectedRoute path="/organiser/stall-map" component={StallMapSelection} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/stall-map/:categoryId">{(params) => <ProtectedRoute path="/organiser/stall-map/:categoryId" component={StallMap} allowedRoles={["organiser"]} {...params} />}</Route>
      <Route path="/organiser/waitlist">{() => <ProtectedRoute path="/organiser/waitlist" component={Waitlist} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/messaging">{() => <ProtectedRoute path="/organiser/messaging" component={BulkMessaging} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/interest-requests">{() => <ProtectedRoute path="/organiser/interest-requests" component={OrganiserInterestRequests} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/staffing">{() => <ProtectedRoute path="/organiser/staffing" component={Staffing} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/daily-summaries">{() => <ProtectedRoute path="/organiser/daily-summaries" component={DailySummaries} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/checklist-history">{() => <ProtectedRoute path="/organiser/checklist-history" component={ChecklistHistory} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/manager-activity">{() => <ProtectedRoute path="/organiser/manager-activity" component={ManagerActivity} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/checklists">{() => <ProtectedRoute path="/organiser/checklists" component={Checklists} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/scorecards">{() => <ProtectedRoute path="/organiser/scorecards" component={TraderScorecards} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/scorecards/:id">{(params) => <ProtectedRoute path="/organiser/scorecards/:id" component={TraderScorecardDetail} allowedRoles={["organiser"]} {...params} />}</Route>
      <Route path="/organiser/planner">{() => <ProtectedRoute path="/organiser/planner" component={Planner} allowedRoles={["organiser"]} />}</Route>
      <Route path="/organiser/my-profile">{() => <ProtectedRoute path="/organiser/my-profile" component={OrganiserStaffProfile} allowedRoles={["organiser"]} />}</Route>

      {/* Market Manager Routes (protected — organisers can portal-switch) */}
      <Route path="/market-manager">{() => <ProtectedRoute path="/market-manager" component={MarketSelect} allowedRoles={["market_manager", "organiser"]} />}</Route>
      <Route path="/market-manager/:marketId">{(params) => <ProtectedRoute path="/market-manager/:marketId" component={MarketManagerDashboard} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/checklist">{(params) => <ProtectedRoute path="/market-manager/:marketId/checklist" component={SiteChecklist} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/opening">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/checklist`} />}</Route>
      <Route path="/market-manager/:marketId/closing">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/checklist`} />}</Route>
      <Route path="/market-manager/:marketId/traders">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/trader-checks`} />}</Route>
      <Route path="/market-manager/:marketId/diary">{(params) => <ProtectedRoute path="/market-manager/:marketId/diary" component={SiteDiary} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/stall-map">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}`} />}</Route>
      <Route path="/market-manager/:marketId/comms">{(params) => <ProtectedRoute path="/market-manager/:marketId/comms" component={QuickComms} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/shift">{(params) => <ProtectedRoute path="/market-manager/:marketId/shift" component={ShiftSignInOut} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/summary">{(params) => <ProtectedRoute path="/market-manager/:marketId/summary" component={DailySummary} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/emergency">{(params) => <ProtectedRoute path="/market-manager/:marketId/emergency" component={EmergencyProcedures} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-checks">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks" component={TraderChecks} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-checks/:traderId">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks/:traderId" component={TraderCheckForm} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-profile/:traderId">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-profile/:traderId" component={MMTraderProfile} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/documents">{(params) => <ProtectedRoute path="/market-manager/:marketId/documents" component={MMDocuments} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/equipment">{(params) => <ProtectedRoute path="/market-manager/:marketId/equipment" component={MMEquipment} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/issues">{(params) => <ProtectedRoute path="/market-manager/:marketId/issues" component={IssuesDashboard} allowedRoles={["market_manager", "organiser"]} {...params} />}</Route>
      <Route path="/market-manager/:marketId/my-profile">{(params: { marketId: string }) => <ProtectedRoute path="/market-manager/:marketId/my-profile" component={() => <MarketManagerStaffProfile marketId={params.marketId} />} allowedRoles={["market_manager", "organiser"]} />}</Route>

      <Route component={NotFound} />
    </Switch>
    </>
  );
}

function NativeBridge() {
  useCapacitorBridge();
  useNativePush();
  return null;
}

function App() {
  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <NativeBridge />
          <PwaInstallBanner />
          <Toaster />
          <PullToRefresh onRefresh={handleRefresh}>
            <Router />
          </PullToRefresh>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
