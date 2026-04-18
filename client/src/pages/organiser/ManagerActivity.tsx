import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Activity,
  AlertTriangle,
  Bomb,
  ClipboardCheck,
  ClipboardList,
  FileText,
  LogIn,
  LogOut,
  Loader2,
  NotebookPen,
  UserCheck,
} from "lucide-react";

interface ManagerActivityEntry {
  id: string;
  actionType: string;
  actionLabel: string;
  managerName: string;
  marketId: string | null;
  marketName: string | null;
  timestamp: string;
  description: string;
  traderId?: string | null;
  traderName?: string | null;
}

interface ManagerActivityResponse {
  entries: ManagerActivityEntry[];
  total: number;
  managers: string[];
}

interface MarketSummary {
  id: string;
  name: string;
  date?: string;
}

const ACTION_TYPES: { value: string; label: string }[] = [
  { value: "all", label: "All actions" },
  { value: "shift_sign_in", label: "Shift sign-in" },
  { value: "shift_sign_out", label: "Shift sign-out" },
  { value: "trader_check", label: "Trader checklist" },
  { value: "visual_check", label: "Visual check" },
  { value: "site_diary", label: "Site diary" },
  { value: "incident", label: "Incident" },
  { value: "checklist_opening", label: "Opening checklist" },
  { value: "checklist_closing", label: "Closing checklist" },
  { value: "checklist_packdown", label: "Packdown checklist" },
  { value: "bomb_check", label: "Bomb check" },
];

function iconFor(actionType: string) {
  if (actionType === "shift_sign_in") return LogIn;
  if (actionType === "shift_sign_out") return LogOut;
  if (actionType === "trader_check") return ClipboardCheck;
  if (actionType === "visual_check") return UserCheck;
  if (actionType === "site_diary") return NotebookPen;
  if (actionType === "incident") return AlertTriangle;
  if (actionType.startsWith("checklist_")) return ClipboardList;
  if (actionType === "bomb_check") return Bomb;
  return FileText;
}

