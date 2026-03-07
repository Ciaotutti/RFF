import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  ClipboardCheck, 
  Users, 
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  ClipboardList,
  XCircle,
  Building2,
  UserCheck
} from "lucide-react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, TraderCheckIn, TraderMarketInvitation, Trader } from "@shared/schema";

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

  const openingComplete = false;

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
            {market?.name || "Market Dashboard"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {market?.date ? `Event date: ${market.date}` : "Select a market to get started"}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Market Capacity</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-capacity">
                    {marketCapacity}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    Total stalls
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-slate-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Attendance</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-attendance">
                    {tradersArrived}/{totalInvited}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    {checkinPercentage}% checked in
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-primary/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Opening Checks</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-opening-status">
                    {openingComplete ? "Done" : "Pending"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {openingComplete ? "Complete" : "Not started"}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <ClipboardCheck className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Link href={`${basePath}/trader-checks?view=issues`}>
            <Card className={`cursor-pointer hover:shadow-md transition-shadow h-full border-l-4 border-primary/20 ${totalOpenIssues + totalEscalatedIssues > 0 ? "border-red-200" : ""}`} data-testid="card-stat-issues">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Open Issues</p>
                    <p className={`text-3xl font-bold mt-1 ${totalOpenIssues + totalEscalatedIssues > 0 ? "text-red-600" : "text-foreground"}`} data-testid="text-issues-count">
                      {totalOpenIssues + totalEscalatedIssues}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                      {totalOpenIssues + totalEscalatedIssues > 0 ? (
                        <>
                          <AlertCircle className="h-3 w-3 text-red-500" />
                          {tradersWithIssues} {tradersWithIssues === 1 ? "trader" : "traders"} affected
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3 w-3 text-green-500" />
                          All clear
                        </>
                      )}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${totalOpenIssues + totalEscalatedIssues > 0 ? "bg-red-100" : "bg-green-100"}`}>
                    {totalOpenIssues + totalEscalatedIssues > 0 ? (
                      <AlertCircle className="h-6 w-6 text-red-600" />
                    ) : (
                      <CheckCircle2 className="h-6 w-6 text-green-600" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">Trader Attendance</CardTitle>
                <Link href={`${basePath}/traders`}>
                  <Button variant="ghost" size="sm" className="text-primary" data-testid="button-view-all-traders">
                    View All <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Progress value={checkinPercentage} className="h-3 flex-1" />
                  <span className="text-sm font-medium text-muted-foreground min-w-[60px]">{checkinPercentage}%</span>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-t">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-emerald-600" data-testid="text-checked-in-count">{tradersCheckedIn}</p>
                    <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Checked In
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-amber-600" data-testid="text-late-count">{tradersLate}</p>
                    <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <Clock className="h-3 w-3" />
                      Late
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-600" data-testid="text-noshow-count">{tradersNoShow}</p>
                    <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <XCircle className="h-3 w-3" />
                      No Show
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-blue-600" data-testid="text-awaiting-count">{tradersAwaiting > 0 ? tradersAwaiting : 0}</p>
                    <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <UserCheck className="h-3 w-3" />
                      Awaiting
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">Pending Arrivals:</p>
                  {pendingTraders.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic py-2">No pending arrivals</p>
                  ) : (
                    pendingTraders.map((trader, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100"
                        data-testid={`card-pending-trader-${idx}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-md bg-amber-100 flex items-center justify-center">
                            <Clock className="h-4 w-4 text-amber-600" />
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{trader.name}</p>
                            <p className="text-sm text-muted-foreground">Stall {trader.stall}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50">
                          Not Arrived
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link href={`${basePath}/traders`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-primary text-primary-foreground" data-testid="card-quick-checkin">
              <CardContent className="p-6">
                <Users className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Check In Trader</p>
                <p className="text-sm opacity-80 mt-1">{pendingTraders.length} traders remaining</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/opening`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-green-600 text-white" data-testid="card-quick-opening">
              <CardContent className="p-6">
                <ClipboardList className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Opening Checklists</p>
                <p className="text-sm opacity-80 mt-1">Start of day tasks</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/diary`}>
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-blue-600 text-white" data-testid="card-quick-diary">
              <CardContent className="p-6">
                <CheckCircle2 className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Add Diary Entry</p>
                <p className="text-sm opacity-80 mt-1">Record site events</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/trader-checks?view=issues`}>
            <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 ${totalOpenIssues + totalEscalatedIssues > 0 ? "bg-red-600" : "bg-amber-500"} text-white`} data-testid="card-quick-issues">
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
        </div>
      </div>
    </MarketManagerLayout>
  );
}
