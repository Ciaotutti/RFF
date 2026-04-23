import { Link, useParams, useLocation } from "wouter";
import {
  ClipboardCheck,
  ClipboardList,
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
  PlayCircle,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import type { Market } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";
import { useMarketStartStatus } from "@/hooks/useMarketStartStatus";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useLiveSync } from "@/hooks/useLiveSync";
import AppLayout from "@/components/AppLayout";
import type { AppLayoutConfig } from "@/components/AppLayout";
import OfflineBanner from "@/components/OfflineBanner";
import { submitOfflineFirst } from "@/lib/offline/submit";
import { useToast } from "@/hooks/use-toast";
import { MarketStartGateProvider } from "@/hooks/useMarketStartGate";

const OrganiserNotifications = lazy(() => import("@/components/OrganiserNotifications"));

interface LayoutProps {
  children: React.ReactNode;
}

function formatLondonTime(d: Date): string {
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/London",
  });
}

export default function MarketManagerLayout({ children }: LayoutProps) {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const { user } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  useLiveSync({ isOrganiser: true, marketId });
  usePushNotifications();

  const { isStarted: isStartedRemote, startedAt: startedAtRemote, startedBy: startedByRemote, openingChecklistId, isLoading: startLoading, refetch, checkDate } = useMarketStartStatus(marketId);
  const [starting, setStarting] = useState(false);
  const [optimisticStart, setOptimisticStart] = useState<{ at: Date; by: string } | null>(null);

  const isStarted = isStartedRemote || !!optimisticStart;
  const startedAt = startedAtRemote || optimisticStart?.at || null;
  const startedBy = startedByRemote || optimisticStart?.by || null;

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
          { icon: ClipboardList, label: "Trader Checks", href: `${basePath}/trader-checks` },
          { icon: ClipboardCheck, label: "Site Checklist", href: `${basePath}/checklist` },
          { icon: BookOpen, label: "Site Diary", href: `${basePath}/diary` },
          { icon: MessageSquare, label: "Quick Comms", href: `${basePath}/comms` },
          { icon: FileText, label: "Documents", href: `${basePath}/documents` },
          { icon: FileText, label: "Daily Summary", href: `${basePath}/summary` },
          { icon: Shield, label: "Emergency", href: `${basePath}/emergency` },
          { icon: Wrench, label: "Equipment", href: `${basePath}/equipment` },
          { icon: UserCircle, label: "My Profile", href: `${basePath}/my-profile` },
        ],
    mobileNavItems: isCancelled
      ? [{ icon: Home, label: "Home", href: basePath }]
      : [
          { icon: Home, label: "Home", href: basePath },
          { icon: ClipboardList, label: "Traders", href: `${basePath}/trader-checks` },
          { icon: ClipboardCheck, label: "Checklist", href: `${basePath}/checklist` },
          { icon: BookOpen, label: "Diary", href: `${basePath}/diary` },
        ],
  };

  if (isCancelled) {
    return (
      <AppLayout config={config}>
        {cancelledContent}
        <OfflineBanner />
      </AppLayout>
    );
  }

  const isChecklistPage = location === `${basePath}/checklist`;
  const showStartGate = !startLoading && !isStarted;

  async function handleStartMarket() {
    if (starting) return;
    setStarting(true);
    const startedByName = user?.name || user?.email || "Market Manager";
    const nowIso = new Date().toISOString();
    const isPatch = !!openingChecklistId;
    const correlationId = `checklist:${marketId}:${checkDate}:opening`;

    setOptimisticStart({ at: new Date(nowIso), by: startedByName });

    try {
      const result = await submitOfflineFirst({
        kind: isPatch ? `checklist:opening:start` : `checklist:opening:create`,
        url: isPatch
          ? `/api/checklists/${openingChecklistId}`
          : `/api/markets/${marketId}/checklists`,
        method: isPatch ? "PATCH" : "POST",
        marketId,
        jsonBody: isPatch
          ? { startedAt: nowIso, startedBy: startedByName }
          : {
              type: "opening",
              items: JSON.stringify({ checkedItems: [], itemStatuses: {}, notes: {}, generalNotes: "" }),
              marketId,
              checkDate,
              startedAt: nowIso,
              startedBy: startedByName,
            },
        description: "Start market",
        tempId: correlationId,
      });
      if (!result.ok) throw new Error(result.error || "Failed to start market");
      toast({
        title: result.queued ? "Market start saved" : "Market started",
        description: result.queued
          ? "Saved locally — will sync when back online."
          : `Opened at ${formatLondonTime(new Date(nowIso))} by ${startedByName}.`,
      });
      if (!result.queued) {
        await queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/checklists/opening`] });
        await refetch();
      }
    } catch (err) {
      await refetch();
      toast({
        title: "Couldn't start market",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setStarting(false);
    }
  }

  const startBanner = showStartGate ? (
    <div className="border-b border-amber-300 bg-amber-50 dark:bg-amber-950/30" data-testid="banner-start-market">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 max-w-7xl mx-auto">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-amber-200 dark:bg-amber-800 flex items-center justify-center shrink-0">
            <PlayCircle className="h-5 w-5 text-amber-800 dark:text-amber-100" />
          </div>
          <div>
            <p className="font-semibold text-amber-900 dark:text-amber-100" data-testid="text-start-banner-title">
              Market not started yet
            </p>
            <p className="text-sm text-amber-800/80 dark:text-amber-100/80">
              Tap Start Market to record who opened the market today. Write actions are disabled until then.
            </p>
          </div>
        </div>
        <Button
          size="lg"
          onClick={handleStartMarket}
          disabled={starting}
          className="gap-2 bg-amber-600 hover:bg-amber-700 text-white shrink-0"
          data-testid="button-start-market"
        >
          <PlayCircle className="h-5 w-5" />
          {starting ? "Starting…" : "Start Market"}
        </Button>
      </div>
    </div>
  ) : null;

  const startedLine = isStarted && startedAt ? (
    <div className="px-4 py-2 text-sm text-muted-foreground border-b border-border bg-muted/30" data-testid="text-market-started">
      Market opened at {formatLondonTime(startedAt)}{startedBy ? ` by ${startedBy}` : ""}.
    </div>
  ) : null;

  return (
    <AppLayout config={config}>
      {startBanner}
      {startedLine}
      <MarketStartGateProvider value={{ isStarted, isLoading: startLoading }}>
        {children}
      </MarketStartGateProvider>
      <OfflineBanner />
    </AppLayout>
  );
}
