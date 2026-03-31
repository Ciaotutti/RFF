import { useState, useMemo, useEffect } from "react";
import { throwIfFetchFailed } from "@/lib/queryClient";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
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
  Phone,
  Mail,
  FileText,
  Eye,
  Download,
  Plus,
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
import type { TraderCheckIn as TraderCheckInType, Trader, TraderCheck, TraderMarketInvitation, Market, ComplianceDocument, TraderNote } from "@shared/schema";
import { format, parseISO, eachDayOfInterval, isSameDay } from "date-fns";
import { IssuesView } from "./IssuesDashboard";
import { useToast } from "@/hooks/use-toast";

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  insurance: 'Insurance',
  food_hygiene_certificate: 'Food Hygiene Certificate',
  haccp: 'HACCP',
  risk_assessment: 'Risk Assessment',
  fire_risk_assessment: 'Fire Risk Assessment',
  food_business_registration: 'Food Business Registration',
  food_hygiene_rating: 'Food Hygiene Rating',
  gas_safety_certificate: 'Gas Safety Certificate',
  pat_certificate: 'PAT Certificate'
};

const docStatusConfig = {
  approved: { label: "Approved", color: "bg-green-100 text-green-700", icon: CheckCircle2 },
  pending: { label: "Pending", color: "bg-blue-100 text-blue-700", icon: Clock },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-700", icon: XCircle },
};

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

  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const [traderDocuments, setTraderDocuments] = useState<ComplianceDocument[]>([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [traderNotesList, setTraderNotesList] = useState<TraderNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [newNoteContent, setNewNoteContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);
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
      await throwIfFetchFailed(res, "Failed to update check-in");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/check-ins`] });
    },
    onError: (error: Error) => {
      toast({ variant: "destructive", title: "Error", description: error.message });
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
      await throwIfFetchFailed(res, "Failed to create check-in");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/check-ins`] });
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
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "Signed In", description: `${trader?.name} is now checked in` });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "checked-in" }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "checked-in" }, { onSuccess });
    }
  };

  const handleLate = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "Marked Late", description: `${trader?.name} checked in late` });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "late", notes: "Late arrival" }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "late", notes: "Late arrival" }, { onSuccess });
    }
  };

  const handleNoShow = (traderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ci = checkInMap.get(traderId);
    const trader = traderList.find(t => t.traderId === traderId);
    const onSuccess = () => toast({ title: "No Show", description: `${trader?.name} marked as no show`, variant: "destructive" });
    if (ci) {
      updateCheckInMutation.mutate({ checkInId: ci.id, status: "no-show" }, { onSuccess });
    } else {
      createCheckInMutation.mutate({ traderId, status: "no-show" }, { onSuccess });
    }
  };

  const handleUndoCheckIn = (trader: TraderListItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setUndoConfirmTrader(trader);
  };

  const confirmUndoCheckIn = () => {
    if (!undoConfirmTrader) return;
    const ci = checkInMap.get(undoConfirmTrader.traderId);
    const traderBusiness = undoConfirmTrader.business;
    if (ci) {
      updateCheckInMutation.mutate(
        { checkInId: ci.id, status: "expected" },
        { onSuccess: () => toast({ title: "Check-In Undone", description: `${traderBusiness} status reset to expected` }) }
      );
    }
    setUndoConfirmTrader(null);
  };

  const fetchTraderDocuments = async (traderId: string) => {
    setLoadingDocuments(true);
    try {
      const res = await fetch(`/api/documents/trader/${traderId}`);
      if (res.ok) {
        setTraderDocuments(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoadingDocuments(false);
    }
  };

  const fetchTraderNotes = async (traderId: string) => {
    setLoadingNotes(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/notes`);
      if (res.ok) {
        setTraderNotesList(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch notes:', error);
    } finally {
      setLoadingNotes(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedTrader || !newNoteContent.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/traders/${selectedTrader.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: 'Market Manager',
          authorRole: 'market_manager',
          content: newNoteContent.trim()
        })
      });
      if (res.ok) {
        const note = await res.json();
        setTraderNotesList(prev => [note, ...prev]);
        setNewNoteContent("");
        toast({ title: "Note Added", description: "Your note has been saved." });
      } else {
        throw new Error('Failed to save note');
      }
    } catch (error) {
      console.error('Failed to save note:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to save note." });
    } finally {
      setSavingNote(false);
    }
  };

  const openTraderProfile = (trader: Trader, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedTrader(trader);
    setProfileDialogOpen(true);
    setNewNoteContent("");
    fetchTraderDocuments(trader.id);
    fetchTraderNotes(trader.id);
  };

  const getDocumentStats = () => {
    const approved = traderDocuments.filter(d => d.status === 'approved').length;
    const pending = traderDocuments.filter(d => d.status === 'pending').length;
    const rejected = traderDocuments.filter(d => d.status === 'rejected').length;
    return { approved, pending, rejected, total: traderDocuments.length };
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
                        isSignedIn ? "bg-green-50 border-green-200" :
                        hasOpenIssues ? "border-red-300" : hasEscalatedIssues ? "border-orange-300" : ""
                      }`}
                      onClick={() => navigate(`/market-manager/${marketId}/trader-checks/${trader.traderId}?date=${selectedDay}`)}
                      data-testid={`card-trader-${trader.traderId}`}
                    >
                      <CardContent className="py-4 px-3 sm:px-6">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0">
                            {isSubmitted && visualCheckTraderIds.has(trader.traderId) ? (
                              <Eye className="h-6 w-6 sm:h-8 sm:w-8 text-blue-500" data-testid={`icon-visual-${trader.traderId}`} />
                            ) : isSubmitted ? (
                              <CheckCircle2 className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-500" data-testid={`icon-submitted-${trader.traderId}`} />
                            ) : (
                              <Circle className={`h-6 w-6 sm:h-8 sm:w-8 ${isDraft ? "text-amber-400" : "text-slate-300"}`} data-testid={`icon-pending-${trader.traderId}`} />
                            )}
                          </div>
                          <Avatar className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0">
                            <AvatarFallback className="text-sm font-medium">
                              {trader.business.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-medium truncate" data-testid={`text-business-${trader.traderId}`}>
                                {trader.business}
                              </p>
                              {getAttendanceBadge(attendanceStatus)}
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {trader.name} · Stall {trader.stall}
                            </p>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs border-primary/30 text-primary hover:bg-primary/10 flex-shrink-0"
                            onClick={(e) => {
                              const fullTrader = traders.find(t => t.id === trader.traderId);
                              if (fullTrader) openTraderProfile(fullTrader, e);
                            }}
                            data-testid={`button-view-profile-${trader.traderId}`}
                          >
                            <User className="h-3 w-3 mr-0.5" />
                            Profile
                          </Button>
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
                              <div className="flex items-center gap-1 flex-wrap">
                                <XCircle className="h-3 w-3 text-red-500 flex-shrink-0" />
                                <span className="text-xs font-medium text-red-700">Failed:</span>
                                {traderNoItemsMap.get(trader.traderId)!.slice(0, 3).map((item, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="text-[10px] px-1.5 py-0 h-5 border-red-200 text-red-600 bg-red-50 max-w-[200px] truncate"
                                    data-testid={`badge-no-item-${trader.traderId}-${idx}`}
                                  >
                                    {item.label.length > 40 ? item.label.substring(0, 40) + "…" : item.label}
                                  </Badge>
                                ))}
                                {traderNoItemsMap.get(trader.traderId)!.length > 3 && (
                                  <span className="text-[10px] text-red-500 font-medium">
                                    +{traderNoItemsMap.get(trader.traderId)!.length - 3} more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}

                          {(isExpected || isNoShow) && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Button
                                size="sm"
                                variant="default"
                                className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 min-w-[44px]"
                                onClick={(e) => handleSignIn(trader.traderId, e)}
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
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
                                disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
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
                                  disabled={updateCheckInMutation.isPending || createCheckInMutation.isPending}
                                  data-testid={`button-noshow-${trader.traderId}`}
                                >
                                  <XCircle className="h-3.5 w-3.5 mr-1" />
                                  No Show
                                </Button>
                              )}
                            </div>
                          )}
                          {isSignedIn && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-3 text-xs border-slate-300 text-slate-600 hover:bg-slate-50 min-w-[44px]"
                              onClick={(e) => handleUndoCheckIn(trader, e)}
                              disabled={updateCheckInMutation.isPending}
                              data-testid={`button-undo-checkin-${trader.traderId}`}
                            >
                              <Undo2 className="h-3.5 w-3.5 mr-1" />
                              Undo
                            </Button>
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

      <Dialog open={profileDialogOpen} onOpenChange={setProfileDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto overflow-x-hidden w-[calc(100%-2rem)] rounded-lg">
          {selectedTrader && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-2xl font-bold text-primary">
                      {selectedTrader.businessName.split(' ').slice(0, 2).map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="text-xl font-serif truncate">{selectedTrader.businessName}</DialogTitle>
                    <p className="text-muted-foreground truncate">{selectedTrader.contactName}</p>
                    {(() => {
                      const traderIssues = issueSummaryMap.get(selectedTrader.id);
                      if (!traderIssues || (traderIssues.open === 0 && traderIssues.escalated === 0 && traderIssues.resolved === 0)) return null;
                      return (
                        <div className="flex items-center gap-1.5 mt-1.5" data-testid="profile-issue-summary">
                          {traderIssues.open > 0 && (
                            <Badge className="bg-red-100 text-red-700 text-[10px] gap-0.5 px-1.5 py-0" data-testid="profile-badge-open-issues">
                              <AlertCircle className="h-2.5 w-2.5" />
                              {traderIssues.open} open
                            </Badge>
                          )}
                          {traderIssues.escalated > 0 && (
                            <Badge className="bg-orange-100 text-orange-700 text-[10px] gap-0.5 px-1.5 py-0" data-testid="profile-badge-escalated-issues">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {traderIssues.escalated} escalated
                            </Badge>
                          )}
                          {traderIssues.resolved > 0 && (
                            <Badge className="bg-emerald-100 text-emerald-700 text-[10px] gap-0.5 px-1.5 py-0" data-testid="profile-badge-resolved-issues">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              {traderIssues.resolved} resolved
                            </Badge>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </DialogHeader>

              <Tabs defaultValue="details" className="mt-4 overflow-hidden">
                <TabsList className="w-full">
                  <TabsTrigger value="details" className="flex-1">Details</TabsTrigger>
                  <TabsTrigger value="documents" className="flex-1">Documents</TabsTrigger>
                  <TabsTrigger value="notes" className="flex-1">Notes</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-muted/50 min-h-[72px] flex flex-col justify-center">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Category</p>
                      <p className="font-medium mt-1 truncate">{selectedTrader.category}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 min-h-[72px] flex flex-col justify-center">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Status</p>
                      <p className="font-medium mt-1 capitalize">{selectedTrader.status}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 min-h-[72px] flex flex-col justify-center">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Member Since</p>
                      <p className="font-medium mt-1">
                        {selectedTrader.createdAt 
                          ? new Date(selectedTrader.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
                          : 'Unknown'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 min-h-[72px] flex flex-col justify-center">
                      <p className="text-xs text-muted-foreground uppercase tracking-wide">Documents</p>
                      <p className="font-medium mt-1">{traderDocuments.length} uploaded</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Contact Information</h4>
                    <div className="space-y-2">
                      <a href={`tel:${selectedTrader.phone}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{selectedTrader.phone}</span>
                      </a>
                      <a href={`mailto:${selectedTrader.email}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors min-w-0">
                        <Mail className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="truncate">{selectedTrader.email}</span>
                      </a>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="documents" className="mt-4 space-y-3">
                  {loadingDocuments ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                  ) : traderDocuments.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No documents uploaded yet.</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2 mb-4">
                        <div className="text-center p-2 bg-green-50 rounded-lg">
                          <p className="text-lg font-bold text-green-600">{getDocumentStats().approved}</p>
                          <p className="text-xs text-green-600">Approved</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded-lg">
                          <p className="text-lg font-bold text-blue-600">{getDocumentStats().pending}</p>
                          <p className="text-xs text-blue-600">Pending</p>
                        </div>
                        <div className="text-center p-2 bg-red-50 rounded-lg">
                          <p className="text-lg font-bold text-red-600">{getDocumentStats().rejected}</p>
                          <p className="text-xs text-red-600">Rejected</p>
                        </div>
                      </div>
                      {traderDocuments.map((doc) => {
                        const statusInfo = docStatusConfig[doc.status as keyof typeof docStatusConfig];
                        const StatusIcon = statusInfo?.icon || Clock;
                        const getDocExpiryBg = (expiryDate: string | null | undefined) => {
                          if (!expiryDate) return { bg: '', textClass: '', label: '' };
                          const expiry = new Date(expiryDate);
                          const now = new Date();
                          expiry.setHours(0, 0, 0, 0);
                          now.setHours(0, 0, 0, 0);
                          const daysLeft = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                          if (daysLeft <= 0) return { bg: 'bg-red-50 border-red-200', textClass: 'text-red-600', label: 'Expired' };
                          if (daysLeft <= 30) return { bg: 'bg-orange-50 border-orange-200', textClass: 'text-orange-600', label: `Expires in ${daysLeft}d` };
                          return { bg: '', textClass: '', label: '' };
                        };
                        const expiryInfo = getDocExpiryBg(doc.expiryDate);
                        return (
                          <div key={doc.id} className={`p-3 sm:p-4 rounded-lg border ${expiryInfo.bg}`}>
                            <div className="flex items-start gap-3">
                              <FileText className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm sm:text-base">
                                  {DOCUMENT_TYPE_LABELS[doc.documentType] || 
                                    doc.documentType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                                </p>
                                <p className="text-xs sm:text-sm text-muted-foreground truncate">{doc.fileName}</p>
                                {doc.expiryDate && <p className={`text-xs truncate ${expiryInfo.textClass || 'text-muted-foreground'}`}>Expires: {doc.expiryDate}{expiryInfo.label ? ` (${expiryInfo.label})` : ''}</p>}
                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                  <Badge className={`${statusInfo?.color || 'bg-gray-100 text-gray-700'} shrink-0`}>
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {statusInfo?.label || doc.status}
                                  </Badge>
                                  {doc.fileUrl && (
                                    <>
                                      <Button 
                                        variant="ghost" 
                                        size="icon"
                                        className="h-7 w-7 shrink-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          window.open(doc.fileUrl, '_blank');
                                        }}
                                        title="View document"
                                        data-testid={`view-document-${doc.id}`}
                                      >
                                        <Eye className="h-4 w-4" />
                                      </Button>
                                      <Button 
                                        variant="ghost" 
                                        size="icon"
                                        className="h-7 w-7 shrink-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const link = document.createElement('a');
                                          link.href = doc.fileUrl;
                                          link.download = doc.fileName;
                                          link.click();
                                        }}
                                        title="Download document"
                                        data-testid={`download-document-${doc.id}`}
                                      >
                                        <Download className="h-4 w-4" />
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </TabsContent>

                <TabsContent value="notes" className="mt-4 space-y-3">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Add a note..."
                      rows={2}
                      value={newNoteContent}
                      onChange={(e) => setNewNoteContent(e.target.value)}
                      className="text-[16px] sm:text-sm"
                      data-testid="input-mm-note"
                    />
                    <Button 
                      size="sm" 
                      className="shrink-0 self-end"
                      onClick={handleAddNote}
                      disabled={savingNote || !newNoteContent.trim()}
                      data-testid="button-mm-add-note"
                    >
                      {savingNote ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    </Button>
                  </div>
                  {loadingNotes ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    </div>
                  ) : traderNotesList.length === 0 ? (
                    <p className="text-center text-muted-foreground py-6">No notes for this trader.</p>
                  ) : (
                    <div className="max-h-[300px] overflow-y-auto space-y-3 pr-1" data-testid="mm-notes-timeline">
                      {traderNotesList.map((note) => (
                        <div key={note.id} className="border-l-2 border-primary/20 pl-3 py-1" data-testid={`mm-note-${note.id}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {note.authorRole === 'market_manager' ? 'Market Manager' : 'Organiser'}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {note.authorName} &middot; {new Date(note.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="text-sm">{note.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>

              <div className="flex gap-2 mt-4 pt-4 border-t">
                <Button variant="outline" className="flex-1 gap-2" asChild>
                  <a href={`tel:${selectedTrader.phone}`}>
                    <Phone className="h-4 w-4" />
                    Call
                  </a>
                </Button>
                <Button variant="outline" className="flex-1 gap-2" asChild>
                  <a href={`mailto:${selectedTrader.email}`}>
                    <Mail className="h-4 w-4" />
                    Email
                  </a>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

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
