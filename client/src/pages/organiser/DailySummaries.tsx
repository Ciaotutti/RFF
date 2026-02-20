import OrganiserLayout from "@/components/OrganiserLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Loader2, FileText, CheckCircle2, XCircle, Users, AlertTriangle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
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

export default function DailySummaries() {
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
            <div key={marketName} className="space-y-4">
              <h2 className="text-lg font-semibold flex items-center gap-2" data-testid={`text-market-group-${marketName}`}>
                <FileText className="h-5 w-5 text-primary" />
                {marketName}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {marketSummaries.map((summary) => {
                  const lateTraders = summary.totalTraders - summary.tradersCheckedIn - summary.tradersNoShow;
                  let highlights: string[] = [];
                  let issues: string[] = [];
                  try { highlights = summary.highlights ? JSON.parse(summary.highlights) : []; } catch { highlights = []; }
                  try { issues = summary.issues ? JSON.parse(summary.issues) : []; } catch { issues = []; }
                  return (
                    <Card key={summary.id} data-testid={`card-summary-${summary.id}`} className="overflow-hidden">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {summary.marketDate
                              ? format(new Date(summary.marketDate), "EEEE, d MMM yyyy")
                              : "Unknown Date"}
                          </CardTitle>
                          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                            Submitted
                          </Badge>
                        </div>
                        {summary.submittedBy && (
                          <p className="text-xs text-muted-foreground">By {summary.submittedBy}</p>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-4 pt-0">
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="rounded-lg bg-green-50 p-2">
                            <p className="text-lg font-bold text-green-700">{summary.tradersCheckedIn}</p>
                            <p className="text-[10px] text-green-600">On Time</p>
                          </div>
                          <div className="rounded-lg bg-amber-50 p-2">
                            <p className="text-lg font-bold text-amber-700">{lateTraders > 0 ? lateTraders : 0}</p>
                            <p className="text-[10px] text-amber-600">Late</p>
                          </div>
                          <div className="rounded-lg bg-red-50 p-2">
                            <p className="text-lg font-bold text-red-700">{summary.tradersNoShow}</p>
                            <p className="text-[10px] text-red-600">No Show</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            {summary.openingChecklistComplete ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500" />
                            )}
                            <span>Opening Checks</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {summary.closingChecklistComplete ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-500" />
                            )}
                            <span>Closing Checks</span>
                          </div>
                        </div>

                        {summary.incidentCount > 0 && (
                          <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                            <AlertTriangle className="h-4 w-4" />
                            <span>{summary.incidentCount} incident{summary.incidentCount !== 1 ? "s" : ""} reported</span>
                          </div>
                        )}

                        {highlights.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Highlights</p>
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
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Issues</p>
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
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-muted-foreground">Manager Notes</p>
                            <p className="text-sm">{summary.managerNotes}</p>
                          </div>
                        )}

                        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
                          <Clock className="h-3.5 w-3.5" />
                          Submitted {format(new Date(summary.submittedAt), "d MMM yyyy, HH:mm")}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </OrganiserLayout>
  );
}
