import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  ArrowUpCircle,
  Filter,
  XCircle,
} from "lucide-react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { TraderCheckIssue, Trader } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

type IssueStatus = "all" | "open" | "escalated" | "resolved";

export default function IssuesDashboard() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [statusFilter, setStatusFilter] = useState<IssueStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionIssueId, setActionIssueId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<"resolve" | "escalate" | null>(null);
  const [actionNotes, setActionNotes] = useState("");

  const { data: issues = [], isLoading: issuesLoading } = useQuery<TraderCheckIssue[]>({
    queryKey: ["/api/markets", marketId, "issues"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/issues`);
      if (!res.ok) throw new Error("Failed to fetch issues");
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

  const updateIssueMutation = useMutation({
    mutationFn: async ({ issueId, status, notes }: { issueId: string; status: string; notes?: string }) => {
      const res = await fetch(`/api/markets/${marketId}/issues/${issueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          resolvedBy: user?.name || "Market Manager",
          notes,
        }),
      });
      if (!res.ok) throw new Error("Failed to update issue");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "issues"] });
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "issues-summary"] });
      toast({ title: "Issue updated", description: "The issue status has been updated." });
      setActionIssueId(null);
      setActionType(null);
      setActionNotes("");
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update issue.", variant: "destructive" });
    },
  });

  const traderMap = new Map(traders.map((t) => [t.id, t]));

  const getDaysOpen = (flaggedDate: string): number => {
    const flagged = new Date(flaggedDate);
    const now = new Date();
    const diff = Math.floor((now.getTime() - flagged.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  const filteredIssues = issues
    .filter((issue) => {
      if (statusFilter !== "all" && issue.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const trader = traderMap.get(issue.traderId);
        const query = searchQuery.toLowerCase();
        const matchesTrader =
          trader?.contactName?.toLowerCase().includes(query) ||
          trader?.businessName?.toLowerCase().includes(query);
        const matchesLabel = issue.label?.toLowerCase().includes(query);
        const matchesCategory = issue.category?.toLowerCase().includes(query);
        if (!matchesTrader && !matchesLabel && !matchesCategory) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const statusOrder: Record<string, number> = { open: 0, escalated: 1, resolved: 2 };
      const statusDiff = (statusOrder[a.status] ?? 0) - (statusOrder[b.status] ?? 0);
      if (statusDiff !== 0) return statusDiff;
      if (a.status === "resolved" && b.status === "resolved") {
        return new Date(b.resolvedDate || b.updatedAt).getTime() - new Date(a.resolvedDate || a.updatedAt).getTime();
      }
      return getDaysOpen(b.flaggedDate) - getDaysOpen(a.flaggedDate);
    });

  const openCount = issues.filter((i) => i.status === "open").length;
  const escalatedCount = issues.filter((i) => i.status === "escalated").length;
  const today = new Date().toISOString().split("T")[0];
  const resolvedTodayCount = issues.filter(
    (i) => i.status === "resolved" && i.resolvedDate === today
  ).length;
  const unresolvedIssues = issues.filter((i) => i.status === "open" || i.status === "escalated");
  const avgDaysOpen =
    unresolvedIssues.length > 0
      ? Math.round(
          unresolvedIssues.reduce((sum, i) => sum + getDaysOpen(i.flaggedDate), 0) /
            unresolvedIssues.length
        )
      : 0;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "open":
        return (
          <Badge className="bg-red-100 text-red-700 border-red-200" data-testid="badge-status-open">
            <XCircle className="h-3 w-3 mr-1" />
            Open
          </Badge>
        );
      case "escalated":
        return (
          <Badge className="bg-orange-100 text-orange-700 border-orange-200" data-testid="badge-status-escalated">
            <ArrowUpCircle className="h-3 w-3 mr-1" />
            Escalated
          </Badge>
        );
      case "resolved":
        return (
          <Badge className="bg-green-100 text-green-700 border-green-200" data-testid="badge-status-resolved">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Resolved
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const handleAction = (issueId: string, type: "resolve" | "escalate") => {
    setActionIssueId(issueId);
    setActionType(type);
    setActionNotes("");
  };

  const submitAction = () => {
    if (!actionIssueId || !actionType) return;
    updateIssueMutation.mutate({
      issueId: actionIssueId,
      status: actionType === "resolve" ? "resolved" : "escalated",
      notes: actionNotes || undefined,
    });
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
            Issues Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Track and manage compliance issues across all traders
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="card-stat-open">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Open Issues</p>
                  <p className="text-3xl font-bold text-red-600 mt-1" data-testid="text-open-count">
                    {openCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
                  <XCircle className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-stat-escalated">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Escalated</p>
                  <p className="text-3xl font-bold text-orange-600 mt-1" data-testid="text-escalated-count">
                    {escalatedCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
                  <ArrowUpCircle className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-stat-resolved-today">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Resolved Today</p>
                  <p className="text-3xl font-bold text-green-600 mt-1" data-testid="text-resolved-today">
                    {resolvedTodayCount}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-stat-avg-days">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg Days Open</p>
                  <p className="text-3xl font-bold text-foreground mt-1" data-testid="text-avg-days">
                    {avgDaysOpen}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Clock className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by trader name or issue..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-issues"
            />
          </div>
          <div className="flex gap-2">
            {(["all", "open", "escalated", "resolved"] as IssueStatus[]).map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? "default" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(status)}
                data-testid={`button-filter-${status}`}
              >
                {status === "all" ? (
                  <>
                    <Filter className="h-3 w-3 mr-1" />
                    All
                  </>
                ) : (
                  status.charAt(0).toUpperCase() + status.slice(1)
                )}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {issuesLoading ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                Loading issues...
              </CardContent>
            </Card>
          ) : filteredIssues.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground" data-testid="text-no-issues">
                {issues.length === 0
                  ? "No issues have been flagged for this market yet."
                  : "No issues match your current filters."}
              </CardContent>
            </Card>
          ) : (
            filteredIssues.map((issue) => {
              const trader = traderMap.get(issue.traderId);
              const daysOpen = getDaysOpen(issue.flaggedDate);
              const isActionTarget = actionIssueId === issue.id;

              return (
                <Card
                  key={issue.id}
                  className={`transition-all ${
                    issue.status === "open" && daysOpen >= 3
                      ? "border-red-300 bg-red-50/30"
                      : issue.status === "escalated"
                      ? "border-orange-300 bg-orange-50/30"
                      : ""
                  }`}
                  data-testid={`card-issue-${issue.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-3 flex-wrap">
                          {getStatusBadge(issue.status)}
                          <Badge variant="outline" className="text-xs">
                            {issue.category}
                          </Badge>
                          {issue.status !== "resolved" && (
                            <span
                              className={`text-xs font-medium ${
                                daysOpen >= 3 ? "text-red-600" : "text-muted-foreground"
                              }`}
                              data-testid={`text-days-open-${issue.id}`}
                            >
                              <Clock className="h-3 w-3 inline mr-1" />
                              {daysOpen === 0
                                ? "Flagged today"
                                : daysOpen === 1
                                ? "Flagged 1 day ago"
                                : `Flagged ${daysOpen} days ago`}
                            </span>
                          )}
                        </div>

                        <div>
                          <p className="font-semibold text-foreground" data-testid={`text-trader-name-${issue.id}`}>
                            {trader?.contactName || "Unknown Trader"}
                            {trader?.businessName && (
                              <span className="text-muted-foreground font-normal ml-2">
                                ({trader.businessName})
                              </span>
                            )}
                          </p>
                          <p className="text-sm text-foreground mt-1" data-testid={`text-issue-label-${issue.id}`}>
                            {issue.label}
                          </p>
                        </div>

                        {issue.flaggedNotes && (
                          <div className="text-sm text-muted-foreground bg-muted/50 rounded p-2">
                            <span className="font-medium">Notes:</span> {issue.flaggedNotes}
                          </div>
                        )}

                        {issue.escalationNotes && (
                          <div className="text-sm text-orange-700 bg-orange-50 rounded p-2">
                            <span className="font-medium">Escalation:</span> {issue.escalationNotes}
                          </div>
                        )}

                        {issue.status === "resolved" && (
                          <div className="text-sm text-green-700 bg-green-50 rounded p-2">
                            <span className="font-medium">Resolved</span>
                            {issue.resolvedBy && <> by {issue.resolvedBy}</>}
                            {issue.resolvedDate && <> on {issue.resolvedDate}</>}
                            {issue.resolutionNotes && <>: {issue.resolutionNotes}</>}
                          </div>
                        )}
                      </div>

                      {(issue.status === "open" || issue.status === "escalated") && (
                        <div className="flex gap-2 lg:flex-col">
                          <Button
                            size="sm"
                            variant="default"
                            className="bg-green-600 hover:bg-green-700"
                            onClick={() => handleAction(issue.id, "resolve")}
                            data-testid={`button-resolve-${issue.id}`}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Resolve
                          </Button>
                          {issue.status !== "escalated" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-orange-300 text-orange-700 hover:bg-orange-50"
                              onClick={() => handleAction(issue.id, "escalate")}
                              data-testid={`button-escalate-${issue.id}`}
                            >
                              <ArrowUpCircle className="h-4 w-4 mr-1" />
                              Escalate
                            </Button>
                          )}
                        </div>
                      )}
                    </div>

                    {isActionTarget && actionType && (
                      <div className="mt-4 pt-4 border-t space-y-3">
                        <p className="text-sm font-medium">
                          {actionType === "resolve" ? "Resolution Notes" : "Escalation Notes"}
                        </p>
                        <Textarea
                          placeholder={
                            actionType === "resolve"
                              ? "Describe how the issue was resolved..."
                              : "Describe why this issue is being escalated..."
                          }
                          value={actionNotes}
                          onChange={(e) => setActionNotes(e.target.value)}
                          data-testid={`textarea-action-notes-${issue.id}`}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={submitAction}
                            disabled={updateIssueMutation.isPending}
                            className={
                              actionType === "resolve"
                                ? "bg-green-600 hover:bg-green-700"
                                : "bg-orange-600 hover:bg-orange-700"
                            }
                            data-testid={`button-confirm-action-${issue.id}`}
                          >
                            {updateIssueMutation.isPending
                              ? "Saving..."
                              : actionType === "resolve"
                              ? "Confirm Resolution"
                              : "Confirm Escalation"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setActionIssueId(null);
                              setActionType(null);
                              setActionNotes("");
                            }}
                            data-testid={`button-cancel-action-${issue.id}`}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </MarketManagerLayout>
  );
}
