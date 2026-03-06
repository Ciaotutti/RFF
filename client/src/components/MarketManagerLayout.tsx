import { Link, useLocation, useParams, useSearch } from "wouter";
import { cn } from "@/lib/utils";
import { 
  ClipboardCheck, 
  ClipboardList,
  ClipboardX, 
  UserCheck,
  Users, 
  Camera, 
  BookOpen, 
  LayoutDashboard,
  Menu,
  LogOut,
  Bell,
  Search,
  Sun,
  AlertTriangle,
  AlertCircle,
  Grid3X3,
  MessageSquare,
  FileText,
  Shield,
  User,
  UserCircle,
  ChevronDown,
  Loader2,
  ArrowRightLeft
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { Market } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

interface LayoutProps {
  children: React.ReactNode;
}

export default function MarketManagerLayout({ children }: LayoutProps) {
  const [location] = useLocation();
  const searchString = useSearch();
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  const { data: market, isLoading: marketLoading } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const basePath = `/market-manager/${marketId}`;
  
  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: basePath },
    { icon: UserCheck, label: "Shift Sign In/Out", href: `${basePath}/shift` },
    { icon: ClipboardCheck, label: "Opening Checks", href: `${basePath}/opening` },
    { icon: ClipboardX, label: "Closing Checks", href: `${basePath}/closing` },
    { icon: Users, label: "Trader Check-In", href: `${basePath}/traders` },
    { icon: Camera, label: "Site Photos", href: `${basePath}/photos` },
    { icon: BookOpen, label: "Site Diary", href: `${basePath}/diary` },
    { icon: AlertTriangle, label: "Incidents", href: `${basePath}/incidents` },
    { icon: Grid3X3, label: "Stall Map", href: `${basePath}/stall-map` },
    { icon: MessageSquare, label: "Quick Comms", href: `${basePath}/comms` },
    { icon: FileText, label: "Daily Summary", href: `${basePath}/summary` },
    { icon: Shield, label: "Emergency", href: `${basePath}/emergency` },
    { icon: ClipboardList, label: "Trader Checks", href: `${basePath}/trader-checks` },
    { icon: AlertCircle, label: "Issues Dashboard", href: `${basePath}/trader-checks?view=issues` },
    { icon: User, label: "Trader Profiles", href: `${basePath}/profiles` },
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
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 lg:static border-r border-sidebar-border shadow-xl flex flex-col",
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
            const [itemPath, itemQuery] = item.href.split("?");
            const currentFullPath = location + (searchString ? `?${searchString}` : "");
            let isActive: boolean;
            if (itemQuery) {
              isActive = currentFullPath === item.href;
            } else {
              const pathMatch = location === itemPath || 
                (itemPath !== "/market-manager" && location.startsWith(itemPath + "/"));
              isActive = pathMatch && !searchString?.includes("view=");
            }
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

        <div className="px-4 pb-2">
          <Link href="/organiser/dashboard">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-sidebar-accent/30 border border-sidebar-border/50 hover:bg-sidebar-accent hover:border-sidebar-border transition-all cursor-pointer" data-testid="link-switch-organiser">
              <ArrowRightLeft className="h-4 w-4 text-secondary" />
              <div>
                <p className="text-sm font-medium text-sidebar-foreground">Organiser Portal</p>
                <p className="text-sm text-sidebar-foreground/60">Switch portal</p>
              </div>
            </div>
          </Link>
        </div>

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
        <header className="h-16 border-b bg-background flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden" onClick={() => setSidebarOpen(true)} data-testid="button-mobile-menu">
              <Menu className="h-6 w-6" />
            </Button>
            <div className="relative hidden md:block w-96">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search traders, photos, diary entries..." 
                className="pl-9 bg-muted/50 border-transparent focus:bg-background focus:border-input transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="hidden sm:flex gap-1 border-amber-200 text-amber-700 bg-amber-50">
              <Sun className="h-3 w-3" />
              Market Open
            </Badge>
            <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
              <Bell className="h-5 w-5" />
              <span className="absolute top-2 right-2 h-2 w-2 bg-red-500 rounded-full" />
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
