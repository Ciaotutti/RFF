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
  Camera, BookOpen, ShieldAlert, ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { MarketIncident, SiteDiaryEntry, MarketPhoto, MarketChecklist, Trader, TraderCheckIn, TraderCheck } from "@shared/schema";

interface DailySummaryWithMarket {
  id: string;
  marketId: string;
  totalTraders: number;
  tradersCheckedIn: number;
  tradersNoShow: number;
  openingChecklistComplete: boolean;
  closingChecklistComplete: boolean;
  openingTime: string | null;
  closingTime: string | null;
  incidentCount: number;
  photoCount: number;
  diaryEntryCount: number;
  weatherConditions: string | null;
  temperature: string | null;
  highlights: string | null;
  issues: string | null;
  managerNotes: string | null;
  submittedBy: string | null;
  submittedAt: string;
  marketName: string;
  marketDate: string;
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
  incidents: MarketIncident[];
  diaryEntries: SiteDiaryEntry[];
  photos: MarketPhoto[];
  checklists: MarketChecklist[];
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
  const photos = fullData?.photos || [];
  const checklists = fullData?.checklists || [];
  const openingChecklist = checklists.find(c => c.type === "opening");
  const closingChecklist = checklists.find(c => c.type === "closing");

  const photosByCategory = photos.reduce<Record<string, MarketPhoto[]>>((acc, p) => {
    const cat = p.category || "general";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});

