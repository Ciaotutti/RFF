import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ClipboardCheck, 
  Users, 
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  XCircle,
  UserCheck,
  BookOpen,
  Phone,
  LogIn,
  MessageSquare,
  MapPin
} from "lucide-react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, TraderCheckIn, TraderMarketInvitation, Trader, MarketChecklist } from "@shared/schema";

interface IssueSummary {
  traderId: string;
  open: number;
  escalated: number;
  resolved: number;
}

export default function MarketManagerDashboard() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const basePath = `/market-manager/${marketId}`;
  const [statsExpanded, setStatsExpanded] = useState(false);

  const { data: market } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const { data: checkIns = [] } = useQuery<TraderCheckIn[]>({
    queryKey: [`/api/markets/${marketId}/check-ins`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
  });

  const { data: invitations = [] } = useQuery<TraderMarketInvitation[]>({
    queryKey: [`/api/invitations/market/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/market/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch invitations");
      return res.json();
    },
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) throw new Error("Failed to fetch traders");
      return res.json();
    },
  });

  const { data: issueSummary = [] } = useQuery<IssueSummary[]>({
    queryKey: ["/api/markets", marketId, "issues-summary"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/issues/summary`);
      if (!res.ok) throw new Error("Failed to fetch issue summary");
      return res.json();
    },
  });

  const { data: checklists = [] } = useQuery<MarketChecklist[]>({
    queryKey: [`/api/markets/${marketId}/checklists`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/checklists`);
      if (!res.ok) throw new Error("Failed to fetch checklists");
      return res.json();
    },
  });

  const openingChecklist = checklists.find(c => c.type === "opening");
  const closingChecklist = checklists.find(c => c.type === "closing");
  const openingComplete = !!openingChecklist?.completedAt;
  const closingComplete = !!closingChecklist?.completedAt;

  const totalOpenIssues = issueSummary.reduce((sum, s) => sum + s.open, 0);
  const totalEscalatedIssues = issueSummary.reduce((sum, s) => sum + s.escalated, 0);
  const tradersWithIssues = issueSummary.filter(s => s.open > 0 || s.escalated > 0).length;

  const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");
  const totalInvited = acceptedInvitations.length;

  const checkInMap = new Map<string, TraderCheckIn>();
  for (const ci of checkIns) {
    checkInMap.set(ci.traderId, ci);
  }

  const tradersCheckedIn = checkIns.filter(c => c.status === "checked-in").length;
  const tradersLate = checkIns.filter(c => c.status === "late").length;
  const tradersNoShow = checkIns.filter(c => c.status === "no-show").length;
  const tradersArrived = tradersCheckedIn + tradersLate;
  const tradersAwaiting = totalInvited - tradersArrived - tradersNoShow;

  const checkinPercentage = totalInvited > 0 
    ? Math.round((tradersArrived / totalInvited) * 100) 
    : 0;

  const marketCapacity = market?.capacity ? parseInt(market.capacity, 10) : 0;

  const pendingTraders = acceptedInvitations
    .filter(inv => {
      const ci = checkInMap.get(inv.traderId);
      return !ci || ci.status === "expected";
    })
    .map(inv => {
      const trader = traders.find(t => t.id === inv.traderId);
      return {
        name: trader?.businessName || "Unknown",
        stall: inv.stallNumber || "—",
      };
    });

  const recentActivity: { time: string; action: string; detail: string; type: string }[] = [];


  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
                {market?.name || "Market Dashboard"}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5">
                {market?.date && (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground" data-testid="text-market-date">
                    <Clock className="h-3.5 w-3.5" />
                    {market.date}
                    {market.startTime && market.endTime && (
                      <span> · {market.startTime} – {market.endTime}</span>
                    )}
                  </span>
                )}
                {market?.location && (
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground" data-testid="text-market-location">
                    <MapPin className="h-3.5 w-3.5" />
                    {market.location}
                  </span>
                )}
                {!market?.date && !market?.location && (
                  <p className="text-sm text-muted-foreground">Select a market to get started</p>
                )}
              </div>
            </div>
            {marketCapacity > 0 && (
              <div className="text-right" data-testid="text-capacity">
                <p className="text-2xl font-bold text-primary">{marketCapacity}</p>
                <p className="text-xs text-muted-foreground">stalls</p>
              </div>
            )}
          </div>
        </div>

        <Card data-testid="card-general-stats" className="overflow-hidden">
          <CardHeader className="pb-3 cursor-pointer select-none" onClick={() => setStatsExpanded(!statsExpanded)} data-testid="button-toggle-stats">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {statsExpanded ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                <CardTitle className="text-lg font-semibold">Market Stats</CardTitle>
              </div>
              <Link href={`${basePath}/trader-checks`} onClick={(e: React.MouseEvent) => e.stopPropagation()}>
                <Button variant="ghost" size="sm" className="text-primary" data-testid="button-view-all-traders">
                  View All <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <div
            className="grid transition-all duration-300 ease-in-out"
            style={{
              gridTemplateRows: statsExpanded ? "1fr" : "0fr",
            }}
          >
            <div className="overflow-hidden">
              <CardContent className="pt-0 pb-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="flex items-center gap-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 dark:bg-violet-900/50">
                      <Users className="h-5 w-5 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-violet-700 dark:text-violet-400 leading-none" data-testid="text-total-expected-count">{totalInvited}</p>
                      <p className="text-xs text-violet-600/70 dark:text-violet-500/70 mt-1">Total Expected</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/50">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 leading-none" data-testid="text-checked-in-count">{tradersCheckedIn}</p>
                      <p className="text-xs text-emerald-600/70 dark:text-emerald-500/70 mt-1">Checked In</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900/50">
                      <Clock className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-amber-700 dark:text-amber-400 leading-none" data-testid="text-late-count">{tradersLate}</p>
                      <p className="text-xs text-amber-600/70 dark:text-amber-500/70 mt-1">Late</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-red-50 dark:bg-red-950/30 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50">
                      <XCircle className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-red-700 dark:text-red-400 leading-none" data-testid="text-noshow-count">{tradersNoShow}</p>
                      <p className="text-xs text-red-600/70 dark:text-red-500/70 mt-1">No Show</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/50">
                      <UserCheck className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 leading-none" data-testid="text-awaiting-count">{tradersAwaiting > 0 ? tradersAwaiting : 0}</p>
                      <p className="text-xs text-blue-600/70 dark:text-blue-500/70 mt-1">Awaiting</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-3 rounded-xl p-3.5 ${totalOpenIssues + totalEscalatedIssues > 0 ? "bg-red-50 dark:bg-red-950/30" : "bg-green-50 dark:bg-green-950/30"}`}>
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${totalOpenIssues + totalEscalatedIssues > 0 ? "bg-red-100 dark:bg-red-900/50" : "bg-green-100 dark:bg-green-900/50"}`}>
                      <AlertCircle className={`h-5 w-5 ${totalOpenIssues + totalEscalatedIssues > 0 ? "text-red-600" : "text-green-600"}`} />
                    </div>
                    <div>
                      <p className={`text-2xl font-bold leading-none ${totalOpenIssues + totalEscalatedIssues > 0 ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400"}`} data-testid="text-issues-count">{totalOpenIssues + totalEscalatedIssues}</p>
                      <p className={`text-xs mt-1 ${totalOpenIssues + totalEscalatedIssues > 0 ? "text-red-600/70 dark:text-red-500/70" : "text-green-600/70 dark:text-green-500/70"}`}>Open Issues</p>
                    </div>
                  </div>
                </div>
                {totalInvited > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                      <span>Attendance Progress</span>
                      <span className="font-medium">{tradersArrived} / {totalInvited} traders ({checkinPercentage}%)</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={checkinPercentage} aria-valuemin={0} aria-valuemax={100} aria-label="Attendance progress">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${checkinPercentage}%` }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href={`${basePath}/trader-checks`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-primary text-primary-foreground h-full" data-testid="card-quick-checkin">
              <CardContent className="p-6">
                <Users className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Check In Trader</p>
                <p className="text-sm opacity-80 mt-1">{pendingTraders.length} traders remaining</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/opening`} className="block">
            <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 text-white h-full ${openingComplete ? 'bg-green-700' : 'bg-green-600'}`} data-testid="card-quick-opening">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <ClipboardList className="h-8 w-8 opacity-90 mb-3" />
                  {openingComplete && (
                    <span className="flex items-center gap-1 bg-white/25 rounded-full px-2 py-0.5 text-xs font-medium" data-testid="badge-opening-complete">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  )}
                </div>
                <p className="font-semibold">Opening Checklists</p>
                <p className="text-sm opacity-80 mt-1">
                  {openingComplete ? "Completed" : "Start of day tasks"}
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/diary`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-blue-600 text-white h-full" data-testid="card-quick-diary">
              <CardContent className="p-6">
                <BookOpen className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Site Diary</p>
                <p className="text-sm opacity-80 mt-1">Record site events</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/trader-checks?view=issues`} className="block">
            <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 h-full ${totalOpenIssues + totalEscalatedIssues > 0 ? "bg-red-600" : "bg-amber-500"} text-white`} data-testid="card-quick-issues">
              <CardContent className="p-6">
                <AlertCircle className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Issue Tracker</p>
                <p className="text-sm opacity-80 mt-1">
                  {totalOpenIssues + totalEscalatedIssues > 0
                    ? `${totalOpenIssues + totalEscalatedIssues} open issues`
                    : "All issues resolved"}
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/emergency`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-orange-600 text-white h-full" data-testid="card-quick-emergency">
              <CardContent className="p-6">
                <Phone className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Emergency Contacts</p>
                <p className="text-sm opacity-80 mt-1">Key contacts & procedures</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/closing`} className="block">
            <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 text-white h-full ${closingComplete ? 'bg-purple-700' : 'bg-purple-600'}`} data-testid="card-quick-closing">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <ClipboardCheck className="h-8 w-8 opacity-90 mb-3" />
                  {closingComplete && (
                    <span className="flex items-center gap-1 bg-white/25 rounded-full px-2 py-0.5 text-xs font-medium" data-testid="badge-closing-complete">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  )}
                </div>
                <p className="font-semibold">Closing Checklists</p>
                <p className="text-sm opacity-80 mt-1">
                  {closingComplete ? "Completed" : "End of day tasks"}
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/shift`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-teal-600 text-white h-full" data-testid="card-quick-shift">
              <CardContent className="p-6">
                <LogIn className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Staff Sign In</p>
                <p className="text-sm opacity-80 mt-1">Shift sign in & out</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/comms`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-indigo-600 text-white h-full" data-testid="card-quick-messaging">
              <CardContent className="p-6">
                <MessageSquare className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Messaging</p>
                <p className="text-sm opacity-80 mt-1">Quick comms & updates</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground italic py-4 text-center">No activity yet today</p>
              ) : (
                recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex gap-3" data-testid={`card-activity-${idx}`}>
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        activity.type === 'checkin' ? 'bg-primary/10' :
                        activity.type === 'check' ? 'bg-blue-100' :
                        activity.type === 'open' ? 'bg-green-100' : 'bg-muted'
                      }`}>
                        {activity.type === 'checkin' && <Users className="h-4 w-4 text-primary" />}
                        {activity.type === 'check' && <ClipboardCheck className="h-4 w-4 text-blue-600" />}
                        {activity.type === 'open' && <CheckCircle2 className="h-4 w-4 text-green-600" />}
                        {activity.type === 'note' && <Clock className="h-4 w-4 text-muted-foreground" />}
                      </div>
                      {idx < recentActivity.length - 1 && (
                        <div className="absolute left-4 top-8 w-px h-full bg-border" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground text-sm">{activity.action}</p>
                        <span className="text-xs text-muted-foreground">{activity.time}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">{activity.detail}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
