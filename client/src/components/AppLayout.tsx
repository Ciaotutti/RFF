import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import {
  LogOut,
  Menu,
  Search,
  Home,
  ArrowRightLeft,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  icon: LucideIcon;
  label: string;
  href: string;
  badge?: string | number;
}

export interface PortalSwitchConfig {
  label: string;
  sublabel: string;
  href: string;
  testId: string;
}

export interface AppLayoutConfig {
  subtitle: string;
  mobileTitle: string;
  navItems: NavItem[];
  mobileNavItems: NavItem[];
  isActive: (location: string, itemHref: string) => boolean;
  searchPlaceholder?: string;
  headerNotifications?: React.ReactNode;
  sidebarHeaderExtra?: React.ReactNode;
  sidebarAboveNav?: React.ReactNode;
  portalSwitch?: PortalSwitchConfig | null;
  beforeContent?: React.ReactNode;
  afterLayout?: React.ReactNode;
  contentMaxWidth?: string;
  badgeClassName?: string;
  headerVariant?: 'unified' | 'split';
  desktopHeaderContent?: React.ReactNode;
  avatarClassName?: string;
}

interface AppLayoutProps {
  children: React.ReactNode;
  config: AppLayoutConfig;
}

export default function AppLayout({ children, config }: AppLayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();

  const badgeCls = config.badgeClassName || "ml-auto bg-amber-500 hover:bg-amber-600 text-white border-0";
  const maxWidth = config.contentMaxWidth || "max-w-7xl";
  const avatarCls = config.avatarClassName || "h-8 w-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold";

  const userInitials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <div className="min-h-screen bg-muted/20 flex font-sans text-foreground">
      {config.beforeContent}

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 lg:static lg:sticky lg:top-0 lg:h-screen border-r border-sidebar-border shadow-xl flex flex-col pt-[env(safe-area-inset-top)]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-sidebar-primary-foreground flex items-center gap-2">
              <img
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg"
                alt="Logo"
                className="h-8 w-8 brightness-0 invert"
              />
              <span className="leading-none">Real Food<br/><span className="text-sm font-sans font-normal opacity-80 text-secondary">{config.subtitle}</span></span>
            </h1>
            {config.sidebarHeaderExtra}
          </div>
        </div>

        {config.sidebarAboveNav}

        <nav className="flex-1 overflow-auto p-4 space-y-1">
          {config.navItems.map((item) => {
            const active = config.isActive(location, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
                )}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={() => setSidebarOpen(false)}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
                {item.badge && (
                  <Badge className={badgeCls}>{item.badge}</Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 px-3 py-3 rounded-md bg-sidebar-accent/50 mb-3">
            <div className={avatarCls}>
              {userInitials}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate" data-testid="text-user-name">{user?.name || 'Not signed in'}</p>
              <p className="text-sm opacity-70 truncate" data-testid="text-user-email">{user?.email || ''}</p>
            </div>
          </div>
          {config.portalSwitch && (
            <Link href={config.portalSwitch.href}>
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-sidebar-accent/30 border border-sidebar-border/50 hover:bg-sidebar-accent hover:border-sidebar-border transition-all cursor-pointer mb-1" data-testid={config.portalSwitch.testId}>
                <ArrowRightLeft className="h-4 w-4 text-secondary" />
                <div>
                  <p className="text-sm font-medium text-sidebar-foreground">{config.portalSwitch.label}</p>
                  <p className="text-sm text-sidebar-foreground/60">{config.portalSwitch.sublabel}</p>
                </div>
              </div>
            </Link>
          )}
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground/70 hover:text-white hover:bg-sidebar-accent"
            onClick={() => logout()}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {config.headerVariant === 'split' ? (
          <>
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
                  <span className="font-serif font-bold text-white">{config.mobileTitle}</span>
                </div>
              </div>
              {config.headerNotifications && (
                <div className="[&_button]:text-white [&_button]:hover:bg-white/20">
                  {config.headerNotifications}
                </div>
              )}
            </div>
            <div className="hidden lg:flex min-h-12 bg-gradient-to-r from-primary to-primary/85 items-center justify-between px-8">
              <div className="flex items-center gap-2">
                {config.desktopHeaderContent || (
                  <span className="text-white/70 text-sm">Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</span>
                )}
              </div>
              {config.headerNotifications && (
                <div className="[&_button]:text-white [&_button]:hover:bg-white/20">
                  {config.headerNotifications}
                </div>
              )}
            </div>
          </>
        ) : (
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
                <span className="font-serif font-bold text-white">{config.mobileTitle}</span>
              </div>
              {config.searchPlaceholder && (
                <div className="relative hidden md:block w-96">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-white/50" />
                  <Input
                    placeholder={config.searchPlaceholder}
                    aria-label={config.searchPlaceholder}
                    className="pl-9 bg-white/15 border-white/20 text-white placeholder:text-white/50 focus:bg-white/25 focus:border-white/40 transition-all"
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 [&_button]:text-white [&_button]:hover:bg-white/20">
              {config.headerNotifications}
            </div>
          </header>
        )}

        <div className={cn(
          "flex-1 overflow-auto p-4 md:p-8 bg-muted/40 pb-[max(5rem,calc(4rem+env(safe-area-inset-bottom)))] lg:pb-[max(1rem,env(safe-area-inset-bottom))]"
        )}>
          <div className={cn(maxWidth, "mx-auto animate-in fade-in duration-500")}>
            {children}
          </div>
        </div>

        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-r from-primary to-primary/85 shadow-[0_-2px_10px_rgba(0,0,0,0.15)] pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center justify-around h-16">
            {config.mobileNavItems.map((item) => {
              const active = config.isActive(location, item.href);
              return (
                <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center gap-1 flex-1 h-full" onClick={() => setSidebarOpen(false)}>
                  <item.icon className={cn("h-5 w-5", active ? "text-white" : "text-white/60")} />
                  <span className={cn("text-[10px] font-medium", active ? "text-white" : "text-white/60")}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </main>

      {config.afterLayout}
    </div>
  );
}
