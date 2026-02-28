import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/trader/Login";
import Setup from "@/pages/Setup";
import Register from "@/pages/trader/Register";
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
import TraderScorecards from "@/pages/organiser/TraderScorecards";
import TraderScorecardDetail from "@/pages/organiser/TraderScorecardDetail";
import StaffInvite from "@/pages/StaffInvite";
import TraderInvite from "@/pages/TraderInvite";
import StaffMyProfile from "@/pages/StaffMyProfile";
import OrganiserLayout from "@/components/OrganiserLayout";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import MarketSelect from "@/pages/market-manager/MarketSelect";
import MarketManagerDashboard from "@/pages/market-manager/Dashboard";
import OpeningChecks from "@/pages/market-manager/OpeningChecks";
import ClosingChecks from "@/pages/market-manager/ClosingChecks";
import TraderCheckIn from "@/pages/market-manager/TraderCheckIn";
import SitePhotos from "@/pages/market-manager/SitePhotos";
import SiteDiary from "@/pages/market-manager/SiteDiary";
import IncidentReporting from "@/pages/market-manager/IncidentReporting";
import MMStallMap from "@/pages/market-manager/StallMap";
import QuickComms from "@/pages/market-manager/QuickComms";
import DailySummary from "@/pages/market-manager/DailySummary";
import EmergencyProcedures from "@/pages/market-manager/EmergencyProcedures";
import TraderProfiles from "@/pages/market-manager/TraderProfiles";
import TraderChecks from "@/pages/market-manager/TraderChecks";
import TraderCheckForm from "@/pages/market-manager/TraderCheckForm";
import { useQuery } from "@tanstack/react-query";
import type { StaffMember } from "@shared/schema";

function OrganiserStaffProfile() {
  const { data: staffMembers = [] } = useQuery<StaffMember[]>({
    queryKey: ["/api/staff-members"],
    queryFn: async () => {
      const res = await fetch("/api/staff-members");
      if (!res.ok) return [];
      return res.json();
    },
  });
  const organiserStaff = staffMembers.find(s => s.role === "organiser") || staffMembers[0];
  if (!organiserStaff) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12 text-muted-foreground">No staff profile found. Please set up a staff member first.</div>
      </OrganiserLayout>
    );
  }
  return <StaffMyProfile staffId={organiserStaff.id} layout={OrganiserLayout} />;
}

function MarketManagerStaffProfile({ marketId }: { marketId: string }) {
  const { data: staffMembers = [] } = useQuery<StaffMember[]>({
    queryKey: ["/api/staff-members"],
    queryFn: async () => {
      const res = await fetch("/api/staff-members");
      if (!res.ok) return [];
      return res.json();
    },
  });
  const mmStaff = staffMembers.find(s => s.role === "market_manager") || staffMembers[0];
  if (!mmStaff) {
    return (
      <MarketManagerLayout>
        <div className="text-center py-12 text-muted-foreground">No staff profile found. Please set up a staff member first.</div>
      </MarketManagerLayout>
    );
  }
  return <StaffMyProfile staffId={mmStaff.id} layout={MarketManagerLayout} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Trader Routes */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/market/:id" component={MarketDetails} />
      <Route path="/market/:marketId/stall-map" component={TraderStallMap} />
      <Route path="/documents" component={Documents} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/staff-inductions" component={StaffInductions} />
      <Route path="/profile" component={Profile} />
      <Route path="/messages" component={Messages} />
      <Route path="/booking" component={Booking} />
      <Route path="/notifications" component={Notifications} />

      {/* Organiser Routes */}
      <Route path="/organiser" component={OrganiserDashboard} />
      <Route path="/organiser/dashboard" component={OrganiserDashboard} />
      <Route path="/organiser/traders" component={OrganiserTraders} />
      <Route path="/organiser/traders/:id" component={OrganiserTraderDetail} />
      <Route path="/organiser/markets" component={Markets} />
      <Route path="/organiser/events" component={OrganiserEvents} />
      <Route path="/organiser/market/:id" component={ManageMarket} />
      <Route path="/organiser/approvals" component={OrganiserApprovals} />
      <Route path="/organiser/stall-map" component={StallMapSelection} />
      <Route path="/organiser/stall-map/:categoryId" component={StallMap} />
      <Route path="/organiser/waitlist" component={Waitlist} />
      <Route path="/organiser/messaging" component={BulkMessaging} />
      <Route path="/organiser/interest-requests" component={OrganiserInterestRequests} />
      <Route path="/organiser/staffing" component={Staffing} />
      <Route path="/organiser/daily-summaries" component={DailySummaries} />
      <Route path="/organiser/scorecards" component={TraderScorecards} />
      <Route path="/organiser/scorecards/:id" component={TraderScorecardDetail} />
      <Route path="/organiser/my-profile">{() => <OrganiserStaffProfile />}</Route>

      {/* Setup Route */}
      <Route path="/setup" component={Setup} />

      {/* Staff Invite Route */}
      <Route path="/staff-invite/:token" component={StaffInvite} />

      {/* Trader Invite Route */}
      <Route path="/trader-invite/:token" component={TraderInvite} />

      {/* Market Manager Routes */}
      <Route path="/market-manager" component={MarketSelect} />
      <Route path="/market-manager/:marketId" component={MarketManagerDashboard} />
      <Route path="/market-manager/:marketId/opening" component={OpeningChecks} />
      <Route path="/market-manager/:marketId/closing" component={ClosingChecks} />
      <Route path="/market-manager/:marketId/traders" component={TraderCheckIn} />
      <Route path="/market-manager/:marketId/photos" component={SitePhotos} />
      <Route path="/market-manager/:marketId/diary" component={SiteDiary} />
      <Route path="/market-manager/:marketId/incidents" component={IncidentReporting} />
      <Route path="/market-manager/:marketId/stall-map" component={MMStallMap} />
      <Route path="/market-manager/:marketId/comms" component={QuickComms} />
      <Route path="/market-manager/:marketId/summary" component={DailySummary} />
      <Route path="/market-manager/:marketId/emergency" component={EmergencyProcedures} />
      <Route path="/market-manager/:marketId/trader-checks" component={TraderChecks} />
      <Route path="/market-manager/:marketId/trader-checks/:traderId" component={TraderCheckForm} />
      <Route path="/market-manager/:marketId/profiles" component={TraderProfiles} />
      <Route path="/market-manager/:marketId/my-profile">{(params: { marketId: string }) => <MarketManagerStaffProfile marketId={params.marketId} />}</Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
