import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Calendar, 
  FileText, 
  User, 
  LogOut,
  Menu,
  MessageSquare,
  CalendarCheck,
  Bell,
  Home
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MessageNotifications from "@/components/MessageNotifications";
import TraderNotifications from "@/components/TraderNotifications";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  const currentTraderId = user?.entityId;

  useLiveSync({ traderId: currentTraderId });
  usePushNotifications();

  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["/api/conversations/trader", currentTraderId, "unread-count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/conversations/trader/${currentTraderId}/unread-count`);
      if (!res.ok) return 0;
      const data = await res.json();
      return data.count;
    },
    enabled: !!currentTraderId,
  });

  const { data: pendingInviteCount = 0 } = useQuery<number>({
    queryKey: ["/api/invitations/trader", currentTraderId, "pending-count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/invitations/trader/${currentTraderId}`);
      if (!res.ok) return 0;
      const invitations = await res.json();
      return Array.isArray(invitations) ? invitations.filter((i: any) => i.status === 'pending').length : 0;
    },
    enabled: !!currentTraderId,
  });

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: Calendar, label: "Schedule", href: "/schedule" },
    { icon: CalendarCheck, label: "Stall Booking", href: "/booking", badge: pendingInviteCount > 0 ? pendingInviteCount : undefined },
    { icon: MessageSquare, label: "Messages", href: "/messages", badge: unreadCount > 0 ? unreadCount : undefined },
    { icon: Bell, label: "Notifications", href: "/notifications" },
    { icon: FileText, label: "Documents", href: "/documents" },
    { icon: User, label: "Profile", href: "/profile" },
  ];

  return (
    <div className="min-h-screen bg-background flex font-sans text-foreground">
      <MessageNotifications />
      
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
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 lg:static lg:sticky lg:top-0 lg:h-screen border-r border-sidebar-border shadow-xl pt-[env(safe-area-inset-top)]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-sidebar-border">
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-2xl font-bold tracking-tight text-sidebar-primary-foreground flex items-center gap-2">
                <img 
                  src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                  alt="Logo" 
                  className="h-8 w-8 brightness-0 invert" 
                />
                <span className="leading-none">Real Food<br/><span className="text-sm font-sans font-normal opacity-80">Trader Portal</span></span>
              </h1>
              {currentTraderId && <TraderNotifications traderId={currentTraderId} />}
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium transition-all duration-200",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}
                onClick={() => setSidebarOpen(false)}>
                    <item.icon className="h-5 w-5" />
                    {item.label}
                    {item.badge && (
                      <Badge className="ml-auto bg-primary text-primary-foreground text-xs h-5 w-5 p-0 flex items-center justify-center rounded-full" data-testid={`badge-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
                        {item.badge}
                      </Badge>
                    )}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-sidebar-border">
            <div className="flex items-center gap-3 px-3 py-3 rounded-md bg-sidebar-accent/50 mb-3">
              <div className="h-8 w-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary font-bold">
                {user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '?'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium truncate" data-testid="text-user-name">{user?.name || 'Trader'}</p>
                <p className="text-sm opacity-70 truncate" data-testid="text-user-email">{user?.email || ''}</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              className="w-full justify-start text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-accent"
              onClick={() => logout()}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <div className="lg:hidden px-4 py-3 bg-gradient-to-r from-primary to-primary/85 flex items-center justify-between shadow-md sticky top-0 z-30 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" aria-label="Open menu" className="text-white hover:bg-white/20" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-2">
              <img 
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                alt="Logo" 
                className="h-7 w-7 brightness-0 invert" 
              />
              <span className="font-serif font-bold text-white">Real Food Portal</span>
            </div>
          </div>
          {currentTraderId && <div className="[&_button]:text-white [&_button]:hover:bg-white/20"><TraderNotifications traderId={currentTraderId} /></div>}
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex min-h-12 bg-gradient-to-r from-primary to-primary/85 items-center justify-between px-8">
          <div className="flex items-center gap-2">
            <span className="text-white/70 text-sm">Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</span>
          </div>
          {currentTraderId && <div className="[&_button]:text-white [&_button]:hover:bg-white/20"><TraderNotifications traderId={currentTraderId} /></div>}
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8 bg-muted/40 pb-[max(5rem,calc(4rem+env(safe-area-inset-bottom)))] lg:pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="max-w-6xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-r from-primary to-primary/85 shadow-[0_-2px_10px_rgba(0,0,0,0.15)] pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-around h-16">
            {[
              { icon: Home, label: "Home", href: "/dashboard" },
              { icon: Calendar, label: "Schedule", href: "/schedule" },
              { icon: MessageSquare, label: "Messages", href: "/messages" },
              { icon: FileText, label: "Docs", href: "/documents" },
              { icon: User, label: "Profile", href: "/profile" },
            ].map((item) => {
              const isActive = location === item.href || location.startsWith(item.href + "/");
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
