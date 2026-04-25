import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { jsPDF } from "jspdf";
import {
  Loader2, FileText, CheckCircle2, XCircle, AlertTriangle, Clock,
  ChevronDown, ChevronRight, Download, Eye, EyeOff, Calendar, Users,
  BookOpen, ShieldAlert, ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { SiteDiaryEntry, MarketChecklist, Trader, TraderCheckIn, TraderCheck, BombCheck } from "@shared/schema";

interface DailySummaryWithMarket {
  id: string;
  marketId: string;
  totalTraders: number;
  tradersCheckedIn: number;
  tradersNoShow: number;
  openingChecklistComplete: boolean;
  closingChecklistComplete: boolean;
  packdownChecklistComplete: boolean;
  openingTime: string | null;
  closingTime: string | null;
  incidentCount: number;
  diaryEntryCount: number;
  bombCheckCount: number;
  weatherConditions: string | null;
  temperature: string | null;
  highlights: string | null;
  issues: string | null;
  managerNotes: string | null;
  submittedBy: string | null;
  submittedAt: string;
  marketName: string;
  marketDate: string;
  marketEndDate: string | null;
  summaryDate: string;
}

interface AttendanceEntry {
  traderId: string;
  traderName: string;
  stallNumber: string | null;
  status: string;
  checkedInAt: string | null;
}

interface CheckInWithTrader extends TraderCheckIn {
  trader: Trader | null;
}

interface MarketSummaryData {
  attendanceList: AttendanceEntry[];
  checkIns: CheckInWithTrader[];
  incidents: SiteDiaryEntry[];
  diaryEntries: SiteDiaryEntry[];
  checklists: MarketChecklist[];
  bombChecks: BombCheck[];
  marketStart?: { startedAt: string | null; startedBy: string | null } | null;
  existingSummary?: {
    weatherConditions?: string | null;
    temperature?: string | null;
  } | null;
}

function formatMarketStartLine(marketStart?: { startedAt: string | null; startedBy: string | null } | null): string {
  if (!marketStart?.startedAt) return "Market not started.";
  const t = new Date(marketStart.startedAt).toLocaleTimeString("en-GB", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/London",
  });
  return `Market opened at ${t}${marketStart.startedBy ? ` by ${marketStart.startedBy}` : ""}.`;
}

function safeParse(json: string | null): string[] {
  if (!json) return [];
  try { return JSON.parse(json); } catch { return []; }
}

