import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import React, { Suspense } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";

const NotFound = React.lazy(() => import("@/pages/not-found"));
const Login = React.lazy(() => import("@/pages/trader/Login"));
const Setup = React.lazy(() => import("@/pages/Setup"));
const Register = React.lazy(() => import("@/pages/trader/Register"));
const Dashboard = React.lazy(() => import("@/pages/trader/Dashboard"));
const Profile = React.lazy(() => import("@/pages/trader/Profile"));
const StaffInductions = React.lazy(() => import("@/pages/trader/StaffInductions"));
const Schedule = React.lazy(() => import("@/pages/trader/Schedule"));
const MarketDetails = React.lazy(() => import("@/pages/trader/MarketDetails"));
const TraderStallMap = React.lazy(() => import("@/pages/trader/TraderStallMap"));
const Documents = React.lazy(() => import("@/pages/trader/Documents"));
const Messages = React.lazy(() => import("@/pages/trader/Messages"));
const Booking = React.lazy(() => import("@/pages/trader/Booking"));
const Notifications = React.lazy(() => import("@/pages/trader/Notifications"));
const OrganiserDashboard = React.lazy(() => import("@/pages/organiser/OrganiserDashboard"));
const OrganiserTraders = React.lazy(() => import("@/pages/organiser/OrganiserTraders"));
const OrganiserEvents = React.lazy(() => import("@/pages/organiser/OrganiserEvents"));
const Markets = React.lazy(() => import("@/pages/organiser/Markets"));
const OrganiserTraderDetail = React.lazy(() => import("@/pages/organiser/OrganiserTraderDetail"));
const ManageMarket = React.lazy(() => import("@/pages/organiser/ManageMarket"));
const StallMap = React.lazy(() => import("@/pages/organiser/StallMap"));
const StallMapSelection = React.lazy(() => import("@/pages/organiser/StallMapSelection"));
const Waitlist = React.lazy(() => import("@/pages/organiser/Waitlist"));
const BulkMessaging = React.lazy(() => import("@/pages/organiser/BulkMessaging"));
const OrganiserInterestRequests = React.lazy(() => import("@/pages/organiser/OrganiserInterestRequests"));
const OrganiserApprovals = React.lazy(() => import("@/pages/organiser/OrganiserApprovals"));
const Staffing = React.lazy(() => import("@/pages/organiser/Staffing"));
const DailySummaries = React.lazy(() => import("@/pages/organiser/DailySummaries"));
const TraderScorecards = React.lazy(() => import("@/pages/organiser/TraderScorecards"));
const TraderScorecardDetail = React.lazy(() => import("@/pages/organiser/TraderScorecardDetail"));
const StaffInvite = React.lazy(() => import("@/pages/StaffInvite"));
const TraderInvite = React.lazy(() => import("@/pages/TraderInvite"));
const StaffMyProfile = React.lazy(() => import("@/pages/StaffMyProfile"));
const OrganiserLayout = React.lazy(() => import("@/components/OrganiserLayout"));
const MarketManagerLayout = React.lazy(() => import("@/components/MarketManagerLayout"));
const MarketSelect = React.lazy(() => import("@/pages/market-manager/MarketSelect"));
const MarketManagerDashboard = React.lazy(() => import("@/pages/market-manager/Dashboard"));
const OpeningChecks = React.lazy(() => import("@/pages/market-manager/OpeningChecks"));
const ClosingChecks = React.lazy(() => import("@/pages/market-manager/ClosingChecks"));
const TraderCheckIn = React.lazy(() => import("@/pages/market-manager/TraderCheckIn"));
const SitePhotos = React.lazy(() => import("@/pages/market-manager/SitePhotos"));
const SiteDiary = React.lazy(() => import("@/pages/market-manager/SiteDiary"));
const IncidentReporting = React.lazy(() => import("@/pages/market-manager/IncidentReporting"));
const MMStallMap = React.lazy(() => import("@/pages/market-manager/StallMap"));
const QuickComms = React.lazy(() => import("@/pages/market-manager/QuickComms"));
const DailySummary = React.lazy(() => import("@/pages/market-manager/DailySummary"));
const EmergencyProcedures = React.lazy(() => import("@/pages/market-manager/EmergencyProcedures"));
const TraderProfiles = React.lazy(() => import("@/pages/market-manager/TraderProfiles"));
const TraderChecks = React.lazy(() => import("@/pages/market-manager/TraderChecks"));
const TraderCheckForm = React.lazy(() => import("@/pages/market-manager/TraderCheckForm"));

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
    <Suspense fallback={<LoadingFallback />}>
      <Switch>
        <Route path="/" component={Login} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/setup" component={Setup} />
        <Route path="/staff-invite/:token" component={StaffInvite} />
        <Route path="/trader-invite/:token" component={TraderInvite} />
        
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
        <Route path="/organiser/scorecards">{() => <ProtectedRoute path="/organiser/scorecards" component={TraderScorecards} />}</Route>
        <Route path="/organiser/scorecards/:id">{(params) => <ProtectedRoute path="/organiser/scorecards/:id" component={TraderScorecardDetail} {...params} />}</Route>
        <Route path="/organiser/my-profile">{() => <ProtectedRoute path="/organiser/my-profile" component={OrganiserStaffProfile} />}</Route>

        {/* Market Manager Routes (protected) */}
        <Route path="/market-manager">{() => <ProtectedRoute path="/market-manager" component={MarketSelect} />}</Route>
        <Route path="/market-manager/:marketId">{(params) => <ProtectedRoute path="/market-manager/:marketId" component={MarketManagerDashboard} {...params} />}</Route>
        <Route path="/market-manager/:marketId/opening">{(params) => <ProtectedRoute path="/market-manager/:marketId/opening" component={OpeningChecks} {...params} />}</Route>
        <Route path="/market-manager/:marketId/closing">{(params) => <ProtectedRoute path="/market-manager/:marketId/closing" component={ClosingChecks} {...params} />}</Route>
        <Route path="/market-manager/:marketId/traders">{(params) => <ProtectedRoute path="/market-manager/:marketId/traders" component={TraderCheckIn} {...params} />}</Route>
        <Route path="/market-manager/:marketId/photos">{(params) => <ProtectedRoute path="/market-manager/:marketId/photos" component={SitePhotos} {...params} />}</Route>
        <Route path="/market-manager/:marketId/diary">{(params) => <ProtectedRoute path="/market-manager/:marketId/diary" component={SiteDiary} {...params} />}</Route>
        <Route path="/market-manager/:marketId/incidents">{(params) => <ProtectedRoute path="/market-manager/:marketId/incidents" component={IncidentReporting} {...params} />}</Route>
        <Route path="/market-manager/:marketId/stall-map">{(params) => <ProtectedRoute path="/market-manager/:marketId/stall-map" component={MMStallMap} {...params} />}</Route>
        <Route path="/market-manager/:marketId/comms">{(params) => <ProtectedRoute path="/market-manager/:marketId/comms" component={QuickComms} {...params} />}</Route>
        <Route path="/market-manager/:marketId/summary">{(params) => <ProtectedRoute path="/market-manager/:marketId/summary" component={DailySummary} {...params} />}</Route>
        <Route path="/market-manager/:marketId/emergency">{(params) => <ProtectedRoute path="/market-manager/:marketId/emergency" component={EmergencyProcedures} {...params} />}</Route>
        <Route path="/market-manager/:marketId/trader-checks">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks" component={TraderChecks} {...params} />}</Route>
        <Route path="/market-manager/:marketId/trader-checks/:traderId">{(params) => <ProtectedRoute path="/market-manager/:marketId/trader-checks/:traderId" component={TraderCheckForm} {...params} />}</Route>
        <Route path="/market-manager/:marketId/profiles">{(params) => <ProtectedRoute path="/market-manager/:marketId/profiles" component={TraderProfiles} {...params} />}</Route>
        <Route path="/market-manager/:marketId/my-profile">{(params: { marketId: string }) => <ProtectedRoute path="/market-manager/:marketId/my-profile" component={() => <MarketManagerStaffProfile marketId={params.marketId} />} />}</Route>

        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
