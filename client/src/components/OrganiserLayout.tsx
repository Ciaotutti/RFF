import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  FileText, 
  LogOut,
  Menu,
  Search,
  Map,
  ClipboardList,
  ClipboardCheck,
  MessageSquare,
  Store,
  Inbox,
  UserPlus,
  User,
  Star,
  ArrowRightLeft,
  Home,
  History,
  ShieldCheck
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import OrganiserNotifications from "@/components/OrganiserNotifications";
import ActivityLogSidebar from "@/components/ActivityLogSidebar";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";

interface LayoutProps {
  children: React.ReactNode;
}

export default function OrganiserLayout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  useLiveSync({ isOrganiser: true });
  usePushNotifications();

  const { data: pendingApplications = [] } = useQuery<{ id: string }[]>({
    queryKey: ['/api/trader-applications', 'pending'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=pending');
      return res.json();
    }
  });

  const { data: unreadConvoData } = useQuery<{ count: number }>({
    queryKey: ['/api/conversations/organiser/unread-count'],
    queryFn: async () => {
      const res = await fetch('/api/conversations/organiser/unread-count');
      if (!res.ok) return { count: 0 };
      return res.json();
    },
    refetchInterval: 30000,
  });

  const unreadMessageCount = unreadConvoData?.count || 0;

  const navItems = [
    { icon: LayoutDashboard, label: "Overview", href: "/organiser/dashboard" },
    { icon: Users, label: "Traders", href: "/organiser/traders" },
    { icon: Store, label: "Market Categories", href: "/organiser/markets" },
    { icon: Calendar, label: "Market Schedule", href: "/organiser/events" },
    { icon: Map, label: "Stall Map", href: "/organiser/stall-map" },
    { icon: ClipboardList, label: "Waitlist", href: "/organiser/waitlist", badge: pendingApplications.length > 0 ? pendingApplications.length : undefined },
    { icon: Inbox, label: "Interest Requests", href: "/organiser/interest-requests" },
    { icon: MessageSquare, label: "Messaging", href: "/organiser/messaging", badge: unreadMessageCount > 0 ? unreadMessageCount : undefined },
    { icon: FileText, label: "Approvals", href: "/organiser/approvals" },
    { icon: ClipboardCheck, label: "Daily Summaries", href: "/organiser/daily-summaries" },
    { icon: History, label: "Checklist History", href: "/organiser/checklist-history" },
    { icon: ShieldCheck, label: "H&S Checklist", href: "/organiser/hs-checklist" },
    { icon: ClipboardCheck, label: "Site Checks", href: "/organiser/site-checks" },
    { icon: Star, label: "Scorecards", href: "/organiser/scorecards" },
    { icon: UserPlus, label: "Staffing", href: "/organiser/staffing" },
    { icon: User, label: "My Profile", href: "/organiser/my-profile" },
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
            <span className="leading-none">Real Food<br/><span className="text-sm font-sans font-normal opacity-80 text-secondary">Organiser</span></span>
          </h1>
        </div>

        <nav className="flex-1 overflow-auto p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.startsWith(item.href);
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
          <Link href="/market-manager">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-sidebar-accent/30 border border-sidebar-border/50 hover:bg-sidebar-accent hover:border-sidebar-border transition-all cursor-pointer mb-1" data-testid="link-switch-market-manager">
              <ArrowRightLeft className="h-4 w-4 text-secondary" />
              <div>
                <p className="text-sm font-medium text-sidebar-foreground">Market Manager</p>
                <p className="text-sm text-sidebar-foreground/60">Switch portal</p>
              </div>
            </div>
          </Link>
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
            <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden text-white hover:bg-white/20" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2 lg:hidden">
              <img 
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                alt="Logo" 
                className="h-7 w-7 brightness-0 invert" 
              />
              <span className="font-serif font-bold text-white">Organiser</span>
            </div>
            <div className="relative hidden md:block w-96">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-white/50" />
              <Input 
                placeholder="Search traders, documents, or events..." 
                aria-label="Search traders, documents, or events"
                className="pl-9 bg-white/15 border-white/20 text-white placeholder:text-white/50 focus:bg-white/25 focus:border-white/40 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-4 [&_button]:text-white [&_button]:hover:bg-white/20">
            <OrganiserNotifications />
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
              { icon: Home, label: "Home", href: "/organiser/dashboard" },
              { icon: Users, label: "Traders", href: "/organiser/traders" },
              { icon: Store, label: "Schedule", href: "/organiser/events" },
              { icon: MessageSquare, label: "Messages", href: "/organiser/messaging" },
              { icon: FileText, label: "Approvals", href: "/organiser/approvals" },
            ].map((item) => {
              const isActive = location.startsWith(item.href);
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

      <ActivityLogSidebar />
    </div>
  );
}