  return (
    <div className="mt-4 ml-7 space-y-6 pb-2">
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          Trader Attendance ({attendance.length})
        </h4>
        {attendance.length > 0 ? (
          <div className="rounded-lg border overflow-hidden">
            <div className="grid grid-cols-4 gap-4 p-2.5 bg-muted/50 text-xs font-medium text-muted-foreground border-b">
              <span>Trader</span>
              <span>Stall</span>
              <span>Status</span>
              <span>Time</span>
            </div>
            <div className="divide-y">
              {attendance.map((entry) => (
                <div key={entry.traderId} className="grid grid-cols-4 gap-4 p-2.5 text-sm items-center" data-testid={`row-attendance-${entry.traderId}`}>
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
                      ? new Date(entry.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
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

      <div className="space-y-3">
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Checklists
        </h4>
        <div className="grid grid-cols-2 gap-4">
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
          <div className="rounded-lg border p-3">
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
        </div>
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
                    <Badge variant="outline" className={cn(
                      "text-xs",
                      incident.severity === "critical" ? "bg-red-100 text-red-800 border-red-300" :
                      incident.severity === "high" ? "bg-orange-100 text-orange-800 border-orange-300" :
                      incident.severity === "medium" ? "bg-amber-100 text-amber-800 border-amber-300" :
                      "bg-gray-100 text-gray-700 border-gray-300"
                    )}>
                      {incident.severity}
                    </Badge>
                    <Badge variant="outline" className="text-xs capitalize">{incident.type}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {incident.resolved ? (
                      <Badge className="text-xs bg-green-100 text-green-700 border-green-200">Resolved</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">Open</Badge>
                    )}
                  </div>
                </div>
                <p className="text-sm">{incident.description}</p>
                {incident.location && (
                  <p className="text-xs text-muted-foreground">Location: {incident.location}</p>
                )}
                {incident.actionsTaken && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Actions Taken</p>
                    <p className="text-sm">{incident.actionsTaken}</p>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Reported: {format(new Date(incident.reportedAt), "d MMM yyyy, HH:mm")}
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

      {photos.length > 0 && (
        <div className="space-y-3">
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" />
            Photos ({photos.length})
          </h4>
          {Object.entries(photosByCategory).map(([category, catPhotos]) => (
            <div key={category} className="space-y-2">
              <p className="text-xs font-medium capitalize text-muted-foreground">{category}</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {catPhotos.map((photo) => (
                  <a
                    key={photo.id}
                    href={photo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-lg overflow-hidden border hover:ring-2 hover:ring-primary transition-all"
                    data-testid={`photo-${photo.id}`}
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption || "Market photo"}
                      className="w-full h-24 object-cover"
                    />
                    {photo.caption && (
                      <p className="text-[10px] text-muted-foreground p-1 truncate">{photo.caption}</p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          ))}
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

  const checkItems: CheckItemData[] = selectedCheck
    ? (selectedCheck.checkItems as CheckItemData[]) || []
    : [];

  const categories = [...new Set(checkItems.map(i => i.category))];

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
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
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
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">Submitted</Badge>
                      {selectedCheck.submittedAt && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          {format(new Date(selectedCheck.submittedAt), "d MMM yyyy, HH:mm")}
                        </p>
                      )}
                    </div>
                  </div>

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

function downloadFullSummaryPDF(summary: DailySummaryWithMarket, fullData?: MarketSummaryData | null) {
  const doc = new jsPDF();
  const highlights = safeParse(summary.highlights);
  const issues = safeParse(summary.issues);

  let y = 20;
  const lineHeight = 7;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;

  const addText = (text: string, fontSize: number, bold: boolean = false) => {
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", bold ? "bold" : "normal");
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      if (y > 270) { doc.addPage(); y = 20; }
      doc.text(line, margin, y);
      y += lineHeight;
    }
  };

  const addLine = () => {
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  };

  addText("Daily Summary Report", 18, true);
  y += 3;
  addText(summary.marketName, 14, true);
  const dateStr = summary.marketDate ? format(new Date(summary.marketDate), "EEEE, d MMMM yyyy") : "Unknown Date";
  addText(dateStr, 11);
  if (summary.submittedBy) addText(`Submitted by: ${summary.submittedBy}`, 10);
  addText(`Submitted: ${format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}`, 10);
  y += 5;
  addLine();

  const attendance = fullData?.attendanceList?.length
    ? fullData.attendanceList
    : (fullData?.checkIns || []).map(c => ({
        traderId: c.traderId,
        traderName: c.trader?.businessName || "Unknown Trader",
        stallNumber: c.stallNumber,
        status: c.status,
        checkedInAt: c.checkedInAt,
      }));

  addText("Trader Attendance", 13, true);
  if (attendance.length > 0) {
    attendance.forEach(entry => {
      const statusLabel = entry.status === "checked-in" ? "On Time" :
        entry.status === "late" ? "Late" :
        entry.status === "no-show" ? "No Show" : "Expected";
      const time = entry.checkedInAt
        ? new Date(entry.checkedInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "-";
      addText(`  ${entry.traderName} | Stall: ${entry.stallNumber || "-"} | ${statusLabel} | ${time}`, 9);
    });
  } else {
    addText(`  Total: ${summary.totalTraders} | On Time: ${summary.tradersCheckedIn} | No Show: ${summary.tradersNoShow}`, 10);
  }
  y += 3;
  addLine();

  addText("Checklists", 13, true);
  addText(`Opening Checks: ${summary.openingChecklistComplete ? "Completed" : "Not Completed"}${summary.openingTime ? ` (${summary.openingTime})` : ""}`, 10);
  addText(`Closing Checks: ${summary.closingChecklistComplete ? "Completed" : "Not Completed"}${summary.closingTime ? ` (${summary.closingTime})` : ""}`, 10);
  y += 3;
  addLine();

  const incidents = fullData?.incidents || [];
  if (incidents.length > 0) {
    addText(`Incidents (${incidents.length})`, 13, true);
    incidents.forEach((inc, idx) => {
      addText(`${idx + 1}. [${inc.severity.toUpperCase()}] ${inc.type}`, 10, true);
      addText(`   ${inc.description}`, 9);
      if (inc.location) addText(`   Location: ${inc.location}`, 9);
      if (inc.actionsTaken) addText(`   Actions: ${inc.actionsTaken}`, 9);
      addText(`   Status: ${inc.resolved ? "Resolved" : "Open"} | Reported: ${format(new Date(inc.reportedAt), "d MMM yyyy, HH:mm")}`, 9);
      y += 2;
    });
    addLine();
  }

  const diaryEntries = fullData?.diaryEntries || [];
  if (diaryEntries.length > 0) {
    addText(`Site Diary (${diaryEntries.length})`, 13, true);
    diaryEntries.forEach((entry, idx) => {
      addText(`${idx + 1}. [${entry.category}] ${entry.priority} priority${entry.author ? ` - by ${entry.author}` : ""}`, 10, true);
      addText(`   ${entry.content}`, 9);
      addText(`   ${format(new Date(entry.createdAt), "d MMM yyyy, HH:mm")}`, 9);
      y += 2;
    });
    addLine();
  }

  const photos = fullData?.photos || [];
  if (photos.length > 0) {
    addText(`Photos (${photos.length})`, 13, true);
    photos.forEach((photo, idx) => {
      addText(`${idx + 1}. [${photo.category}] ${photo.caption || "No caption"}`, 9);
    });
    y += 3;
    addLine();
  }

  if (highlights.length > 0) {
    addText("Highlights", 13, true);
    highlights.forEach(h => addText(`  - ${h}`, 10));
    y += 3;
    addLine();
  }

  if (issues.length > 0) {
    addText("Issues", 13, true);
    issues.forEach(issue => addText(`  - ${issue}`, 10));
    y += 3;
    addLine();
  }

  if (summary.managerNotes) {
    addText("Manager Notes", 13, true);
    addText(summary.managerNotes, 10);
  }

  const fileName = `daily-summary-${summary.marketName.replace(/\s+/g, "-").toLowerCase()}-${summary.marketDate || "unknown"}.pdf`;
  doc.save(fileName);
}

function SummaryRow({ summary }: { summary: DailySummaryWithMarket }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const queryClient = useQueryClient();

  const { data: fullData, isLoading: isLoadingData } = useQuery<MarketSummaryData>({
    queryKey: [`/api/markets/${summary.marketId}/summary-data`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${summary.marketId}/summary-data`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: isExpanded || isDownloading,
  });

  const handleDownload = async () => {
    let data = fullData;
    if (!data) {
      setIsDownloading(true);
      try {
        data = await queryClient.fetchQuery<MarketSummaryData>({
          queryKey: [`/api/markets/${summary.marketId}/summary-data`],
          queryFn: async () => {
            const res = await fetch(`/api/markets/${summary.marketId}/summary-data`);
            if (!res.ok) throw new Error("Failed to fetch");
            return res.json();
          },
        });
      } catch {
        data = null as any;
      }
      setIsDownloading(false);
    }
    downloadFullSummaryPDF(summary, data || null);
  };

  const dateStr = summary.marketDate
    ? format(new Date(summary.marketDate), "EEEE, d MMM yyyy")
    : "Unknown Date";

  return (
    <div className="py-3" data-testid={`card-summary-${summary.id}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <div>
            <p className="font-medium text-sm">{dateStr}</p>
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
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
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
            variant={isExpanded ? "secondary" : "outline"}
            size="sm"
            className="gap-1.5 text-xs"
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
