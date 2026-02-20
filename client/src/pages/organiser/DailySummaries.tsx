import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { jsPDF } from "jspdf";
import { Loader2, FileText, CheckCircle2, XCircle, AlertTriangle, Clock, ChevronDown, ChevronRight, Download, Eye, EyeOff, Calendar, Users } from "lucide-react";
import { format } from "date-fns";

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

function safeParse(json: string | null): string[] {
  if (!json) return [];
  try { return JSON.parse(json); } catch { return []; }
}

function downloadSummaryPDF(summary: DailySummaryWithMarket) {
  const doc = new jsPDF();
  const lateTraders = Math.max(0, summary.totalTraders - summary.tradersCheckedIn - summary.tradersNoShow);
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
  if (summary.submittedBy) {
    addText(`Submitted by: ${summary.submittedBy}`, 10);
  }
  addText(`Submitted: ${format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}`, 10);
  y += 5;
  addLine();

  addText("Attendance", 13, true);
  addText(`Total Traders: ${summary.totalTraders}`, 10);
  addText(`On Time: ${summary.tradersCheckedIn}`, 10);
  addText(`Late: ${lateTraders}`, 10);
  addText(`No Show: ${summary.tradersNoShow}`, 10);
  y += 3;
  addLine();

  addText("Checklists", 13, true);
  addText(`Opening Checks: ${summary.openingChecklistComplete ? "Completed" : "Not Completed"}${summary.openingTime ? ` (${summary.openingTime})` : ""}`, 10);
  addText(`Closing Checks: ${summary.closingChecklistComplete ? "Completed" : "Not Completed"}${summary.closingTime ? ` (${summary.closingTime})` : ""}`, 10);
  y += 3;
  addLine();

  if (summary.incidentCount > 0) {
    addText("Incidents", 13, true);
    addText(`${summary.incidentCount} incident${summary.incidentCount !== 1 ? "s" : ""} reported`, 10);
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
    y += 3;
  }

  const fileName = `daily-summary-${summary.marketName.replace(/\s+/g, "-").toLowerCase()}-${summary.marketDate || "unknown"}.pdf`;
  doc.save(fileName);
}

export default function DailySummaries() {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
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

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
                    {marketSummaries.map((summary) => {
                      const isExpanded = expandedIds.has(summary.id);
                      const lateTraders = Math.max(0, summary.totalTraders - summary.tradersCheckedIn - summary.tradersNoShow);
                      const highlights = safeParse(summary.highlights);
                      const issues = safeParse(summary.issues);
                      const dateStr = summary.marketDate
                        ? format(new Date(summary.marketDate), "EEEE, d MMM yyyy")
                        : "Unknown Date";

                      return (
                        <div key={summary.id} className="py-3" data-testid={`card-summary-${summary.id}`}>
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
                                onClick={() => downloadSummaryPDF(summary)}
                                data-testid={`button-download-${summary.id}`}
                              >
                                <Download className="h-3.5 w-3.5" />
                                PDF
                              </Button>
                              <Button
                                variant={isExpanded ? "secondary" : "outline"}
                                size="sm"
                                className="gap-1.5 text-xs"
                                onClick={() => toggleExpand(summary.id)}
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

                          {isExpanded && (
                            <div className="mt-4 ml-7 space-y-4 pb-2">
                              <div className="grid grid-cols-3 gap-3 text-center max-w-sm">
                                <div className="rounded-lg bg-green-50 p-2">
                                  <p className="text-lg font-bold text-green-700">{summary.tradersCheckedIn}</p>
                                  <p className="text-[10px] text-green-600">On Time</p>
                                </div>
                                <div className="rounded-lg bg-amber-50 p-2">
                                  <p className="text-lg font-bold text-amber-700">{lateTraders}</p>
                                  <p className="text-[10px] text-amber-600">Late</p>
                                </div>
                                <div className="rounded-lg bg-red-50 p-2">
                                  <p className="text-lg font-bold text-red-700">{summary.tradersNoShow}</p>
                                  <p className="text-[10px] text-red-600">No Show</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-6 text-sm">
                                <div className="flex items-center gap-2">
                                  {summary.openingChecklistComplete ? (
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-red-500" />
                                  )}
                                  <span>Opening Checks</span>
                                  {summary.openingTime && (
                                    <span className="text-xs text-muted-foreground">({summary.openingTime})</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {summary.closingChecklistComplete ? (
                                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-red-500" />
                                  )}
                                  <span>Closing Checks</span>
                                  {summary.closingTime && (
                                    <span className="text-xs text-muted-foreground">({summary.closingTime})</span>
                                  )}
                                </div>
                              </div>

                              {summary.incidentCount > 0 && (
                                <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2 max-w-sm">
                                  <AlertTriangle className="h-4 w-4" />
                                  <span>{summary.incidentCount} incident{summary.incidentCount !== 1 ? "s" : ""} reported</span>
                                </div>
                              )}

                              {summary.diaryEntryCount > 0 && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <FileText className="h-4 w-4" />
                                  <span>{summary.diaryEntryCount} site diary entr{summary.diaryEntryCount !== 1 ? "ies" : "y"}</span>
                                </div>
                              )}

                              {summary.photoCount > 0 && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <FileText className="h-4 w-4" />
                                  <span>{summary.photoCount} photo{summary.photoCount !== 1 ? "s" : ""} uploaded</span>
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

                              <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                                <Clock className="h-3.5 w-3.5" />
                                Submitted {format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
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
