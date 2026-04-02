import { Link, useLocation, useParams } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ClipboardCheck, 
  ClipboardList,
  UserCheck,
  
  BookOpen, 
  LayoutDashboard,
  Menu,
  LogOut,
  Bell,
  Search,
  Grid3X3,
  MessageSquare,
  FileText,
  Shield,
  UserCircle,
  ChevronDown,
  Loader2,
  Wrench,
  Home,
  ArrowRightLeft
} from "lucide-react";
import { useState, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Market } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
const OrganiserNotifications = lazy(() => import("@/components/OrganiserNotifications"));

interface LayoutProps {
  children: React.ReactNode;
}

export default function MarketManagerLayout({ children }: LayoutProps) {
  const [location] = useLocation();
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  usePushNotifications();

  const { data: market, isLoading: marketLoading } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const basePath = `/market-manager/${marketId}`;
  
  const navItems: { icon: typeof LayoutDashboard; label: string; href: string; badge?: string | number }[] = [
    { icon: LayoutDashboard, label: "Dashboard", href: basePath },
    { icon: UserCheck, label: "Shift Sign In/Out", href: `${basePath}/shift` },
    { icon: ClipboardCheck, label: "Site Checklist", href: `${basePath}/checklist` },
    { icon: BookOpen, label: "Site Diary", href: `${basePath}/diary` },
    // { icon: Grid3X3, label: "Stall Map", href: `${basePath}/stall-map` },
    { icon: MessageSquare, label: "Quick Comms", href: `${basePath}/comms` },
    { icon: FileText, label: "Documents", href: `${basePath}/documents` },
    { icon: FileText, label: "Daily Summary", href: `${basePath}/summary` },
    { icon: Shield, label: "Emergency", href: `${basePath}/emergency` },
    { icon: ClipboardList, label: "Trader Checks", href: `${basePath}/trader-checks` },
    { icon: Wrench, label: "Equipment", href: `${basePath}/equipment` },
    { icon: UserCircle, label: "My Profile", href: `${basePath}/my-profile` },
  ];

  return (
    <div className="min-h-screen bg-muted/20 flex font-sans text-foreground">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 lg:static lg:sticky lg:top-0 lg:h-screen border-r border-sidebar-border shadow-xl flex flex-col pt-[env(safe-area-inset-top)]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-sidebar-border">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-sidebar-primary-foreground flex items-center gap-2">
            <img 
              src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
              alt="Logo" 
              className="h-8 w-8 brightness-0 invert" 
            />
            <span className="leading-none">Real Food<br/><span className="text-sm font-sans font-normal opacity-80 text-secondary">Manager</span></span>
          </h1>
        </div>

        {/* Today's Market Info */}
        <div className="px-4 py-3 border-b border-sidebar-border">
          <Link href="/market-manager">
            <div className="px-3 py-2 rounded-md bg-sidebar-accent/50 hover:bg-sidebar-accent transition-colors cursor-pointer">
              <p className="text-sm text-sidebar-foreground/60 uppercase tracking-wide">Current Market</p>
              <p className="text-sm font-medium text-sidebar-foreground mt-0.5">
                {marketLoading ? "Loading..." : (market?.name || "Unknown Market")}
              </p>
              <p className="text-sm text-sidebar-foreground/70 underline mt-1">Switch Market →</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-auto p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href || 
              (item.href !== basePath && location.startsWith(item.href + "/"));
            return (
              <Link 
                key={item.href} 
                href={item.href} 
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium transition-all duration-200",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
                {item.badge && (
                  <Badge className="ml-auto bg-amber-500 hover:bg-amber-600 text-white border-0">{item.badge}</Badge>
                )}
              </Link>
            );
          })}
        </nav>


        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-3 rounded-md bg-sidebar-accent/50 mb-3">
            <div className="h-8 w-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold">
              {user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user?.name || 'Not signed in'}</p>
              <p className="text-sm opacity-70 truncate">{user?.email || ''}</p>
            </div>
          </div>
          {user?.role === "organiser" && (
            <Link href="/organiser/dashboard">
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-sidebar-accent/30 border border-sidebar-border/50 hover:bg-sidebar-accent hover:border-sidebar-border transition-all cursor-pointer mb-1" data-testid="link-switch-organiser">
                <ArrowRightLeft className="h-4 w-4 text-secondary" />
                <div>
                  <p className="text-sm font-medium text-sidebar-foreground">Organiser</p>
                  <p className="text-sm text-sidebar-foreground/60">Switch portal</p>
                </div>
              </div>
            </Link>
          )}
          <Button 
            variant="ghost" 
            className="w-full justify-start text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-accent"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="min-h-16 bg-gradient-to-r from-primary to-primary/85 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30 pt-[env(safe-area-inset-top)] shadow-md">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden text-white hover:bg-white/20" onClick={() => setSidebarOpen(true)} data-testid="button-mobile-menu">
              <Menu className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2 lg:hidden">
              <img 
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                alt="Logo" 
                className="h-7 w-7 brightness-0 invert" 
              />
              <span className="font-serif font-bold text-white">Manager</span>
            </div>
            <div className="relative hidden md:block w-96">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-white/50" />
              <Input 
                placeholder="Search traders, diary entries..." 
                aria-label="Search traders, diary entries"
                className="pl-9 bg-white/15 border-white/20 text-white placeholder:text-white/50 focus:bg-white/25 focus:border-white/40 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-4 [&_button]:text-white [&_button]:hover:bg-white/20">
            <Suspense fallback={<Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>}>
              <OrganiserNotifications />
            </Suspense>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8 bg-muted/40 pb-[max(5rem,calc(4rem+env(safe-area-inset-bottom)))] lg:pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-r from-primary to-primary/85 shadow-[0_-2px_10px_rgba(0,0,0,0.15)] pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-around h-16">
            {[
              { icon: Home, label: "Home", href: basePath },
              { icon: ClipboardList, label: "Traders", href: `${basePath}/trader-checks` },
              { icon: UserCheck, label: "Shifts", href: `${basePath}/shift` },
              { icon: BookOpen, label: "Diary", href: `${basePath}/diary` },
            ].map((item) => {
              const isActive = item.href === basePath ? location === basePath : location.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center gap-1 flex-1 h-full" onClick={() => setSidebarOpen(false)}>
                  <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "text-white/60")} />
                  <span className={cn("text-[10px] font-medium", isActive ? "text-white" : "text-white/60")}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </main>
    </div>
  );
}
