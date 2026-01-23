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
  X,
  MessageSquare,
  BarChart3,
  Package,
  CalendarCheck,
  Bell
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MessageNotifications from "@/components/MessageNotifications";
import TraderNotifications from "@/components/TraderNotifications";
import { useLiveSync } from "@/hooks/useLiveSync";

interface LayoutProps {
  children: React.ReactNode;
}

interface Trader {
  id: string;
  businessName: string;
}

export default function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const currentTraderId = traders.find(t => t.businessName === "The Artisan Baker")?.id || traders[0]?.id;

  // Enable live sync for real-time updates
  useLiveSync({ traderId: currentTraderId });

  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["/api/trader-messages", currentTraderId, "count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/trader-messages/${currentTraderId}/count`);
      if (!res.ok) return 0;
      const data = await res.json();
      return data.count;
    },
    enabled: !!currentTraderId,
  });

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: Calendar, label: "Market Schedule", href: "/schedule" },
    { icon: CalendarCheck, label: "Stall Booking", href: "/booking" },
    { icon: Package, label: "Products", href: "/products" },
    { icon: BarChart3, label: "Analytics", href: "/analytics" },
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
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 lg:static border-r border-sidebar-border shadow-xl",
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

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm" 
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}>
                    <item.icon className="h-5 w-5" />
                    {item.label}
                    {item.badge && (
                      <Badge className="ml-auto bg-primary text-primary-foreground text-xs h-5 w-5 p-0 flex items-center justify-center rounded-full">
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
                AB
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-medium truncate">The Artisan Baker</p>
                <p className="text-xs opacity-70 truncate">john@artisanbaker.com</p>
              </div>
            </div>
            <Link href="/">
              <Button 
                variant="ghost" 
                className="w-full justify-start text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-accent"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <div className="lg:hidden p-4 border-b bg-white flex items-center justify-between shadow-sm sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <span className="font-serif font-bold text-primary">Real Food Portal</span>
          </div>
          {currentTraderId && <TraderNotifications traderId={currentTraderId} />}
        </div>

        <div className="flex-1 overflow-auto p-4 md:p-8 bg-muted/20">
          <div className="max-w-6xl mx-auto animate-in fade-in duration-500">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
