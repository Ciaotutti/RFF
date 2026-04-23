import { useState, useMemo, useEffect } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { submitOfflineFirst } from "@/lib/offline/submit";
import OfflineStatusPill from "@/components/OfflineStatusPill";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useWriteDisabled } from "@/hooks/useMarketStartGate";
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
  User,
  Eye,
  Undo2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  const writeDisabled = useWriteDisabled();
  const { toast } = useToast();
  const urlParams = new URLSearchParams(searchString);
  const initialView = urlParams.get("view") === "issues" ? "issues" : "checklist";

  const [activeView, setActiveView] = useState<ViewMode>(initialView);
  const [searchQuery, setSearchQuery] = useState("");
  const [showIssuesOnly, setShowIssuesOnly] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [selectedDayInitialized, setSelectedDayInitialized] = useState(false);

  const [undoConfirmTrader, setUndoConfirmTrader] = useState<TraderListItem | null>(null);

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

  useEffect(() => {
    if (market?.date && !selectedDayInitialized) {
      const today = new Date().toISOString().split("T")[0];
      const startDate = market.date;
      const endDate = market.endDate || market.date;
      if (today >= startDate && today <= endDate) {
        setSelectedDay(today);
      } else {
        setSelectedDay(startDate);
      }
      setSelectedDayInitialized(true);
    }
  }, [market, selectedDayInitialized]);

  const { data: checkIns = [] } = useQuery<TraderCheckInType[]>({
    queryKey: [`/api/markets/${marketId}/check-ins`, selectedDay],
    queryFn: async () => {
      const url = `/api/markets/${marketId}/check-ins?date=${selectedDay}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
    enabled: !!selectedDay,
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

  const checkInsKey = [`/api/markets/${marketId}/check-ins`, selectedDay] as const;

  function applyOptimisticCheckIn(traderId: string, status: string, notes: string | undefined, checkInId?: string) {
    queryClient.setQueryData<TraderCheckInType[]>(checkInsKey, (prev = []) => {
      const checkedInAt = status === "checked-in" || status === "late" ? new Date().toISOString() : null;
      const idx = prev.findIndex((c) => (checkInId ? c.id === checkInId : c.traderId === traderId));
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = { ...next[idx], status, checkedInAt: checkedInAt as never, notes: (notes ?? next[idx].notes) as never };
        return next;
      }
      const synthetic: TraderCheckInType = {
        id: `checkin:${traderId}`,
        marketId: marketId!,
        traderId,
        status,
        checkedInAt,
        notes: notes ?? null,
        stallNumber: null,
        checkInDate: selectedDay || (market?.date ?? new Date().toISOString().split("T")[0]),
      } as unknown as TraderCheckInType;
      return [...prev, synthetic];
    });
  }

  const updateCheckInMutation = useMutation({
    mutationFn: async ({ checkInId, status, notes, traderId }: { checkInId: string; status: string; notes?: string; traderId?: string }) => {
      if (traderId) applyOptimisticCheckIn(traderId, status, notes, checkInId);
      const result = await submitOfflineFirst({
        kind: "check-in:update",
        url: `/api/check-ins/${checkInId}`,
        method: "PATCH",
        marketId,
        jsonBody: {
          status,
          checkedInAt: status === "checked-in" || status === "late" ? new Date().toISOString() : null,
          notes,
        },
        description: `Update check-in status to ${status}`,
        tempId: traderId ? `checkin:${traderId}` : undefined,
      });
      if (!result.ok) throw new Error(result.error || "Failed to update check-in");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: checkInsKey });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
    },
  });

  const createCheckInMutation = useMutation({
    mutationFn: async ({ traderId, status, notes }: { traderId: string; status: string; notes?: string }) => {
      const checkInDate = selectedDay || market?.date || new Date().toISOString().split("T")[0];
      applyOptimisticCheckIn(traderId, status, notes);
      const result = await submitOfflineFirst({
        kind: "check-in:create",
        url: `/api/markets/${marketId}/check-ins`,
        method: "POST",
        marketId,
        jsonBody: {
          marketId,
          traderId,
          status,
          checkedInAt: status === "checked-in" || status === "late" ? new Date().toISOString() : null,
          notes,
          checkInDate,
        },
        description: `Check in trader as ${status}`,
        tempId: `checkin:${traderId}`,
      });
      if (!result.ok) throw new Error(result.error || "Failed to create check-in");
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: checkInsKey });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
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

  const isCurrentDay = useMemo(() => {
    if (!selectedDay) return false;
    const today = new Date().toISOString().split("T")[0];
    return selectedDay === today;
  }, [selectedDay]);

  const submittedTraderIds = new Set(
    traderChecks.filter(c => c.status === "submitted").map(c => c.traderId)
  );
  const draftTraderIds = new Set(
    traderChecks.filter(c => c.status === "draft").map(c => c.traderId)
  );
  const visualCheckTraderIds = new Set(
    traderChecks.filter(c => c.checkType === "visual" && c.status === "submitted").map(c => c.traderId)
  );

  const traderNoItemsMap = useMemo(() => {
    const map = new Map<string, { label: string; category: string }[]>();
    for (const check of traderChecks) {
      if (check.status !== "submitted" || check.checkType === "visual") continue;
      const items = check.checkItems as { checkId: string; category: string; label: string; response: string | null; notes: string }[];
      if (!Array.isArray(items)) continue;
      const noItems = items
        .filter(item => item.response === "no")
        .map(item => ({ label: item.label, category: item.category }));
      if (noItems.length > 0) {
        map.set(check.traderId, noItems);
      }
    }
    return map;
  }, [traderChecks]);

  const traderList = useMemo(() => {
    const seenTraderIds = new Set<string>();
    const list: TraderListItem[] = [];

    const acceptedInvitations = invitations.filter(inv => inv.status === "accepted");
    for (const inv of acceptedInvitations) {
      if (seenTraderIds.has(inv.traderId)) continue;
      seenTraderIds.add(inv.traderId);
      const trader = traders.find(t => t.id === inv.traderId);
      const checkIn = checkIns.find(ci => ci.traderId === inv.traderId);
      list.push({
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
      list.push({
        traderId: ci.traderId,
        name: trader?.contactName || "Unknown",
        business: trader?.businessName || "Unknown Business",
        stall: ci.stallNumber || "—",
        phone: trader?.phone || "",
        category: trader?.category || "other",
      });
    }

    return list;
  }, [invitations, checkIns, traders]);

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
    e.preventDefault();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "Signed In", description: `${trader?.business} is now checked in` });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "checked-in", traderId }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "checked-in" }, { onSuccess });
    }
  };

  const handleLate = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "Marked Late", description: `${trader?.business} checked in late` });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "late", notes: "Late arrival", traderId }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "late", notes: "Late arrival" }, { onSuccess });
    }
  };

  const handleNoShow = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "No Show", description: `${trader?.business} marked as no show`, variant: "destructive" });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "no-show", traderId }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "no-show" }, { onSuccess });
    }
  };

  const handleUndoCheckIn = (trader: TraderListItem, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setUndoConfirmTrader(trader);
  };

  const confirmUndoCheckIn = () => {
    if (!undoConfirmTrader) return;
    const ci = checkInMap.get(undoConfirmTrader.traderId);
    const traderBusiness = undoConfirmTrader.business;
    if (ci) {
      updateCheckInMutation.mutate(
        { checkInId: ci.id, status: "expected", traderId: undoConfirmTrader.traderId },
        { onSuccess: () => toast({ title: "Check-In Undone", description: `${traderBusiness} status reset to expected` }) }
      );
    }
    setUndoConfirmTrader(null);
  };

  const openTraderProfile = (trader: Trader, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    navigate(`/market-manager/${marketId}/trader-profile/${trader.id}`);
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
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold" data-testid="text-page-title">Trader Checks</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Complete compliance checklists and track issues
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit overflow-x-auto max-w-full" data-testid="view-toggle">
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

            {!isCurrentDay && selectedDay && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200" data-testid="banner-readonly">
                <Eye className="h-5 w-5 text-amber-600 shrink-0" />
                <p className="text-sm text-amber-700 font-medium">
                  You are viewing {selectedDay < new Date().toISOString().split("T")[0] ? "a past" : "an upcoming"} day — actions are read-only
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 sm:gap-4">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search traders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 text-[16px] sm:text-sm"
                  data-testid="input-search-traders"
                />
              </div>
              <Badge variant="outline" className="whitespace-nowrap text-xs sm:text-sm flex-shrink-0" data-testid="badge-progress">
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

                  const isSignedIn = attendanceStatus === "checked-in" || attendanceStatus === "late";

                  return (
                    <Card
                      key={trader.traderId}
                      className={`cursor-pointer hover:bg-accent/50 transition-colors ${
                        traderNoItemsMap.has(trader.traderId) ? "bg-red-50 border-red-200" :
                        isSignedIn ? "bg-green-50 border-green-200" :
                        hasOpenIssues ? "border-red-300" : hasEscalatedIssues ? "border-orange-300" : ""
                      }`}
                      onClick={(e) => {
                        const target = e.target as HTMLElement;
                        if (target.closest("button, a, [role='button']")) return;
                        const ciStatus = checkInMap.get(trader.traderId)?.status;
                        if (ciStatus !== "checked-in" && ciStatus !== "late") {
                          toast({ variant: "destructive", title: "Not signed in", description: "Please sign in this trader before completing checks" });
                          return;
                        }
                        navigate(`/market-manager/${marketId}/trader-checks/${trader.traderId}?date=${selectedDay}`);
                      }}
                      data-testid={`card-trader-${trader.traderId}`}
                    >
                      <CardContent className="py-4 px-3 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                              isSubmitted && visualCheckTraderIds.has(trader.traderId)
                                ? "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                : isSubmitted
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : isDraft
                                ? "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                                : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                            }`}
                            data-testid={`button-checks-${trader.traderId}`}
                          >
                            {isSubmitted && visualCheckTraderIds.has(trader.traderId) ? (
                              <Eye className="h-4 w-4" data-testid={`icon-visual-${trader.traderId}`} />
                            ) : isSubmitted ? (
                              <CheckCircle2 className="h-4 w-4" data-testid={`icon-submitted-${trader.traderId}`} />
                            ) : (
                              <Circle className="h-4 w-4" data-testid={`icon-pending-${trader.traderId}`} />
                            )}
                            Checks
                          </div>
                          <Avatar className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0">
                            <AvatarFallback className="text-sm font-medium">
                              {trader.business.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium truncate" data-testid={`text-business-${trader.traderId}`}>
                                {trader.business}
                              </p>
                              <OfflineStatusPill matcher={`tradercheck:${trader.traderId}`} />
                              <OfflineStatusPill matcher={`checkin:${trader.traderId}`} />
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {trader.name} · Stall {trader.stall}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs border-primary/30 text-primary hover:bg-primary/10"
                              onClick={(e) => {
                                const fullTrader = traders.find(t => t.id === trader.traderId);
                                if (fullTrader) openTraderProfile(fullTrader, e);
                              }}
                              data-testid={`button-view-profile-${trader.traderId}`}
                            >
                              <User className="h-3 w-3 mr-0.5" />
                              Profile
                            </Button>
                            {getAttendanceBadge(attendanceStatus)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap mt-3 ml-[60px] sm:ml-[76px]">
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
                          {isSubmitted && visualCheckTraderIds.has(trader.traderId) && (
                            <Badge className="bg-blue-100 text-blue-700 text-xs gap-1">
                              <Eye className="h-3 w-3" />
                              Visual Check
                            </Badge>
                          )}
                          {isSubmitted && !visualCheckTraderIds.has(trader.traderId) && (
                            <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                              Submitted
                            </Badge>
                          )}
                          {isDraft && !isSubmitted && (
                            <Badge className="bg-amber-100 text-amber-700 text-xs">
                              Draft
                            </Badge>
                          )}

                          {traderNoItemsMap.has(trader.traderId) && (
                            <div className="w-full mt-1">
                              <div className="flex items-center gap-1" data-testid={`failed-count-${trader.traderId}`}>
                                <XCircle className="h-3 w-3 text-red-500 flex-shrink-0" />
                                <span className="text-xs font-medium text-red-700">
                                  {traderNoItemsMap.get(trader.traderId)!.length} Failed
                                </span>
                              </div>
                            </div>
                          )}

                          {(isExpected || isNoShow) && isCurrentDay && (
                            <div
                              className="flex items-center gap-1.5 flex-wrap"
                              onClick={(e) => e.stopPropagation()}
                              onTouchEnd={(e) => e.stopPropagation()}
                            >
                              <Button
                                size="sm"
                                variant="default"
                                className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 min-w-[44px]"
                                onClick={(e) => handleSignIn(trader.traderId, e)}
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending || writeDisabled}
                                title={writeDisabled ? "Start the market to sign traders in" : undefined}
                                data-testid={`button-signin-${trader.traderId}`}
                              >
                                <UserCheck className="h-3.5 w-3.5 mr-1" />
                                Sign In
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 text-xs border-amber-300 text-amber-700 hover:bg-amber-50 min-w-[44px]"
                                onClick={(e) => handleLate(trader.traderId, e)}
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending || writeDisabled}
                                title={writeDisabled ? "Start the market to update trader status" : undefined}
                                data-testid={`button-late-${trader.traderId}`}
                              >
                                <Clock className="h-3.5 w-3.5 mr-1" />
                                Late
                              </Button>
                              {!isNoShow && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-3 text-xs border-red-300 text-red-700 hover:bg-red-50 min-w-[44px]"
                                  onClick={(e) => handleNoShow(trader.traderId, e)}
                                  disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending || writeDisabled}
                                  title={writeDisabled ? "Start the market to update trader status" : undefined}
                                  data-testid={`button-noshow-${trader.traderId}`}
                                >
                                  <XCircle className="h-3.5 w-3.5 mr-1" />
                                  No Show
                                </Button>
                              )}
                            </div>
                          )}
                          {isSignedIn && isCurrentDay && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              onTouchEnd={(e) => e.stopPropagation()}
                            >
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 text-xs border-slate-300 text-slate-600 hover:bg-slate-50 min-w-[44px]"
                                onClick={(e) => handleUndoCheckIn(trader, e)}
                                disabled={updateCheckInMutation.isPending || writeDisabled}
                                title={writeDisabled ? "Start the market to update trader status" : undefined}
                                data-testid={`button-undo-checkin-${trader.traderId}`}
                              >
                                <Undo2 className="h-3.5 w-3.5 mr-1" />
                                Undo
                              </Button>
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

      <AlertDialog open={!!undoConfirmTrader} onOpenChange={(open) => { if (!open) setUndoConfirmTrader(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Undo Check-In</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to undo the check-in for <span className="font-medium">{undoConfirmTrader?.business}</span>? Their status will be reset to expected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-undo-cancel">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmUndoCheckIn} data-testid="button-undo-confirm">
              Undo Check-In
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </MarketManagerLayout>
  );
}
