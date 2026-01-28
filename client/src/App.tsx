import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Showcase from "@/pages/Showcase";
import Dashboard from "@/pages/Dashboard";
import Profile from "@/pages/Profile";
import StaffInductions from "@/pages/StaffInductions";
import Schedule from "@/pages/Schedule";
import MarketDetails from "@/pages/MarketDetails";
import TraderStallMap from "@/pages/TraderStallMap";
import Documents from "@/pages/Documents";
import Messages from "@/pages/Messages";
import Analytics from "@/pages/Analytics";
import ProductCatalog from "@/pages/ProductCatalog";
import Booking from "@/pages/Booking";
import Notifications from "@/pages/Notifications";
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
import OrganiserPerformanceNotes from "@/pages/organiser/OrganiserPerformanceNotes";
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
import NoShowTracking from "@/pages/market-manager/NoShowTracking";
import EquipmentLog from "@/pages/market-manager/EquipmentLog";
import DailySummary from "@/pages/market-manager/DailySummary";
import EmergencyProcedures from "@/pages/market-manager/EmergencyProcedures";
import TraderProfiles from "@/pages/market-manager/TraderProfiles";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Login} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/showcase" component={Showcase} />
      
      {/* Trader Routes */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/market/:id" component={MarketDetails} />
      <Route path="/market/:marketId/stall-map" component={TraderStallMap} />
      <Route path="/documents" component={Documents} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/staff-inductions" component={StaffInductions} />
      <Route path="/profile" component={Profile} />
      <Route path="/messages" component={Messages} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/products" component={ProductCatalog} />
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
      <Route path="/organiser/settings" component={OrganiserDashboard} />
      <Route path="/organiser/stall-map" component={StallMapSelection} />
      <Route path="/organiser/stall-map/:categoryId" component={StallMap} />
      <Route path="/organiser/waitlist" component={Waitlist} />
      <Route path="/organiser/messaging" component={BulkMessaging} />
      <Route path="/organiser/interest-requests" component={OrganiserInterestRequests} />
      <Route path="/organiser/performance" component={OrganiserPerformanceNotes} />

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
      <Route path="/market-manager/:marketId/no-shows" component={NoShowTracking} />
      <Route path="/market-manager/:marketId/equipment" component={EquipmentLog} />
      <Route path="/market-manager/:marketId/summary" component={DailySummary} />
      <Route path="/market-manager/:marketId/emergency" component={EmergencyProcedures} />
      <Route path="/market-manager/:marketId/profiles" component={TraderProfiles} />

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