function colorFor(actionType: string) {
  if (actionType === "incident") return "text-red-600 bg-red-50";
  if (actionType === "shift_sign_in") return "text-emerald-600 bg-emerald-50";
  if (actionType === "shift_sign_out") return "text-slate-600 bg-slate-100";
  if (actionType === "bomb_check") return "text-orange-600 bg-orange-50";
  if (actionType === "trader_check" || actionType === "visual_check") return "text-indigo-600 bg-indigo-50";
  if (actionType.startsWith("checklist_")) return "text-blue-600 bg-blue-50";
  if (actionType === "site_diary") return "text-amber-600 bg-amber-50";
  return "text-muted-foreground bg-muted";
}

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDayHeader(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  if (isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE = 50;

export default function ManagerActivity() {
  const [managerName, setManagerName] = useState<string>("all");
  const [marketId, setMarketId] = useState<string>("all");
  const [actionType, setActionType] = useState<string>("all");
  const [startDate, setStartDate] = useState<string>(isoDaysAgo(7));
  const [endDate, setEndDate] = useState<string>(todayIso());
  const [pages, setPages] = useState<number>(1);

  // Reset accumulated pages whenever filters change
  useEffect(() => {
    setPages(1);
  }, [managerName, marketId, actionType, startDate, endDate]);

  const filterParams = useMemo(() => {
    const params = new URLSearchParams();
    if (managerName !== "all") params.set("managerName", managerName);
    if (marketId !== "all") params.set("marketId", marketId);
    if (actionType !== "all") params.set("actionType", actionType);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    return params.toString();
  }, [managerName, marketId, actionType, startDate, endDate]);

  const { data, isLoading, isFetching } = useQuery<ManagerActivityResponse>({
    queryKey: ["/api/manager-activity", filterParams, pages],
    queryFn: async () => {
      const params = new URLSearchParams(filterParams);
      params.set("limit", String(PAGE_SIZE * pages));
      params.set("offset", "0");
      const res = await fetch(`/api/manager-activity?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch manager activity");
      return res.json();
    },
  });

  const { data: markets = [] } = useQuery<MarketSummary[]>({
    queryKey: ["/api/markets"],
    queryFn: async () => {
      const res = await fetch("/api/markets");
      if (!res.ok) throw new Error("Failed to fetch markets");
      return res.json();
    },
  });

  const entries = data?.entries ?? [];
  const total = data?.total ?? 0;
  const managerOptions = data?.managers ?? [];

  // Group entries by date for timeline display
  const groups = useMemo(() => {
    const map = new Map<string, ManagerActivityEntry[]>();
    for (const e of entries) {
      const key = e.timestamp.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(e);
      map.set(key, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  const resetFilters = () => {
    setManagerName("all");
    setMarketId("all");
    setActionType("all");
    setStartDate(isoDaysAgo(7));
    setEndDate(todayIso());
  };

  const hasMore = entries.length < total;

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Market Manager Activity
            </h1>
            <p className="text-muted-foreground mt-1">
              A unified, read-only feed of every action performed by market managers.
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <Label htmlFor="filter-manager" className="text-xs">Manager</Label>
                <Select value={managerName} onValueChange={setManagerName}>
                  <SelectTrigger id="filter-manager" data-testid="select-manager">
                    <SelectValue placeholder="All managers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All managers</SelectItem>
                    {managerOptions.map((name) => (
                      <SelectItem key={name} value={name}>{name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filter-market" className="text-xs">Market</Label>
                <Select value={marketId} onValueChange={setMarketId}>
                  <SelectTrigger id="filter-market" data-testid="select-market">
                    <SelectValue placeholder="All markets" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All markets</SelectItem>
                    {markets.map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.name}{m.date ? ` — ${m.date}` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filter-action" className="text-xs">Action type</Label>
                <Select value={actionType} onValueChange={setActionType}>
                  <SelectTrigger id="filter-action" data-testid="select-action-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_TYPES.map((a) => (
                      <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="filter-start" className="text-xs">From</Label>
                <Input
                  id="filter-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  data-testid="input-start-date"
                />
              </div>
              <div>
                <Label htmlFor="filter-end" className="text-xs">To</Label>
                <Input
                  id="filter-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  data-testid="input-end-date"
                />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground" data-testid="text-result-count">
                {isLoading ? "Loading…" : `${total.toLocaleString()} action${total === 1 ? "" : "s"}`}
              </span>
              <Button variant="ghost" size="sm" onClick={resetFilters} data-testid="button-reset-filters">
                Reset filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : entries.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Activity className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-muted-foreground" data-testid="text-empty">
                No activity found for the selected filters.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {groups.map(([dateKey, dayEntries]) => (
              <div key={dateKey} data-testid={`group-day-${dateKey}`}>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  {formatDayHeader(dateKey)}
                </h2>
                <Card>
                  <CardContent className="p-0">
                    <ul className="divide-y">
                      {dayEntries.map((entry) => {
                        const Icon = iconFor(entry.actionType);
                        return (
                          <li
                            key={entry.id}
                            className="flex items-start gap-3 p-4"
                            data-testid={`row-activity-${entry.id}`}
                          >
                            <div className={`shrink-0 rounded-full p-2 ${colorFor(entry.actionType)}`}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                <span className="font-medium text-sm" data-testid={`text-manager-${entry.id}`}>
                                  {entry.managerName}
                                </span>
                                <Badge variant="secondary" className="text-xs">
                                  {entry.actionLabel}
                                </Badge>
                                {entry.marketName && (
                                  <span className="text-xs text-muted-foreground" data-testid={`text-market-${entry.id}`}>
                                    @ {entry.marketName}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-foreground mt-1" data-testid={`text-description-${entry.id}`}>
                                {entry.description}
                              </p>
                            </div>
                            <span
                              className="text-xs text-muted-foreground tabular-nums shrink-0"
                              data-testid={`text-time-${entry.id}`}
                            >
                              {formatTime(entry.timestamp)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            ))}

            {hasMore && (
              <div className="flex justify-center pt-2">
                <Button
                  variant="outline"
                  onClick={() => setPages(pages + 1)}
                  disabled={isFetching}
                  data-testid="button-load-more"
                >
                  {isFetching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Load more
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </OrganiserLayout>
  );
}
