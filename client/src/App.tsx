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
import StaffInductions from "@/pages/StaffInductions";
import Schedule from "@/pages/Schedule";
import MarketDetails from "@/pages/MarketDetails";
import Documents from "@/pages/Documents";
// Organiser Pages
import OrganiserDashboard from "@/pages/organiser/OrganiserDashboard";
import OrganiserTraders from "@/pages/organiser/OrganiserTraders";
import OrganiserEvents from "@/pages/organiser/OrganiserEvents";
import OrganiserTraderDetail from "@/pages/organiser/OrganiserTraderDetail";
import ManageMarket from "@/pages/organiser/ManageMarket";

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
      <Route path="/documents" component={Documents} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/staff-inductions" component={StaffInductions} />
      <Route path="/profile" component={Dashboard} />

      {/* Organiser Routes */}
      <Route path="/organiser/dashboard" component={OrganiserDashboard} />
      <Route path="/organiser/traders" component={OrganiserTraders} />
      <Route path="/organiser/traders/:id" component={OrganiserTraderDetail} />
      <Route path="/organiser/events" component={OrganiserEvents} />
      <Route path="/organiser/market/:id" component={ManageMarket} />
      <Route path="/organiser/approvals" component={OrganiserDashboard} />
      <Route path="/organiser/settings" component={OrganiserDashboard} />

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
