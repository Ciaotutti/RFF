import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { useCapacitorBridge } from "@/hooks/useCapacitorBridge";
import { useNativePush } from "@/hooks/useNativePush";
import { Loader2 } from "lucide-react";
import React, { Suspense, useCallback, useEffect } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import PwaInstallBanner from "@/components/PwaInstallBanner";
import PullToRefresh from "@/components/PullToRefresh";
import { lazyTrader, lazyMarketManager, lazyOrganiser, preloadForRole } from "@/lib/roleBundles";

// Public pages — eagerly imported so unauthenticated visitors don't pay
// to download any role-specific portal code.
import NotFound from "@/pages/not-found";
import Login from "@/pages/trader/Login";
import Setup from "@/pages/Setup";
import Register from "@/pages/trader/Register";
import CraftRegister from "@/pages/trader/CraftRegister";
import StaffInvite from "@/pages/StaffInvite";
import TraderInvite from "@/pages/TraderInvite";
import ResetPassword from "@/pages/ResetPassword";

// Trader bundle — single chunk, downloaded once per session.
const Dashboard = lazyTrader("Dashboard");
const Profile = lazyTrader("Profile");
const StaffInductions = lazyTrader("StaffInductions");
const Schedule = lazyTrader("Schedule");
const MarketDetails = lazyTrader("MarketDetails");
const TraderStallMap = lazyTrader("TraderStallMap");
const Documents = lazyTrader("Documents");
const Messages = lazyTrader("Messages");
const Booking = lazyTrader("Booking");
const Notifications = lazyTrader("Notifications");

// Market Manager bundle — single chunk, also downloaded by organisers.
const MarketSelect = lazyMarketManager("MarketSelect");
const MarketManagerDashboard = lazyMarketManager("MarketManagerDashboard");
const SiteChecklist = lazyMarketManager("SiteChecklist");
const SiteDiary = lazyMarketManager("SiteDiary");
const QuickComms = lazyMarketManager("QuickComms");
const DailySummary = lazyMarketManager("DailySummary");
const EmergencyProcedures = lazyMarketManager("EmergencyProcedures");
const TraderChecks = lazyMarketManager("TraderChecks");
const TraderCheckForm = lazyMarketManager("TraderCheckForm");
const IssuesDashboard = lazyMarketManager("IssuesDashboard");
const MMDocuments = lazyMarketManager("MMDocuments");
const MMEquipment = lazyMarketManager("MMEquipment");
const MMTraderProfile = lazyMarketManager("MMTraderProfile");
// StaffMyProfile is shared by organiser + market manager but lives in the
// market-manager bundle (lower-permission role). Organisers inherit it
// automatically by also downloading the MM bundle.
const MarketManagerStaffProfile = lazyMarketManager("MarketManagerStaffProfile");

// Organiser bundle — single chunk for organiser-only pages.
const OrganiserDashboard = lazyOrganiser("OrganiserDashboard");
const OrganiserTraders = lazyOrganiser("OrganiserTraders");
const TraderImport = lazyOrganiser("TraderImport");
const OrganiserEvents = lazyOrganiser("OrganiserEvents");
const Markets = lazyOrganiser("Markets");
const OrganiserTraderDetail = lazyOrganiser("OrganiserTraderDetail");
const ManageMarket = lazyOrganiser("ManageMarket");
const StallMap = lazyOrganiser("StallMap");
const StallMapSelection = lazyOrganiser("StallMapSelection");
const Waitlist = lazyOrganiser("Waitlist");
const BulkMessaging = lazyOrganiser("BulkMessaging");
const OrganiserInterestRequests = lazyOrganiser("OrganiserInterestRequests");
const OrganiserApprovals = lazyOrganiser("OrganiserApprovals");
const OrganiserDocumentTypes = lazyOrganiser("OrganiserDocumentTypes");
const Staffing = lazyOrganiser("Staffing");
const Planner = lazyOrganiser("Planner");
const DailySummaries = lazyOrganiser("DailySummaries");
const ChecklistHistory = lazyOrganiser("ChecklistHistory");
const ManagerActivity = lazyOrganiser("ManagerActivity");
const Checklists = lazyOrganiser("Checklists");
const TraderScorecards = lazyOrganiser("TraderScorecards");
const TraderScorecardDetail = lazyOrganiser("TraderScorecardDetail");
const OrganiserStaffProfile = lazyOrganiser("OrganiserStaffProfile");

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
    <Suspense fallback={<LoadingFallback />}>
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
    </Suspense>
    </>
  );
}

function NativeBridge() {
  useCapacitorBridge();
  useNativePush();
  return null;
}

function BundlePreloader() {
  // Once an authenticated session is known, eagerly fetch the role bundle(s)
  // so subsequent in-app navigation has zero JavaScript fetch latency.
  // Dynamic imports are cached, so this is a no-op if already loaded
  // (e.g. by useAuth.login() awaiting the same import).
  const { role } = useAuth();
  useEffect(() => {
    if (role) {
      void preloadForRole(role);
    }
  }, [role]);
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
          <BundlePreloader />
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
