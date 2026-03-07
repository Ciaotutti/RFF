import { useState, useMemo, useEffect } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Search,
  CheckCircle2,
  Circle,
  Loader2,
  AlertTriangle,
  AlertCircle,
  ClipboardList,
  Clock,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useParams, useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { TraderCheckIn as TraderCheckInType, Trader, TraderCheck, TraderMarketInvitation, Market } from "@shared/schema";
import { format, parseISO, eachDayOfInterval, isSameDay } from "date-fns";
import { IssuesView } from "./IssuesDashboard";
import { useToast } from "@/hooks/use-toast";

interface TraderListItem {
  traderId: string;
  name: string;
  business: string;
  stall: string;
  phone: string;
  category: string;
}

interface IssueSummary {
  traderId: string;
  open: number;
  escalated: number;
  resolved: number;
}

type ViewMode = "checklist" | "issues";

export default function TraderChecks() {
  const { marketId } = useParams<{ marketId: string }>();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const urlParams = new URLSearchParams(searchString);
  const initialView = urlParams.get("view") === "issues" ? "issues" : "checklist";

  const [activeView, setActiveView] = useState<ViewMode>(initialView);
  const [searchQuery, setSearchQuery] = useState("");
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>(new Date().toISOString().split("T")[0]);

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const viewParam = params.get("view");
    setActiveView(viewParam === "issues" ? "issues" : "checklist");
  }, [searchString]);

  const switchView = (view: ViewMode) => {
    if (view === "issues") {
      navigate(`/market-manager/${marketId}/trader-checks?view=issues`);
    } else {
      navigate(`/market-manager/${marketId}/trader-checks`);
    }
  };

  const { data: market } = useQuery<Market>({
    queryKey: [`/api/markets/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
  });

  const { data: checkIns = [] } = useQuery<TraderCheckInType[]>({
    queryKey: [`/api/markets/${marketId}/check-ins`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
  });

  const { data: invitations = [], isLoading: loadingInvitations } = useQuery<TraderMarketInvitation[]>({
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

  const { data: traderChecks = [] } = useQuery<TraderCheck[]>({
    queryKey: [`/api/markets/${marketId}/trader-checks`, selectedDay],
    queryFn: async () => {
      const url = selectedDay
        ? `/api/markets/${marketId}/trader-checks?date=${selectedDay}`
        : `/api/markets/${marketId}/trader-checks`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch trader checks");
      return res.json();
    },
  });

  const { data: issueSummary = [] } = useQuery<IssueSummary[]>({
    queryKey: [`/api/markets/${marketId}/issues/summary`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/issues/summary`);
      if (!res.ok) throw new Error("Failed to fetch issue summary");
      return res.json();
    },
  });

  const updateCheckInMutation = useMutation({
    mutationFn: async ({ checkInId, status, notes }: { checkInId: string; status: string; notes?: string }) => {
      const res = await fetch(`/api/check-ins/${checkInId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          checkedInAt: status === "checked-in" || status === "late" ? new Date().toISOString() : null,
          notes,
        }),
      });
      if (!res.ok) throw new Error("Failed to update check-in");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/check-ins`] });
    },
  });

  const createCheckInMutation = useMutation({
    mutationFn: async ({ traderId, status, notes }: { traderId: string; status: string; notes?: string }) => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketId,
          traderId,
          status,
          checkedInAt: status === "checked-in" || status === "late" ? new Date().toISOString() : null,
          notes,
        }),
      });
      if (!res.ok) throw new Error("Failed to create check-in");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/check-ins`] });
    },
  });

  const checkInMap = useMemo(() => {
    const map = new Map<string, TraderCheckInType>();
    for (const ci of checkIns) {
      map.set(ci.traderId, ci);
    }
    return map;
  }, [checkIns]);

  const issueSummaryMap = useMemo(() => {
    const map = new Map<string, IssueSummary>();
    for (const s of issueSummary) {
      map.set(s.traderId, s);
    }
    return map;
  }, [issueSummary]);

  const totalOpenIssues = issueSummary.reduce((sum, s) => sum + s.open + s.escalated, 0);

  const marketDays = useMemo(() => {
    if (!market?.date) return [];
    const startDate = parseISO(market.date);
    const endDate = market.endDate ? parseISO(market.endDate) : startDate;
    if (isSameDay(startDate, endDate)) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [market]);

  const isMultiDay = marketDays.length > 1;

  const submittedTraderIds = new Set(
    traderChecks.filter(c => c.status === "submitted").map(c => c.traderId)
  );
  const draftTraderIds = new Set(
    traderChecks.filter(c => c.status === "draft").map(c => c.traderId)
  );

  const seenTraderIds = new Set<string>();
  const traderList: TraderListItem[] = [];

  const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");
  for (const inv of acceptedInvitations) {
    if (seenTraderIds.has(inv.traderId)) continue;
    seenTraderIds.add(inv.traderId);
    const trader = traders.find(t => t.id === inv.traderId);
    const checkIn = checkIns.find(ci => ci.traderId === inv.traderId);
    traderList.push({
      traderId: inv.traderId,
      name: trader?.contactName || "Unknown",
      business: trader?.businessName || "Unknown Business",
      stall: checkIn?.stallNumber || inv.stallNumber || "—",
      phone: trader?.phone || "",
      category: trader?.category || "other",
    });
  }

  for (const ci of checkIns) {
    if (seenTraderIds.has(ci.traderId)) continue;
    seenTraderIds.add(ci.traderId);
    const trader = traders.find(t => t.id === ci.traderId);
    traderList.push({
      traderId: ci.traderId,
      name: trader?.contactName || "Unknown",
      business: trader?.businessName || "Unknown Business",
      stall: ci.stallNumber || "—",
      phone: trader?.phone || "",
      category: trader?.category || "other",
    });
  }

  const filtered = useMemo(() => {
    let list = traderList.filter(
      (t) =>
        t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (showIssuesOnly) {
      list = list.filter(t => {
        const issues = issueSummaryMap.get(t.traderId);
        return issues && (issues.open > 0 || issues.escalated > 0);
      });
    }

    list.sort((a, b) => {
      const aIssues = issueSummaryMap.get(a.traderId);
      const bIssues = issueSummaryMap.get(b.traderId);
      const aHasIssues = aIssues ? (aIssues.open + aIssues.escalated) : 0;
      const bHasIssues = bIssues ? (bIssues.open + bIssues.escalated) : 0;
      if (aHasIssues > 0 && bHasIssues === 0) return -1;
      if (aHasIssues === 0 && bHasIssues > 0) return 1;
      if (aHasIssues !== bHasIssues) return bHasIssues - aHasIssues;
      return a.business.localeCompare(b.business);
    });

    return list;
  }, [traderList, searchQuery, showIssuesOnly, issueSummaryMap]);

  const submittedCount = filtered.filter(t => submittedTraderIds.has(t.traderId)).length;

  const handleSignIn = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "checked-in" });
    } else {
      createCheckInMutation.mutate({ traderId, status: "checked-in" });
    }
    toast({ title: "Signed In", description: `${trader?.name} is now checked in` });
  };

  const handleLate = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "late", notes: "Late arrival" });
    } else {
      createCheckInMutation.mutate({ traderId, status: "late", notes: "Late arrival" });
    }
    toast({ title: "Marked Late", description: `${trader?.name} checked in late` });
  };

  const handleNoShow = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "no-show" });
    } else {
      createCheckInMutation.mutate({ traderId, status: "no-show" });
    }
    toast({ title: "No Show", description: `${trader?.name} marked as no show`, variant: "destructive" });
  };

  const getAttendanceBadge = (status: string | undefined) => {
    switch (status) {
      case "checked-in":
        return (
          <Badge className="bg-emerald-100 text-emerald-700 text-xs gap-1" data-testid="badge-checked-in">
            <CheckCircle2 className="h-3 w-3" />
            Signed In
          </Badge>
        );
      case "late":
        return (
          <Badge className="bg-amber-100 text-amber-700 text-xs gap-1" data-testid="badge-late">
            <Clock className="h-3 w-3" />
            Late
          </Badge>
        );
      case "no-show":
        return (
          <Badge className="bg-red-100 text-red-700 text-xs gap-1" data-testid="badge-no-show">
            <XCircle className="h-3 w-3" />
            No Show
          </Badge>
        );
      default:
        return null;
    }
  };

  if (loadingInvitations) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Trader Checks</h1>
          <p className="text-muted-foreground mt-1">
            Complete compliance checklists and track issues
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit" data-testid="view-toggle">
          <button
            onClick={() => switchView("checklist")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeView === "checklist"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="button-view-checklist"
          >
            <ClipboardList className="h-4 w-4" />
            Checklist
          </button>
          <button
            onClick={() => switchView("issues")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeView === "issues"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
            data-testid="button-view-issues"
          >
            <AlertCircle className="h-4 w-4" />
            Issues
            {totalOpenIssues > 0 && (
              <Badge className="bg-red-100 text-red-700 text-xs ml-1 px-1.5 py-0" data-testid="badge-issues-count">
                {totalOpenIssues}
              </Badge>
            )}
          </button>
        </div>

        {activeView === "checklist" ? (
          <>
            {isMultiDay && (
              <div className="flex gap-2 overflow-x-auto pb-1" data-testid="day-selector">
                {marketDays.map((day, idx) => {
                  const dayStr = format(day, "yyyy-MM-dd");
                  const isSelected = selectedDay === dayStr;
                  return (
                    <button
                      key={dayStr}
                      onClick={() => setSelectedDay(dayStr)}
                      className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                        isSelected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:bg-accent"
                      }`}
                      data-testid={`button-day-${idx + 1}`}
                    >
                      <div>Day {idx + 1}</div>
                      <div className="text-xs opacity-80">{format(day, "EEE d MMM")}</div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-traders"
                />
              </div>
              <Badge variant="outline" className="whitespace-nowrap" data-testid="badge-progress">
                {submittedCount} / {filtered.length} completed
              </Badge>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="show-issues"
                checked={showIssuesOnly}
                onCheckedChange={setShowIssuesOnly}
                data-testid="switch-show-issues"
              />
              <Label htmlFor="show-issues" className="text-sm cursor-pointer" data-testid="label-show-issues">
                Show traders with open issues
              </Label>
            </div>

            <div className="space-y-2">
              {filtered.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground">
                    {showIssuesOnly ? "No traders with open issues" : "No traders linked to this market yet"}
                  </CardContent>
                </Card>
              ) : (
                filtered.map((trader) => {
                  const isSubmitted = submittedTraderIds.has(trader.traderId);
                  const isDraft = draftTraderIds.has(trader.traderId);
                  const issues = issueSummaryMap.get(trader.traderId);
                  const hasOpenIssues = issues && issues.open > 0;
                  const hasEscalatedIssues = issues && issues.escalated > 0;
                  const checkIn = checkInMap.get(trader.traderId);
                  const attendanceStatus = checkIn?.status as string | undefined;
                  const isExpected = attendanceStatus === "expected" || !attendanceStatus;
                  const isNoShow = attendanceStatus === "no-show";

                  return (
                    <Card
                      key={trader.traderId}
                      className={`cursor-pointer hover:bg-accent/50 transition-colors ${
                        hasOpenIssues ? "border-red-300" : hasEscalatedIssues ? "border-orange-300" : ""
                      }`}
                      onClick={() => navigate(`/market-manager/${marketId}/trader-checks/${trader.traderId}`)}
                      data-testid={`card-trader-${trader.traderId}`}
                    >
                      <CardContent className="flex items-center gap-4 py-4">
                        <div className="flex-shrink-0">
                          {isSubmitted ? (
                            <CheckCircle2 className="h-8 w-8 text-emerald-500" data-testid={`icon-submitted-${trader.traderId}`} />
                          ) : (
                            <Circle className={`h-8 w-8 ${isDraft ? "text-amber-400" : "text-slate-300"}`} data-testid={`icon-pending-${trader.traderId}`} />
                          )}
                        </div>
                        <Avatar className="h-10 w-10 flex-shrink-0">
                          <AvatarFallback className="text-sm font-medium">
                            {trader.business.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate" data-testid={`text-business-${trader.traderId}`}>
                              {trader.business}
                            </p>
                            {getAttendanceBadge(attendanceStatus)}
                          </div>
                          <p className="text-sm text-muted-foreground truncate">
                            {trader.name} · Stall {trader.stall}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap justify-end">
                          {hasOpenIssues && (
                            <Badge className="bg-red-100 text-red-700 text-xs gap-1" data-testid={`badge-open-issues-${trader.traderId}`}>
                              <AlertCircle className="h-3 w-3" />
                              {issues.open} {issues.open === 1 ? "issue" : "issues"}
                            </Badge>
                          )}
                          {hasEscalatedIssues && (
                            <Badge className="bg-orange-100 text-orange-700 text-xs gap-1" data-testid={`badge-escalated-issues-${trader.traderId}`}>
                              <AlertTriangle className="h-3 w-3" />
                              {issues.escalated} escalated
                            </Badge>
                          )}
                          {isSubmitted && (
                            <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                              Submitted
                            </Badge>
                          )}
                          {isDraft && !isSubmitted && (
                            <Badge className="bg-amber-100 text-amber-700 text-xs">
                              Draft
                            </Badge>
                          )}

                          {(isExpected || isNoShow) && (
                            <div className="flex items-center gap-1 ml-1">
                              <Button
                                size="sm"
                                variant="default"
                                className="h-7 px-2 text-xs bg-emerald-600 hover:bg-emerald-700"
                                onClick={(e) => handleSignIn(trader.traderId, e)}
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
                                data-testid={`button-signin-${trader.traderId}`}
                              >
                                <UserCheck className="h-3 w-3 mr-1" />
                                Sign In
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-xs border-amber-300 text-amber-700 hover:bg-amber-50"
                                onClick={(e) => handleLate(trader.traderId, e)}
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
                                data-testid={`button-late-${trader.traderId}`}
                              >
                                <Clock className="h-3 w-3 mr-1" />
                                Late
                              </Button>
                              {!isNoShow && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-2 text-xs border-red-300 text-red-700 hover:bg-red-50"
                                  onClick={(e) => handleNoShow(trader.traderId, e)}
                                  disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
                                  data-testid={`button-noshow-${trader.traderId}`}
                                >
                                  <XCircle className="h-3 w-3 mr-1" />
                                  No Show
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <IssuesView marketId={marketId!} />
        )}
      </div>
    </MarketManagerLayout>
  );
}
