import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  XCircle,
  UserCheck,
  BookOpen,
  Phone,
  LogIn,
  MessageSquare,
  MapPin,
  FileText,
  Wrench,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  WifiOff
} from "lucide-react";
import { Link, useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, TraderCheckIn, TraderMarketInvitation, Trader, MarketChecklist } from "@shared/schema";
import { DOCUMENT_TYPE_LABELS } from "@shared/schema";

interface TraderComplianceDoc {
  documentType: string;
  status: "approved" | "missing" | "pending" | "rejected" | "expired";
}

interface TraderComplianceData {
  traderId: string;
  businessName: string;
  isCompliant: boolean;
  documents: TraderComplianceDoc[];
}

interface ComplianceResponse {
  compliantCount: number;
  totalCount: number;
  traders: TraderComplianceData[];
}

interface IssueSummary {
  traderId: string;
  open: number;
  escalated: number;
  resolved: number;
}

function getMarketDayDate(market: Market | undefined): string {
  const today = new Date().toISOString().split("T")[0];
  if (!market?.date) return today;
  const startDate = market.date;
  const endDate = market.endDate || market.date;
  if (today >= startDate && today <= endDate) return today;
  return startDate;
}

export default function MarketManagerDashboard() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const basePath = `/market-manager/${marketId}`;
  const [statsExpanded, setStatsExpanded] = useState(false);
  const [complianceExpanded, setComplianceExpanded] = useState(false);
  const [expandedTraders, setExpandedTraders] = useState<Set<string>>(new Set());
  const [, navigate] = useLocation();

  const { data: market } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const currentDate = getMarketDayDate(market);

  const { data: checkIns = [] } = useQuery<TraderCheckIn[]>({
    queryKey: [`/api/markets/${marketId}/check-ins`, currentDate],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins?date=${currentDate}`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
    enabled: !!currentDate,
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
    queryKey: [`/api/markets/${marketId}/checklists`, currentDate],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/checklists?date=${currentDate}`);
      if (!res.ok) throw new Error("Failed to fetch checklists");
      return res.json();
    },
    enabled: !!currentDate,
  });

  const { data: complianceData } = useQuery<ComplianceResponse>({
    queryKey: [`/api/markets/${marketId}/compliance`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/compliance`);
      if (!res.ok) throw new Error("Failed to fetch compliance data");
      return res.json();
    },
  });

  const toggleTraderExpanded = (traderId: string) => {
    setExpandedTraders(prev => {
      const next = new Set(prev);
      if (next.has(traderId)) next.delete(traderId);
      else next.add(traderId);
      return next;
    });
  };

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

  const uniqueCheckIns = Array.from(checkInMap.values());
  const tradersCheckedIn = uniqueCheckIns.filter(c => c.status === "checked-in").length;
  const tradersLate = uniqueCheckIns.filter(c => c.status === "late").length;
  const tradersNoShow = uniqueCheckIns.filter(c => c.status === "no-show").length;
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

        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30 p-3 flex items-start gap-2.5" data-testid="note-offline-help">
          <WifiOff className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
            <span className="font-semibold">Works offline:</span> Checklists, trader and H&amp;S checks, site diary photos, shift sign-in/out and issues all save on this device when you have no signal, then sync automatically when you're back online. A banner at the top shows pending items.
          </p>
        </div>

        <Card data-testid="card-general-stats" className="overflow-hidden">
          <CardHeader className="pb-3 cursor-pointer select-none" onClick={() => setStatsExpanded(!statsExpanded)} data-testid="button-toggle-stats">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {statsExpanded ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                <CardTitle className="text-lg font-semibold">Market Stats</CardTitle>
              </div>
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

        <Card data-testid="card-compliance-stats" className="overflow-hidden">
          <CardHeader className="pb-3 cursor-pointer select-none" onClick={() => setComplianceExpanded(!complianceExpanded)} data-testid="button-toggle-compliance">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {complianceExpanded ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronRight className="h-5 w-5 text-muted-foreground" />}
                <CardTitle className="text-lg font-semibold">Compliance Stats</CardTitle>
              </div>
              {complianceData && (
                <span className={`text-sm font-medium px-2.5 py-1 rounded-full ${complianceData.compliantCount === complianceData.totalCount && complianceData.totalCount > 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400"}`} data-testid="text-compliance-summary">
                  {complianceData.compliantCount}/{complianceData.totalCount} Traders Compliant
                </span>
              )}
            </div>
          </CardHeader>
          <div
            className="grid transition-all duration-300 ease-in-out"
            style={{
              gridTemplateRows: complianceExpanded ? "1fr" : "0fr",
            }}
          >
            <div className="overflow-hidden">
              <CardContent className="pt-0 pb-5">
                {complianceData && complianceData.traders.length > 0 ? (
                  <div className="space-y-2">
                    {complianceData.traders.map((trader) => {
                      const isExpanded = expandedTraders.has(trader.traderId);
                      const nonCompliantDocs = trader.documents.filter(d => d.status !== "approved");
                      return (
                        <div key={trader.traderId} className="border rounded-lg overflow-hidden">
                          <div
                            className={`flex items-center justify-between p-3 ${!trader.isCompliant ? "cursor-pointer hover:bg-muted/50" : ""}`}
                            onClick={() => !trader.isCompliant && toggleTraderExpanded(trader.traderId)}
                            data-testid={`row-trader-compliance-${trader.traderId}`}
                          >
                            <div className="flex items-center gap-2.5">
                              {!trader.isCompliant && (
                                isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              )}
                              {trader.isCompliant ? (
                                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                              ) : (
                                <ShieldAlert className="h-5 w-5 text-amber-500" />
                              )}
                              <span className="text-sm font-medium">{trader.businessName}</span>
                            </div>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trader.isCompliant ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-400" : "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400"}`}>
                              {trader.isCompliant ? "Compliant" : `${nonCompliantDocs.length} issue${nonCompliantDocs.length !== 1 ? "s" : ""}`}
                            </span>
                          </div>
                          {!trader.isCompliant && (
                            <div
                              className="grid transition-all duration-200 ease-in-out"
                              style={{
                                gridTemplateRows: isExpanded ? "1fr" : "0fr",
                              }}
                            >
                              <div className="overflow-hidden">
                                <div className="border-t px-3 pb-3 pt-2 space-y-1.5 bg-muted/30">
                                  {nonCompliantDocs.map((doc) => {
                                    const label = DOCUMENT_TYPE_LABELS[doc.documentType as keyof typeof DOCUMENT_TYPE_LABELS] || doc.documentType.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                                    const statusColors: Record<string, string> = {
                                      missing: "text-amber-600 bg-amber-50 dark:bg-amber-950/30",
                                      pending: "text-blue-600 bg-blue-50 dark:bg-blue-950/30",
                                      rejected: "text-red-600 bg-red-50 dark:bg-red-950/30",
                                      expired: "text-red-600 bg-red-50 dark:bg-red-950/30",
                                    };
                                    return (
                                      <div
                                        key={doc.documentType}
                                        className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 cursor-pointer group"
                                        onClick={() => navigate(`/organiser/traders/${trader.traderId}?tab=documents`)}
                                        data-testid={`link-doc-${trader.traderId}-${doc.documentType}`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <FileText className="h-4 w-4 text-muted-foreground" />
                                          <span className="text-sm">{label}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[doc.status] || ""}`}>
                                            {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                                          </span>
                                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : complianceData && complianceData.traders.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No traders with accepted invitations for this market</p>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">Loading compliance data...</p>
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

          <Link href={`${basePath}/checklist`} className="block">
            <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 text-white h-full ${openingComplete && closingComplete ? 'bg-green-700' : 'bg-green-600'}`} data-testid="card-quick-checklist">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <ClipboardList className="h-8 w-8 opacity-90 mb-3" />
                  {openingComplete && closingComplete && (
                    <span className="flex items-center gap-1 bg-white/25 rounded-full px-2 py-0.5 text-xs font-medium" data-testid="badge-checklist-complete">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  )}
                </div>
                <p className="font-semibold">Checklist</p>
                <p className="text-sm opacity-80 mt-1">
                  {openingComplete && closingComplete
                    ? "All complete"
                    : openingComplete
                      ? "Closing remaining"
                      : closingComplete
                        ? "Opening remaining"
                        : "Opening & closing tasks"}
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

          <Link href={`${basePath}/documents`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-violet-600 text-white h-full" data-testid="card-quick-documents">
              <CardContent className="p-6">
                <FileText className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Documents</p>
                <p className="text-sm opacity-80 mt-1">Policies & floorplans</p>
              </CardContent>
            </Card>
          </Link>

          <Link href={`${basePath}/equipment`} className="block">
            <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 bg-stone-600 text-white h-full" data-testid="card-quick-equipment">
              <CardContent className="p-6">
                <Wrench className="h-8 w-8 opacity-90 mb-3" />
                <p className="font-semibold">Equipment</p>
                <p className="text-sm opacity-80 mt-1">Track site equipment</p>
              </CardContent>
            </Card>
          </Link>
        </div>

      </div>
    </MarketManagerLayout>
  );
}
