import { Link, useParams } from "wouter";
import {
  ClipboardCheck,
  ClipboardList,
  UserCheck,
  BookOpen,
  LayoutDashboard,
  MessageSquare,
  FileText,
  Shield,
  UserCircle,
  Wrench,
  Home,
  Bell,
  XCircle,
} from "lucide-react";
import { lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import type { Market } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useLiveSync } from "@/hooks/useLiveSync";
import AppLayout from "@/components/AppLayout";
import type { AppLayoutConfig } from "@/components/AppLayout";

const OrganiserNotifications = lazy(() => import("@/components/OrganiserNotifications"));

interface LayoutProps {
  children: React.ReactNode;
}

export default function MarketManagerLayout({ children }: LayoutProps) {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const { user } = useAuth();
  useLiveSync({ isOrganiser: true, marketId });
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
  const isCancelled = market?.status === 'cancelled';

  const cancelledContent = (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
      <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-8 max-w-md text-center" data-testid="cancelled-market-notice">
        <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">Market Cancelled</h2>
        <p className="text-muted-foreground mb-1 font-medium">{market?.name}</p>
        <p className="text-muted-foreground mb-6">This market has been cancelled and is no longer available for management.</p>
        <Link href="/market-manager" className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:bg-primary/90" data-testid="link-back-to-markets">
          Back to Markets
        </Link>
      </div>
    </div>
  );

  const config: AppLayoutConfig = {
    subtitle: "Manager",
    mobileTitle: "Manager",
    searchPlaceholder: "Search traders, diary entries...",
    headerNotifications: (
      <Suspense fallback={<Button variant="ghost" size="icon"><Bell className="h-5 w-5" /></Button>}>
        <OrganiserNotifications />
      </Suspense>
    ),
    sidebarAboveNav: (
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
    ),
    portalSwitch: user?.role === "organiser" ? {
      label: "Organiser",
      sublabel: "Switch portal",
      href: "/organiser/dashboard",
      testId: "link-switch-organiser",
    } : null,
    isActive: (location, href) =>
      location === href || (href !== basePath && location.startsWith(href + "/")),
    navItems: isCancelled
      ? [{ icon: LayoutDashboard, label: "Dashboard", href: basePath }]
      : [
          { icon: LayoutDashboard, label: "Dashboard", href: basePath },
          { icon: UserCheck, label: "Shift Sign In/Out", href: `${basePath}/shift` },
          { icon: ClipboardCheck, label: "Site Checklist", href: `${basePath}/checklist` },
          { icon: BookOpen, label: "Site Diary", href: `${basePath}/diary` },
          { icon: MessageSquare, label: "Quick Comms", href: `${basePath}/comms` },
          { icon: FileText, label: "Documents", href: `${basePath}/documents` },
          { icon: FileText, label: "Daily Summary", href: `${basePath}/summary` },
          { icon: Shield, label: "Emergency", href: `${basePath}/emergency` },
          { icon: ClipboardList, label: "Trader Checks", href: `${basePath}/trader-checks` },
          { icon: Wrench, label: "Equipment", href: `${basePath}/equipment` },
          { icon: UserCircle, label: "My Profile", href: `${basePath}/my-profile` },
        ],
    mobileNavItems: isCancelled
      ? [{ icon: Home, label: "Home", href: basePath }]
      : [
          { icon: Home, label: "Home", href: basePath },
          { icon: ClipboardList, label: "Traders", href: `${basePath}/trader-checks` },
          { icon: UserCheck, label: "Shifts", href: `${basePath}/shift` },
          { icon: BookOpen, label: "Diary", href: `${basePath}/diary` },
        ],
  };

  return <AppLayout config={config}>{isCancelled ? cancelledContent : children}</AppLayout>;
}