function ExpandedSummaryView({ summary, fullData, isLoadingData }: { summary: DailySummaryWithMarket; fullData?: MarketSummaryData; isLoadingData: boolean }) {
  const highlights = safeParse(summary.highlights);
  const issues = safeParse(summary.issues);

  if (isLoadingData) {
    return (
      <div className="mt-4 ml-7 flex items-center gap-2 text-sm text-muted-foreground py-4">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading full summary details...
      </div>
    );
  }

  const attendance = fullData?.attendanceList?.length
    ? fullData.attendanceList
    : (fullData?.checkIns || []).map(c => ({
        traderId: c.traderId,
        traderName: c.trader?.businessName || "Unknown Trader",
        stallNumber: c.stallNumber,
        status: c.status,
        checkedInAt: c.checkedInAt,
      }));
  const incidents = fullData?.incidents || [];
  const diaryEntries = fullData?.diaryEntries || [];
  const checklists = fullData?.checklists || [];
  const openingChecklist = checklists.find(c => c.type === "opening");
  const closingChecklist = checklists.find(c => c.type === "closing");
  const packdownChecklist = checklists.find(c => c.type === "packdown");

  // Multi-day markets show "Closing Checks" on every day except the final
  // day, and "Packdown Checks" only on the final day. Single-day markets
  // show both.
  const reportDate = summary.summaryDate || summary.marketDate;
  const marketEndDate = summary.marketEndDate || summary.marketDate;
  const isMultiDay = !!summary.marketEndDate && summary.marketEndDate !== summary.marketDate;
  const isFinalDay = reportDate === marketEndDate;
  const showClosingCard = !isMultiDay || !isFinalDay;
  const showPackdownCard = !isMultiDay || isFinalDay;

  return (
    <div className="mt-4 ml-7 space-y-6 pb-2">
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          Trader Attendance ({attendance.length})
        </h4>
        {attendance.length > 0 ? (
          <div className="rounded-lg border overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-2.5 bg-muted/50 text-xs font-medium text-muted-foreground border-b">
              <span>Trader</span>
              <span>Stall</span>
              <span>Status</span>
              <span>Time</span>
            </div>
            <div className="divide-y">
              {attendance.map((entry) => (
                <div key={entry.traderId} className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-2.5 text-sm items-center" data-testid={`row-attendance-${entry.traderId}`}>
                  <span className="font-medium truncate">{entry.traderName}</span>
                  <span className="text-muted-foreground">{entry.stallNumber || "-"}</span>
                  <Badge variant="outline" className={cn(
                    "text-xs",
                    entry.status === "checked-in" ? "bg-green-50 text-green-700 border-green-200" :
                    entry.status === "late" ? "bg-amber-50 text-amber-700 border-amber-200" :
                    entry.status === "no-show" ? "bg-red-50 text-red-700 border-red-200" :
                    "bg-muted text-muted-foreground"
                  )}>
                    {entry.status === "checked-in" ? "On Time" :
                     entry.status === "late" ? "Late" :
                     entry.status === "no-show" ? "No Show" :
                     "Expected"}
                  </Badge>
                  <span className="text-muted-foreground text-xs">
                    {entry.checkedInAt
                      ? new Date(entry.checkedInAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
                      : "-"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No trader attendance data available.</p>
        )}
      </div>

      <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm" data-testid="text-organiser-market-start">
        {formatMarketStartLine(fullData?.marketStart)}
      </div>

      <div className="space-y-3">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Checklists
        </h4>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-lg border p-3">
            <div className="flex items-center gap-2 mb-2">
              {summary.openingChecklistComplete ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <XCircle className="h-4 w-4 text-red-500" />
              )}
              <span className="text-sm font-medium">Opening Checks</span>
            </div>
            {summary.openingTime && (
              <p className="text-xs text-muted-foreground mb-2">Completed at {summary.openingTime}</p>
            )}
            {openingChecklist && (() => {
              const items = safeParse(openingChecklist.items);
              return items.length > 0 ? (
                <ul className="space-y-1">
                  {items.map((item: any, i: number) => (
                    <li key={i} className="flex items-center gap-1.5 text-xs">
                      {(typeof item === "object" && item.completed) ? (
                        <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-400 shrink-0" />
                      )}
                      <span>{typeof item === "object" ? item.label || item.text || item.name : item}</span>
                    </li>
                  ))}
                </ul>
              ) : null;
            })()}
          </div>
          {showClosingCard && (
            <div className="rounded-lg border p-3" data-testid="card-closing-checks">
              <div className="flex items-center gap-2 mb-2">
                {summary.closingChecklistComplete ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm font-medium">Closing Checks</span>
              </div>
              {summary.closingTime && (
                <p className="text-xs text-muted-foreground mb-2">Completed at {summary.closingTime}</p>
              )}
              {closingChecklist && (() => {
                const items = safeParse(closingChecklist.items);
                return items.length > 0 ? (
                  <ul className="space-y-1">
                    {items.map((item: any, i: number) => (
                      <li key={i} className="flex items-center gap-1.5 text-xs">
                        {(typeof item === "object" && item.completed) ? (
                          <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" />
                        ) : (
                          <XCircle className="h-3 w-3 text-red-400 shrink-0" />
                        )}
                        <span>{typeof item === "object" ? item.label || item.text || item.name : item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null;
              })()}
            </div>
          )}
          {showPackdownCard && (
            <div className="rounded-lg border p-3" data-testid="card-packdown-checks">
              <div className="flex items-center gap-2 mb-2">
                {summary.packdownChecklistComplete ? (
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm font-medium">Pack Down Checks</span>
              </div>
              {packdownChecklist && (() => {
                const items = safeParse(packdownChecklist.items);
                return items.length > 0 ? (
                  <ul className="space-y-1">
                    {items.map((item: any, i: number) => (
                      <li key={i} className="flex items-center gap-1.5 text-xs">
                        {(typeof item === "object" && item.completed) ? (
                          <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0" />
                        ) : (
                          <XCircle className="h-3 w-3 text-red-400 shrink-0" />
                        )}
                        <span>{typeof item === "object" ? item.label || item.text || item.name : item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null;
              })()}
            </div>
          )}
        </div>
        {summary.bombCheckCount > 0 && (
          <div className="rounded-lg border p-3 mt-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium">Hourly Bomb Checks</span>
              <Badge className="bg-red-100 text-red-700 hover:bg-red-100 ml-auto">
                {summary.bombCheckCount} completed
              </Badge>
            </div>
          </div>
        )}
      </div>

      {incidents.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5" />
            Incidents ({incidents.length})
          </h4>
          <div className="space-y-3">
            {incidents.map((incident) => (
              <div key={incident.id} className="rounded-lg border p-3 space-y-2" data-testid={`card-incident-${incident.id}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {incident.severity && (
                      <Badge variant="outline" className={cn(
                        "text-xs",
                        incident.severity === "critical" ? "bg-red-100 text-red-800 border-red-300" :
                        incident.severity === "high" ? "bg-orange-100 text-orange-800 border-orange-300" :
                        incident.severity === "medium" ? "bg-amber-100 text-amber-800 border-amber-300" :
                        "bg-gray-100 text-gray-700 border-gray-300"
                      )}>
                        {incident.severity}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {incident.resolved !== null && (
                      incident.resolved ? (
                        <Badge className="text-xs bg-green-100 text-green-700 border-green-200">Resolved</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">Open</Badge>
                      )
                    )}
                  </div>
                </div>
                <p className="text-sm">{incident.content}</p>
                {incident.location && (
                  <p className="text-xs text-muted-foreground">Location: {incident.location}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Logged: {format(new Date(incident.createdAt), "d MMM yyyy, HH:mm")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {diaryEntries.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            Site Diary ({diaryEntries.length})
          </h4>
          <div className="space-y-2">
            {diaryEntries.map((entry) => (
              <div key={entry.id} className="rounded-lg border p-3 space-y-1" data-testid={`card-diary-${entry.id}`}>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs capitalize">{entry.category}</Badge>
                  <Badge variant="outline" className={cn(
                    "text-xs",
                    entry.priority === "high" ? "bg-red-50 text-red-700 border-red-200" :
                    entry.priority === "medium" ? "bg-amber-50 text-amber-700 border-amber-200" :
                    "bg-gray-50 text-gray-600 border-gray-200"
                  )}>
                    {entry.priority}
                  </Badge>
                  {entry.author && <span className="text-xs text-muted-foreground">by {entry.author}</span>}
                </div>
                <p className="text-sm">{entry.content}</p>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(entry.createdAt), "d MMM yyyy, HH:mm")}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {highlights.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Highlights</p>
          <ul className="text-sm space-y-1">
            {highlights.map((h: string, i: number) => (
              <li key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {issues.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Issues</p>
          <ul className="text-sm space-y-1">
            {issues.map((issue: string, i: number) => (
              <li key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />
                <span>{issue}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.managerNotes && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Manager Notes</p>
          <p className="text-sm bg-muted/50 rounded-lg p-3">{summary.managerNotes}</p>
        </div>
      )}

      <TraderChecksSection marketId={summary.marketId} />

      <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
        <Clock className="h-3.5 w-3.5" />
        Submitted {format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}
      </div>
    </div>
  );
}

interface CheckItemData {
  checkId: string;
  category: string;
  label: string;
  response: "yes" | "no" | "na" | null;
  notes: string;
}

function TraderChecksSection({ marketId }: { marketId: string }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedTraderId, setSelectedTraderId] = useState<string | null>(null);

  const { data: traderChecks = [], isLoading } = useQuery<TraderCheck[]>({
    queryKey: [`/api/markets/${marketId}/trader-checks`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/trader-checks`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: isExpanded,
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) throw new Error("Failed to fetch traders");
      return res.json();
    },
    enabled: isExpanded,
  });

  const submittedChecks = traderChecks.filter(c => c.status === "submitted");

  const selectedCheck = selectedTraderId
    ? submittedChecks.find(c => c.traderId === selectedTraderId)
    : null;
  const selectedTrader = selectedTraderId
    ? traders.find(t => t.id === selectedTraderId)
    : null;

  const checkItems: CheckItemData[] = (() => {
    if (!selectedCheck) return [];
    const raw = selectedCheck.checkItems;
    if (!raw) return [];
    if (typeof raw === "string") {
      try { return JSON.parse(raw); } catch { return []; }
    }
    if (Array.isArray(raw)) return raw as CheckItemData[];
    return [];
  })();

  const categories = Array.from(new Set(checkItems.map(i => i.category)));

  return (
    <div className="space-y-3">
      <button
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors w-full"
        onClick={() => setIsExpanded(!isExpanded)}
        data-testid="button-toggle-trader-checks"
      >
        {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        <ClipboardList className="h-3.5 w-3.5" />
        Trader Checks ({isExpanded ? submittedChecks.length : "..."})
      </button>

      {isExpanded && (
        <div className="space-y-3">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading trader checks...
            </div>
          ) : submittedChecks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No trader checks submitted for this market day.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {submittedChecks.map((check) => {
                  const trader = traders.find(t => t.id === check.traderId);
                  const isSelected = selectedTraderId === check.traderId;
                  return (
                    <Button
                      key={check.id}
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      className="text-xs gap-1.5"
                      onClick={() => setSelectedTraderId(isSelected ? null : check.traderId)}
                      data-testid={`button-trader-check-${check.traderId}`}
                    >
                      {check.checkType === "visual" ? (
                        <Eye className="h-3.5 w-3.5 text-blue-500" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                      {trader?.businessName || "Unknown Trader"}
                    </Button>
                  );
                })}
              </div>

              {selectedCheck && selectedTrader && (
                <div className="rounded-lg border p-4 space-y-4" data-testid={`panel-trader-check-${selectedTraderId}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm">{selectedTrader.businessName}</p>
                      <p className="text-xs text-muted-foreground">{selectedTrader.contactName} · {selectedTrader.category}</p>
                    </div>
                    <div className="text-right">
                      <Badge className={selectedCheck.checkType === "visual" ? "bg-blue-100 text-blue-700 text-xs" : "bg-emerald-100 text-emerald-700 text-xs"}>
                        {selectedCheck.checkType === "visual" ? "Visual Check" : "Full Check"}
                      </Badge>
                      {selectedCheck.submittedAt && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {format(new Date(selectedCheck.submittedAt), "d MMM yyyy, HH:mm")}
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedCheck.checkType === "visual" ? (
                    <div className="rounded-lg border p-3 bg-blue-50/50 space-y-2">
                      <div className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-blue-600" />
                        <p className="text-sm font-medium">Visual inspection completed</p>
                      </div>
                      {selectedCheck.visualCheckNotes && (
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Manager Notes</p>
                          <p className="text-sm whitespace-pre-wrap">{selectedCheck.visualCheckNotes}</p>
                        </div>
                      )}
                      {!selectedCheck.visualCheckNotes && (
                        <p className="text-xs text-muted-foreground">No additional notes recorded.</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg border p-3 bg-emerald-50/50 space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <p className="text-sm font-medium">Full H&S Check</p>
                      </div>
                      {categories.length === 0 && (
                        <p className="text-xs text-muted-foreground">No checklist items recorded for this check.</p>
                      )}
                    </div>
                  )}

                  {categories.map((category) => {
                    const items = checkItems.filter(i => i.category === category);
                    return (
                      <div key={category} className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{category}</p>
                        <div className="space-y-1.5">
                          {items.map((item, idx) => (
                            <div key={item.checkId} className="flex items-start gap-2 text-xs" data-testid={`check-result-${item.checkId}`}>
                              <div className="shrink-0 mt-0.5">
                                {item.response === "yes" ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                ) : item.response === "no" ? (
                                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                                ) : item.response === "na" ? (
                                  <span className="inline-block w-3.5 h-3.5 rounded-full bg-slate-200 text-center text-[8px] leading-[14px] font-bold text-slate-500">—</span>
                                ) : (
                                  <span className="inline-block w-3.5 h-3.5 rounded-full border border-slate-300" />
                                )}
                              </div>
                              <div className="flex-1">
                                <span>{item.label}</span>
                                {item.notes && (
                                  <p className="text-muted-foreground italic mt-0.5">Note: {item.notes}</p>
                                )}
                              </div>
                              <Badge variant="outline" className={cn(
                                "text-[10px] shrink-0",
                                item.response === "yes" ? "bg-green-50 text-green-700 border-green-200" :
                                item.response === "no" ? "bg-red-50 text-red-700 border-red-200" :
                                item.response === "na" ? "bg-slate-50 text-slate-500 border-slate-200" :
                                "bg-muted text-muted-foreground"
                              )}>
                                {item.response === "yes" ? "Yes" : item.response === "no" ? "No" : item.response === "na" ? "N/A" : "—"}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function loadLogoAsDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    fetch("https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg")
      .then(res => res.text())
      .then(svgText => {
        const svgDataUrl = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const size = 120;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) { resolve(null); return; }
          ctx.filter = "brightness(0) invert(1)";
          ctx.drawImage(img, 0, 0, size, size);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => resolve(null);
        img.src = svgDataUrl;
      })
      .catch(() => resolve(null));
  });
}

async function downloadFullSummaryPDF(summary: DailySummaryWithMarket, fullData?: MarketSummaryData | null) {
  const doc = new jsPDF();
  const highlights = safeParse(summary.highlights);
  const issues = safeParse(summary.issues);

  let logoDataUrl: string | null = null;
  try { logoDataUrl = await loadLogoAsDataUrl(); } catch { /* continue without logo */ }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  const lineHeight = 6;

  const GREEN = { r: 42, g: 86, b: 54 };
  const GOLD = { r: 194, g: 155, b: 70 };
  const CHARCOAL = { r: 35, g: 40, b: 35 };
  const LIGHT_GREEN = { r: 235, g: 245, b: 238 };
  const LIGHT_GOLD = { r: 252, g: 247, b: 235 };
  const WHITE = { r: 255, g: 255, b: 255 };
  const GREY = { r: 120, g: 120, b: 120 };

  let y = 0;
  let currentPage = 1;

  const footerHeight = 14;
  const headerHeight = 18;
  const safeBottom = pageHeight - footerHeight - 5;

  const addFooter = () => {
    doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
    doc.rect(0, pageHeight - footerHeight, pageWidth, footerHeight, "F");
    doc.setFontSize(7);
    doc.setFont("times", "normal");
    doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
    doc.text("Real Food Markets \u2014 Daily Summary Report", margin, pageHeight - 5);
    doc.text(`Page ${currentPage}`, pageWidth - margin, pageHeight - 5, { align: "right" });
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
  };

  const addContinuationHeader = () => {
    doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
    doc.rect(0, 0, pageWidth, 14, "F");
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", margin, 2, 10, 10);
    }
    const textOffset = logoDataUrl ? margin + 13 : margin;
    doc.setFontSize(10);
    doc.setFont("times", "bold");
    doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
    doc.text("Real Food", textOffset, 9);
    doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
    doc.setFont("times", "normal");
    doc.setFontSize(7);
    doc.text(`${summary.marketName} \u2014 Daily Summary`, pageWidth - margin, 9, { align: "right" });
    doc.setFillColor(GOLD.r, GOLD.g, GOLD.b);
    doc.rect(0, 14, pageWidth, 1.5, "F");
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
  };

  const checkPage = (neededSpace: number = 20) => {
    if (y > safeBottom - neededSpace) {
      addFooter();
      doc.addPage();
      currentPage++;
      addContinuationHeader();
      y = headerHeight;
    }
  };

  const addText = (text: string, fontSize: number, bold: boolean = false, color = CHARCOAL, indent = 0) => {
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setTextColor(color.r, color.g, color.b);
    const lines = doc.splitTextToSize(text, contentWidth - indent);
    for (const line of lines) {
      checkPage();
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  const addSectionHeader = (title: string) => {
    checkPage(15);
    y += 3;
    doc.setFillColor(LIGHT_GREEN.r, LIGHT_GREEN.g, LIGHT_GREEN.b);
    doc.roundedRect(margin, y - 5, contentWidth, 9, 1.5, 1.5, "F");
    doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
    doc.rect(margin, y - 5, 3, 9, "F");
    doc.setFontSize(11);
    doc.setFont("times", "bold");
    doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
    doc.text(title, margin + 7, y + 1);
    y += 10;
  };

  const addGoldDivider = () => {
    checkPage();
    doc.setDrawColor(GOLD.r, GOLD.g, GOLD.b);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    doc.setLineWidth(0.2);
    y += 5;
  };

  doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
  doc.rect(0, 0, pageWidth, 50, "F");

  doc.setFillColor(GOLD.r, GOLD.g, GOLD.b);
  doc.rect(0, 50, pageWidth, 2, "F");

  if (logoDataUrl) {
    doc.addImage(logoDataUrl, "PNG", margin, 8, 18, 18);
  }
  const brandX = logoDataUrl ? margin + 22 : margin;

  doc.setFontSize(18);
  doc.setFont("times", "bold");
  doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
  doc.text("Real Food", brandX, 18);

  doc.setFontSize(9);
  doc.setFont("times", "normal");
  doc.setTextColor(GOLD.r, GOLD.g, GOLD.b);
  doc.text("MARKETS", brandX, 24);

  doc.setFontSize(14);
  doc.setFont("times", "bold");
  doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
  doc.text("Daily Summary Report", margin, 36);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
  doc.text(summary.marketName, margin, 43);

  const headerDate = summary.summaryDate || summary.marketDate;
  const dateStr = headerDate ? format(new Date(headerDate), "EEEE, d MMMM yyyy") : "Unknown Date";
  doc.setFontSize(9);
  doc.setTextColor(200, 220, 200);
  doc.text(dateStr, margin, 49);

  doc.setFillColor(LIGHT_GOLD.r, LIGHT_GOLD.g, LIGHT_GOLD.b);
  doc.rect(margin, 55, contentWidth, 14, "F");
  doc.setDrawColor(GOLD.r, GOLD.g, GOLD.b);
  doc.setLineWidth(0.3);
  doc.rect(margin, 55, contentWidth, 14, "S");

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GREY.r, GREY.g, GREY.b);
  if (summary.submittedBy) {
    doc.text(`Submitted by: ${summary.submittedBy}`, margin + 4, 62);
  }
  doc.text(`Date: ${format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}`, margin + 4, 67);

  const statsY = 55;
  const statsX = pageWidth - margin - 60;
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
  doc.text(String(summary.totalTraders), statsX + 10, statsY + 8);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(GREY.r, GREY.g, GREY.b);
  doc.text("Traders", statsX + 10, statsY + 12);

  if (summary.incidentCount > 0) {
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(180, 60, 30);
    doc.text(String(summary.incidentCount), statsX + 40, statsY + 8);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(GREY.r, GREY.g, GREY.b);
    doc.text("Incidents", statsX + 40, statsY + 12);
  }

  y = 78;

  const attendance = fullData?.attendanceList?.length
    ? fullData.attendanceList
    : (fullData?.checkIns || []).map(c => ({
        traderId: c.traderId,
        traderName: c.trader?.businessName || "Unknown Trader",
        stallNumber: c.stallNumber,
        status: c.status,
        checkedInAt: c.checkedInAt,
      }));

  const checkedIn = attendance.length > 0 ? attendance.filter(a => a.status === "checked-in").length : summary.tradersCheckedIn;
  const noShow = attendance.length > 0 ? attendance.filter(a => a.status === "no-show").length : summary.tradersNoShow;
  const late = attendance.length > 0 ? attendance.filter(a => a.status === "late").length : 0;
  const expected = attendance.length || summary.totalTraders;
  const checkInRate = expected > 0 ? Math.round(((checkedIn + late) / expected) * 100) : 0;

  addSectionHeader("Market Overview");
  checkPage(35);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y - 2, contentWidth, 28, 2, 2, "F");
  const ovBoxWidth = contentWidth / 5;
  const ovStatsY = y + 6;
  const ovStats = [
    { label: "Expected", value: String(expected), color: GREEN },
    { label: "Checked In", value: String(checkedIn), color: { r: 34, g: 139, b: 34 } },
    { label: "No-Show", value: String(noShow), color: { r: 220, g: 53, b: 69 } },
    { label: "Late", value: String(late), color: { r: 180, g: 130, b: 20 } },
    { label: "Check-in %", value: `${checkInRate}%`, color: GREEN },
  ];
  ovStats.forEach((stat, idx) => {
    const cx = margin + ovBoxWidth * idx + ovBoxWidth / 2;
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(stat.color.r, stat.color.g, stat.color.b);
    doc.text(stat.value, cx, ovStatsY, { align: "center" });
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(GREY.r, GREY.g, GREY.b);
    doc.text(stat.label, cx, ovStatsY + 8, { align: "center" });
  });
  y += 32;
  addGoldDivider();

  addSectionHeader("Trader Attendance");
  if (attendance.length > 0) {
    const colWidths = [contentWidth * 0.4, contentWidth * 0.15, contentWidth * 0.25, contentWidth * 0.2];
    const colX = [margin, margin + colWidths[0], margin + colWidths[0] + colWidths[1], margin + colWidths[0] + colWidths[1] + colWidths[2]];

    checkPage(15);
    doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
    doc.rect(margin, y - 4, contentWidth, 7, "F");
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(WHITE.r, WHITE.g, WHITE.b);
    doc.text("Trader", colX[0] + 3, y);
    doc.text("Stall", colX[1] + 3, y);
    doc.text("Status", colX[2] + 3, y);
    doc.text("Time", colX[3] + 3, y);
    y += 6;

    attendance.forEach((entry, idx) => {
      checkPage(8);
      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 248);
        doc.rect(margin, y - 4, contentWidth, 7, "F");
      }
      const statusLabel = entry.status === "checked-in" ? "On Time" :
        entry.status === "late" ? "Late" :
        entry.status === "no-show" ? "No Show" : "Expected";
      const time = entry.checkedInAt
        ? new Date(entry.checkedInAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
        : "-";

      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
      doc.text(entry.traderName.substring(0, 30), colX[0] + 3, y);
      doc.text(entry.stallNumber || "-", colX[1] + 3, y);

      const statusColor = entry.status === "checked-in" ? GREEN :
        entry.status === "late" ? { r: 180, g: 130, b: 20 } :
        entry.status === "no-show" ? { r: 180, g: 50, b: 40 } : GREY;
      doc.setTextColor(statusColor.r, statusColor.g, statusColor.b);
      doc.setFont("helvetica", "bold");
      doc.text(statusLabel, colX[2] + 3, y);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(GREY.r, GREY.g, GREY.b);
      doc.text(time, colX[3] + 3, y);
      y += 7;
    });
  } else {
    addText(`Total: ${summary.totalTraders}  |  On Time: ${summary.tradersCheckedIn}  |  No Show: ${summary.tradersNoShow}`, 9, false, CHARCOAL, 2);
  }
  y += 2;
  addGoldDivider();

  addText(formatMarketStartLine(fullData?.marketStart), 9, true, CHARCOAL, 2);
  y += 2;
  addGoldDivider();

  addSectionHeader("Checklists");
  // Multi-day markets show "Closing Checks" on every day except the final
  // day, and "Packdown Checks" only on the final day. Single-day markets
  // show both.
  const pdfReportDate = summary.summaryDate || summary.marketDate;
  const pdfMarketEndDate = summary.marketEndDate || summary.marketDate;
  const pdfIsMultiDay = !!summary.marketEndDate && summary.marketEndDate !== summary.marketDate;
  const pdfIsFinalDay = pdfReportDate === pdfMarketEndDate;
  const pdfShowClosing = !pdfIsMultiDay || !pdfIsFinalDay;
  const pdfShowPackdown = !pdfIsMultiDay || pdfIsFinalDay;

  const openIcon = summary.openingChecklistComplete ? "PASS" : "FAIL";
  const closeIcon = summary.closingChecklistComplete ? "PASS" : "FAIL";
  const packdownIcon = summary.packdownChecklistComplete ? "PASS" : "FAIL";
  const openColor = summary.openingChecklistComplete ? GREEN : { r: 180, g: 50, b: 40 };
  const closeColor = summary.closingChecklistComplete ? GREEN : { r: 180, g: 50, b: 40 };
  const packdownColor = summary.packdownChecklistComplete ? GREEN : { r: 180, g: 50, b: 40 };

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(openColor.r, openColor.g, openColor.b);
  doc.text(`[${openIcon}]`, margin + 2, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
  doc.text(`  Opening Checks${summary.openingTime ? ` — ${summary.openingTime}` : ""}`, margin + 16, y);
  y += lineHeight;

  if (pdfShowClosing) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(closeColor.r, closeColor.g, closeColor.b);
    doc.text(`[${closeIcon}]`, margin + 2, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
    doc.text(`  Closing Checks${summary.closingTime ? ` — ${summary.closingTime}` : ""}`, margin + 16, y);
    y += lineHeight;
  }

  if (pdfShowPackdown) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(packdownColor.r, packdownColor.g, packdownColor.b);
    doc.text(`[${packdownIcon}]`, margin + 2, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
    doc.text(`  Pack Down Checks`, margin + 16, y);
    y += lineHeight;
  }

  if (summary.bombCheckCount > 0) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(180, 50, 40);
    doc.text(`  Hourly Bomb Checks: ${summary.bombCheckCount} completed`, margin + 2, y);
    y += lineHeight;
  }
  y += 2;
  addGoldDivider();

  const incidents = fullData?.incidents || [];
  if (incidents.length > 0) {
    addSectionHeader(`Incidents (${incidents.length})`);
    incidents.forEach((inc, idx) => {
      checkPage(20);

      doc.setFillColor(255, 248, 245);
      doc.roundedRect(margin + 2, y - 4, contentWidth - 4, 6, 1, 1, "F");
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      const sev = inc.severity || "low";
      const sevColor = sev === "critical" || sev === "high"
        ? { r: 180, g: 50, b: 40 } : { r: 180, g: 130, b: 20 };
      doc.setTextColor(sevColor.r, sevColor.g, sevColor.b);
      doc.text(`${idx + 1}. [${sev.toUpperCase()}] ${inc.title || "Incident"}`, margin + 5, y);
      y += 7;

      doc.setFont("helvetica", "normal");
      doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
      addText(inc.content, 8, false, CHARCOAL, 5);
      if (inc.location) addText(`Location: ${inc.location}`, 8, false, GREY, 5);

      const resolvedLabel = inc.resolved !== null ? (inc.resolved ? "Resolved" : "Open") : "";
      const loggedAt = format(new Date(inc.createdAt), "d MMM yyyy, HH:mm");
      const statusLine = resolvedLabel ? `${resolvedLabel} — Logged: ${loggedAt}` : `Logged: ${loggedAt}`;
      const resolvedColor = inc.resolved ? GREEN : { r: 180, g: 130, b: 20 };
      doc.setTextColor(resolvedColor.r, resolvedColor.g, resolvedColor.b);
      doc.setFontSize(7);
      doc.text(statusLine, margin + 5, y);
      y += 8;
    });
    addGoldDivider();
  }

  const diaryEntries = fullData?.diaryEntries || [];
  if (diaryEntries.length > 0) {
    addSectionHeader(`Site Diary (${diaryEntries.length})`);
    diaryEntries.forEach((entry, idx) => {
      checkPage(15);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
      doc.text(`${idx + 1}. [${entry.category}] ${entry.priority} priority`, margin + 2, y);
      if (entry.author) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(GREY.r, GREY.g, GREY.b);
        doc.text(` — by ${entry.author}`, margin + 2 + doc.getTextWidth(`${idx + 1}. [${entry.category}] ${entry.priority} priority`), y);
      }
      y += lineHeight;
      addText(entry.content, 8, false, CHARCOAL, 4);
      doc.setFontSize(7);
      doc.setTextColor(GREY.r, GREY.g, GREY.b);
      doc.text(format(new Date(entry.createdAt), "d MMM yyyy, HH:mm"), margin + 4, y);
      y += 7;
    });
    addGoldDivider();
  }

  if (highlights.length > 0) {
    addSectionHeader("Highlights");
    highlights.forEach((h: string) => {
      checkPage();
      doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
      doc.circle(margin + 5, y - 1.5, 1.2, "F");
      addText(h, 9, false, CHARCOAL, 6);
    });
    y += 2;
    addGoldDivider();
  }

  if (issues.length > 0) {
    addSectionHeader("Issues");
    issues.forEach((issue: string) => {
      checkPage();
      doc.setFillColor(GOLD.r, GOLD.g, GOLD.b);
      doc.circle(margin + 5, y - 1.5, 1.2, "F");
      addText(issue, 9, false, CHARCOAL, 6);
    });
    y += 2;
    addGoldDivider();
  }

  if (summary.managerNotes) {
    addSectionHeader("Manager Notes");
    doc.setFillColor(LIGHT_GOLD.r, LIGHT_GOLD.g, LIGHT_GOLD.b);
    const noteLines = doc.splitTextToSize(summary.managerNotes, contentWidth - 10);
    const noteHeight = noteLines.length * 5 + 6;
    checkPage(noteHeight);
    doc.roundedRect(margin + 2, y - 4, contentWidth - 4, noteHeight, 2, 2, "F");
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
    for (const line of noteLines) {
      doc.text(line, margin + 6, y);
      y += 5;
    }
    y += 3;
    addGoldDivider();
  }

  const weatherTemp = summary.temperature || fullData?.existingSummary?.temperature || "";
  const weatherCond = summary.weatherConditions || fullData?.existingSummary?.weatherConditions || "";
  if (weatherTemp || weatherCond) {
    addSectionHeader("Weather Conditions");
    const weatherText = [weatherTemp, weatherCond].filter(Boolean).join(", ");
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(CHARCOAL.r, CHARCOAL.g, CHARCOAL.b);
    doc.text(weatherText, margin + 4, y);
    y += lineHeight + 2;
    addGoldDivider();
  }

  addFooter();

  const fileName = `daily-summary-${summary.marketName.replace(/\s+/g, "-").toLowerCase()}-${pdfReportDate || "unknown"}.pdf`;
  doc.save(fileName);
}

function SummaryRow({ summary }: { summary: DailySummaryWithMarket }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const queryClient = useQueryClient();

  // For multi-day markets, each row is keyed by the report's actual day
  // (`summaryDate`), not the market's start date. Falling back to start
  // date keeps things working for legacy single-day records.
  const reportDate = summary.summaryDate || summary.marketDate || "";
  const summaryDataUrl = `/api/markets/${summary.marketId}/summary-data${reportDate ? `?date=${reportDate}` : ""}`;

  const { data: fullData, isLoading: isLoadingData } = useQuery<MarketSummaryData>({
    queryKey: [summaryDataUrl],
    queryFn: async () => {
      const res = await fetch(summaryDataUrl);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: isExpanded || isDownloading,
  });

  const handleDownload = async () => {
    let data: MarketSummaryData | null = fullData ?? null;
    if (!data) {
      setIsDownloading(true);
      try {
        data = await queryClient.fetchQuery<MarketSummaryData>({
          queryKey: [summaryDataUrl],
          queryFn: async () => {
            const res = await fetch(summaryDataUrl);
            if (!res.ok) throw new Error("Failed to fetch");
            return res.json();
          },
        });
      } catch {
        data = null;
      }
      setIsDownloading(false);
    }
    await downloadFullSummaryPDF(summary, data);
  };

  const dateStr = reportDate
    ? format(new Date(reportDate), "EEEE, d MMM yyyy")
    : "Unknown Date";

  return (
    <div className="py-3" data-testid={`card-summary-${summary.id}`}>
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center h-9 w-9 rounded-lg bg-muted/60 shrink-0">
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm leading-tight">{dateStr}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
            {summary.submittedBy && <span>By {summary.submittedBy}</span>}
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {summary.totalTraders} traders
            </span>
            {summary.incidentCount > 0 && (
              <span className="flex items-center gap-1 text-amber-600">
                <AlertTriangle className="h-3 w-3" />
                {summary.incidentCount} incident{summary.incidentCount !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs h-8 px-2.5"
            onClick={handleDownload}
            disabled={isDownloading}
            data-testid={`button-download-${summary.id}`}
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            PDF
          </Button>
          <Button
            variant={isExpanded ? "secondary" : "ghost"}
            size="sm"
            className="gap-1.5 text-xs h-8 px-2.5"
            onClick={() => setIsExpanded(!isExpanded)}
            data-testid={`button-view-${summary.id}`}
          >
            {isExpanded ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                View
              </>
            )}
          </Button>
        </div>
      </div>

      {isExpanded && <ExpandedSummaryView summary={summary} fullData={fullData} isLoadingData={isLoadingData} />}
    </div>
  );
}

export default function DailySummaries() {
  const [collapsedMarkets, setCollapsedMarkets] = useState<Set<string>>(new Set());

  const { data: summaries = [], isLoading } = useQuery<DailySummaryWithMarket[]>({
    queryKey: ["/api/daily-summaries"],
    queryFn: async () => {
      const res = await fetch("/api/daily-summaries");
      if (!res.ok) throw new Error("Failed to fetch summaries");
      return res.json();
    },
  });

  const grouped = summaries.reduce<Record<string, DailySummaryWithMarket[]>>((acc, s) => {
    const key = s.marketName || "Unknown Market";
    if (!acc[key]) acc[key] = [];
    acc[key].push(s);
    return acc;
  }, {});

  const toggleMarketCollapse = (marketName: string) => {
    setCollapsedMarkets(prev => {
      const next = new Set(prev);
      if (next.has(marketName)) next.delete(marketName);
      else next.add(marketName);
      return next;
    });
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">Daily Summaries</h1>
          <p className="text-muted-foreground">Review submitted daily summaries from market managers, grouped by market.</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : summaries.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-1">No Summaries Yet</h3>
              <p className="text-muted-foreground">Daily summaries submitted by market managers will appear here.</p>
            </CardContent>
          </Card>
        ) : (
          Object.entries(grouped).map(([marketName, marketSummaries]) => (
            <Card key={marketName} data-testid={`card-market-group-${marketName}`}>
              <CardHeader
                className="cursor-pointer select-none hover:bg-muted/30 transition-colors"
                onClick={() => toggleMarketCollapse(marketName)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {collapsedMarkets.has(marketName) ? (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    )}
                    <FileText className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{marketName}</CardTitle>
                  </div>
                  <Badge variant="secondary">{marketSummaries.length} summar{marketSummaries.length === 1 ? "y" : "ies"}</Badge>
                </div>
              </CardHeader>

              {!collapsedMarkets.has(marketName) && (
                <CardContent className="pt-0">
                  <div className="divide-y">
                    {marketSummaries.map((summary) => (
                      <SummaryRow key={summary.id} summary={summary} />
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))
        )}
      </div>
    </OrganiserLayout>
  );
}
