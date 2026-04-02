import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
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
import Staffing from "@/pages/organiser/Staffing";
import DailySummaries from "@/pages/organiser/DailySummaries";
import ChecklistHistory from "@/pages/organiser/ChecklistHistory";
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

function ProtectedRoute({ component: Component, ...rest }: { component: React.ComponentType<any>; path: string }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <LoadingFallback />;
  }
  if (!isAuthenticated) {
    return <Redirect to="/login" />;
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
      <Route path="/dashboard">{() => <ProtectedRoute path="/dashboard" component={Dashboard} />}</Route>
      <Route path="/market/:id">{(params) => <ProtectedRoute path="/market/:id" component={MarketDetails} {...params} />}</Route>
      <Route path="/market/:marketId/stall-map">{(params) => <ProtectedRoute path="/market/:marketId/stall-map" component={TraderStallMap} {...params} />}</Route>
      <Route path="/documents">{() => <ProtectedRoute path="/documents" component={Documents} />}</Route>
      <Route path="/schedule">{() => <ProtectedRoute path="/schedule" component={Schedule} />}</Route>
      <Route path="/staff-inductions">{() => <ProtectedRoute path="/staff-inductions" component={StaffInductions} />}</Route>
      <Route path="/profile">{() => <ProtectedRoute path="/profile" component={Profile} />}</Route>
      <Route path="/messages">{() => <ProtectedRoute path="/messages" component={Messages} />}</Route>
      <Route path="/booking">{() => <ProtectedRoute path="/booking" component={Booking} />}</Route>
      <Route path="/notifications">{() => <ProtectedRoute path="/notifications" component={Notifications} />}</Route>

      {/* Organiser Routes (protected) */}
      <Route path="/organiser">{() => <ProtectedRoute path="/organiser" component={OrganiserDashboard} />}</Route>
      <Route path="/organiser/dashboard">{() => <ProtectedRoute path="/organiser/dashboard" component={OrganiserDashboard} />}</Route>
      <Route path="/organiser/traders">{() => <ProtectedRoute path="/organiser/traders" component={OrganiserTraders} />}</Route>
      <Route path="/organiser/traders/import">{() => <ProtectedRoute path="/organiser/traders/import" component={TraderImport} />}</Route>
      <Route path="/organiser/traders/:id">{(params) => <ProtectedRoute path="/organiser/traders/:id" component={OrganiserTraderDetail} {...params} />}</Route>
      <Route path="/organiser/markets">{() => <ProtectedRoute path="/organiser/markets" component={Markets} />}</Route>
      <Route path="/organiser/events">{() => <ProtectedRoute path="/organiser/events" component={OrganiserEvents} />}</Route>
      <Route path="/organiser/market/:id">{(params) => <ProtectedRoute path="/organiser/market/:id" component={ManageMarket} {...params} />}</Route>
      <Route path="/organiser/approvals">{() => <ProtectedRoute path="/organiser/approvals" component={OrganiserApprovals} />}</Route>
      <Route path="/organiser/stall-map">{() => <ProtectedRoute path="/organiser/stall-map" component={StallMapSelection} />}</Route>
      <Route path="/organiser/stall-map/:categoryId">{(params) => <ProtectedRoute path="/organiser/stall-map/:categoryId" component={StallMap} {...params} />}</Route>
      <Route path="/organiser/waitlist">{() => <ProtectedRoute path="/organiser/waitlist" component={Waitlist} />}</Route>
      <Route path="/organiser/messaging">{() => <ProtectedRoute path="/organiser/messaging" component={BulkMessaging} />}</Route>
      <Route path="/organiser/interest-requests">{() => <ProtectedRoute path="/organiser/interest-requests" component={OrganiserInterestRequests} />}</Route>
      <Route path="/organiser/staffing">{() => <ProtectedRoute path="/organiser/staffing" component={Staffing} />}</Route>
      <Route path="/organiser/daily-summaries">{() => <ProtectedRoute path="/organiser/daily-summaries" component={DailySummaries} />}</Route>
      <Route path="/organiser/checklist-history">{() => <ProtectedRoute path="/organiser/checklist-history" component={ChecklistHistory} />}</Route>
      <Route path="/organiser/checklists">{() => <ProtectedRoute path="/organiser/checklists" component={Checklists} />}</Route>
      <Route path="/organiser/scorecards">{() => <ProtectedRoute path="/organiser/scorecards" component={TraderScorecards} />}</Route>
      <Route path="/organiser/scorecards/:id">{(params) => <ProtectedRoute path="/organiser/scorecards/:id" component={TraderScorecardDetail} {...params} />}</Route>
      <Route path="/organiser/my-profile">{() => <ProtectedRoute path="/organiser/my-profile" component={OrganiserStaffProfile} />}</Route>

      {/* Market Manager Routes (protected) */}
      <Route path="/market-manager">{() => <ProtectedRoute path="/market-manager" component={MarketSelect} />}</Route>
      <Route path="/market-manager/:marketId">{(params) => <ProtectedRoute path="/market-manager/:marketId" component={MarketManagerDashboard} {...params} />}</Route>
      <Route path="/market-manager/:marketId/checklist">{(params) => <ProtectedRoute path="/market-manager/:marketId/checklist" component={SiteChecklist} {...params} />}</Route>
      <Route path="/market-manager/:marketId/opening">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/checklist`} />}</Route>
      <Route path="/market-manager/:marketId/closing">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/checklist`} />}</Route>
      <Route path="/market-manager/:marketId/traders">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}/trader-checks`} />}</Route>
      <Route path="/market-manager/:marketId/diary">{(params) => <ProtectedRoute path="/market-manager/:marketId/diary" component={SiteDiary} {...params} />}</Route>
      <Route path="/market-manager/:marketId/stall-map">{(params) => <Redirect to={`/market-manager/${(params as any).marketId}`} />}</Route>
      <Route path="/market-manager/:marketId/comms">{(params) => <ProtectedRoute path="/market-manager/:marketId/comms" component={QuickComms} {...params} />}</Route>
      <Route path="/market-manager/:marketId/shift">{(params) => <ProtectedRoute path="/market-manager/:marketId/shift" component={ShiftSignInOut} {...params} />}</Route>
      <Route path="/market-manager/:marketId/summary">{(params) => <ProtectedRoute path="/market-manager/:marketId/summary" component={DailySummary} {...params} />}</Route>
      <Route path="/market-manager/:marketId/emergency">{(params) => <ProtectedRoute path="/market-manager/:marketId/emergency" component={EmergencyProcedures} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-checks">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks" component={TraderChecks} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-checks/:traderId">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks/:traderId" component={TraderCheckForm} {...params} />}</Route>
      <Route path="/market-manager/:marketId/trader-profile/:traderId">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-profile/:traderId" component={MMTraderProfile} {...params} />}</Route>
      <Route path="/market-manager/:marketId/documents">{(params) => <ProtectedRoute path="/market-manager/:marketId/documents" component={MMDocuments} {...params} />}</Route>
      <Route path="/market-manager/:marketId/equipment">{(params) => <ProtectedRoute path="/market-manager/:marketId/equipment" component={MMEquipment} {...params} />}</Route>
      <Route path="/market-manager/:marketId/issues">{(params) => <ProtectedRoute path="/market-manager/:marketId/issues" component={IssuesDashboard} {...params} />}</Route>
      <Route path="/market-manager/:marketId/my-profile">{(params: { marketId: string }) => <ProtectedRoute path="/market-manager/:marketId/my-profile" component={() => <MarketManagerStaffProfile marketId={params.marketId} />} />}</Route>

      <Route component={NotFound} />
    </Switch>
    </>
  );
}

function App() {
  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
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
