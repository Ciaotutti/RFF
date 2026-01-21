import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { 
  FileText, 
  Download, 
  Users, 
  Camera,
  AlertTriangle,
  Cloud,
  CheckCircle2,
  Clock,
  TrendingUp,
  Mail,
  Printer,
  Plus,
  X,
  Save,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import type { Market, MarketCategory, TraderCheckIn, MarketIncident, SiteDiaryEntry, MarketPhoto, MarketChecklist, DailySummary, Trader } from "@shared/schema";

interface CheckInWithTrader extends TraderCheckIn {
  trader: Trader | null;
}

interface SummaryData {
  market: Market;
  category: MarketCategory | null;
  checkIns: CheckInWithTrader[];
  incidents: MarketIncident[];
  diaryEntries: SiteDiaryEntry[];
  photos: MarketPhoto[];
  checklists: MarketChecklist[];
  existingSummary: DailySummary | null;
}

export default function DailySummaryPage() {
  const { marketId } = useParams<{ marketId: string }>();
  const queryClient = useQueryClient();
  
  const [highlights, setHighlights] = useState<string[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [managerNotes, setManagerNotes] = useState("");
  const [weatherConditions, setWeatherConditions] = useState("");
  const [temperature, setTemperature] = useState("");
  const [newHighlight, setNewHighlight] = useState("");
  const [newIssue, setNewIssue] = useState("");
  const [isInitialized, setIsInitialized] = useState(false);

  const { data: summaryData, isLoading, error } = useQuery<SummaryData>({
    queryKey: [`/api/markets/${marketId}/summary-data`],
    enabled: !!marketId,
  });

  if (summaryData && !isInitialized) {
    if (summaryData.existingSummary) {
      try {
        setHighlights(JSON.parse(summaryData.existingSummary.highlights || "[]"));
        setIssues(JSON.parse(summaryData.existingSummary.issues || "[]"));
      } catch {
        setHighlights([]);
        setIssues([]);
      }
      setManagerNotes(summaryData.existingSummary.managerNotes || "");
      setWeatherConditions(summaryData.existingSummary.weatherConditions || "");
      setTemperature(summaryData.existingSummary.temperature || "");
    }
    setIsInitialized(true);
  }

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (summaryData?.existingSummary) {
        return apiRequest("PATCH", `/api/daily-summaries/${summaryData.existingSummary.id}`, data);
      } else {
        return apiRequest("POST", `/api/markets/${marketId}/daily-summary`, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/summary-data`] });
    },
  });

  const handleAddHighlight = () => {
    if (newHighlight.trim()) {
      setHighlights([...highlights, newHighlight.trim()]);
      setNewHighlight("");
    }
  };

  const handleRemoveHighlight = (index: number) => {
    setHighlights(highlights.filter((_, i) => i !== index));
  };

  const handleAddIssue = () => {
    if (newIssue.trim()) {
      setIssues([...issues, newIssue.trim()]);
      setNewIssue("");
    }
  };

  const handleRemoveIssue = (index: number) => {
    setIssues(issues.filter((_, i) => i !== index));
  };

  const handleSaveSummary = () => {
    if (!summaryData) return;

    const checkIns = summaryData.checkIns || [];
    const totalTraders = checkIns.length;
    const tradersCheckedIn = checkIns.filter(c => c.status === "checked-in").length;
    const tradersNoShow = checkIns.filter(c => c.status === "no-show").length;

    const openingChecklist = summaryData.checklists?.find(c => c.type === "opening");
    const closingChecklist = summaryData.checklists?.find(c => c.type === "closing");

    const summaryPayload = {
      marketId,
      totalTraders,
      tradersCheckedIn,
      tradersNoShow,
      openingChecklistComplete: !!openingChecklist?.completedAt,
      closingChecklistComplete: !!closingChecklist?.completedAt,
      openingTime: openingChecklist?.completedAt ? new Date(openingChecklist.completedAt).toLocaleTimeString() : null,
      closingTime: closingChecklist?.completedAt ? new Date(closingChecklist.completedAt).toLocaleTimeString() : null,
      incidentCount: summaryData.incidents?.length || 0,
      photoCount: summaryData.photos?.length || 0,
      diaryEntryCount: summaryData.diaryEntries?.length || 0,
      weatherConditions: weatherConditions || null,
      temperature: temperature || null,
      highlights: JSON.stringify(highlights),
      issues: JSON.stringify(issues),
      managerNotes: managerNotes || null,
      submittedBy: "Market Manager",
    };

    saveMutation.mutate(summaryPayload);
  };

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </MarketManagerLayout>
    );
  }

  if (error || !summaryData) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Failed to load summary data</p>
        </div>
      </MarketManagerLayout>
    );
  }

  const { market, category, checkIns, incidents, diaryEntries, photos, checklists, existingSummary } = summaryData;

  const totalTraders = checkIns.length;
  const tradersCheckedIn = checkIns.filter(c => c.status === "checked-in").length;
  const tradersNoShow = checkIns.filter(c => c.status === "no-show").length;
  const tradersLate = checkIns.filter(c => c.status === "late").length;
  const checkInRate = totalTraders > 0 ? Math.round((tradersCheckedIn / totalTraders) * 100) : 0;

  const openingChecklist = checklists.find(c => c.type === "opening");
  const closingChecklist = checklists.find(c => c.type === "closing");

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Daily Summary Report
            </h1>
            <p className="text-muted-foreground mt-1">End-of-day report to share with organisers</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Export PDF
            </Button>
            <Button 
              className="gap-2" 
              data-testid="button-save-summary"
              onClick={handleSaveSummary}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : existingSummary ? (
                <Save className="h-4 w-4" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              {existingSummary ? "Update Summary" : "Save & Submit"}
            </Button>
          </div>
        </div>

        <Card className="border-2">
          <CardHeader className="bg-muted/30 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-serif">{market.name}</CardTitle>
                <CardDescription className="text-base mt-1">
                  {formatDate(market.date)} | {category?.location || market.location}
                </CardDescription>
              </div>
              <Badge className={cn(
                "text-sm px-4 py-1.5",
                existingSummary ? "bg-green-500 hover:bg-green-600" : "bg-amber-500 hover:bg-amber-600"
              )}>
                {existingSummary ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                    Submitted
                  </>
                ) : (
                  <>
                    <Clock className="h-4 w-4 mr-1" />
                    Draft
                  </>
                )}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Users className="h-4 w-4" />
                  <span className="text-sm font-medium">Attendance</span>
                </div>
                <p className="text-3xl font-bold">{tradersCheckedIn}/{totalTraders}</p>
                <p className="text-sm text-muted-foreground">{checkInRate}% check-in rate</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Camera className="h-4 w-4" />
                  <span className="text-sm font-medium">Photos</span>
                </div>
                <p className="text-3xl font-bold">{photos.length}</p>
                <p className="text-sm text-muted-foreground">Site documentation</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm font-medium">Incidents</span>
                </div>
                <p className="text-3xl font-bold">{incidents.length}</p>
                <p className="text-sm text-muted-foreground">Logged today</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Cloud className="h-4 w-4" />
                  <span className="text-sm font-medium">Weather</span>
                </div>
                <Input 
                  placeholder="e.g., 15°C"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className="text-lg font-bold h-9 mb-1"
                  data-testid="input-temperature"
                />
                <Input 
                  placeholder="Conditions"
                  value={weatherConditions}
                  onChange={(e) => setWeatherConditions(e.target.value)}
                  className="text-xs h-7"
                  data-testid="input-weather"
                />
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Operations
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Scheduled Start</span>
                    <span className="font-medium">{market.startTime}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Scheduled End</span>
                    <span className="font-medium">{market.endTime}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Opening Checks</span>
                    <Badge className={openingChecklist?.completedAt ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100"}>
                      {openingChecklist?.completedAt ? "Complete" : "Pending"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Closing Checks</span>
                    <Badge className={closingChecklist?.completedAt ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-amber-100 text-amber-700 hover:bg-amber-100"}>
                      {closingChecklist?.completedAt ? "Complete" : "Pending"}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Trader Attendance
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Traders Expected</span>
                    <span className="font-medium">{totalTraders}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Checked In</span>
                    <span className="font-medium text-green-600">{tradersCheckedIn}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">No-Shows</span>
                    <span className="font-medium text-red-600">{tradersNoShow}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Late Arrivals</span>
                    <span className="font-medium text-amber-600">{tradersLate}</span>
                  </div>
                </div>
              </div>
            </div>

            {incidents.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Incidents
                </h3>
                <div className="space-y-3">
                  {incidents.map((incident) => (
                    <div key={incident.id} className="p-4 rounded-lg border bg-card">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Badge variant="outline" className={cn(
                            incident.severity === "high" || incident.severity === "critical" ? "bg-orange-100 text-orange-700 border-orange-200" :
                            incident.severity === "medium" ? "bg-yellow-100 text-yellow-700 border-yellow-200" :
                            "bg-blue-100 text-blue-700 border-blue-200"
                          )}>
                            {incident.type}
                          </Badge>
                          <p className="mt-2 text-sm">{incident.description}</p>
                          {incident.actionsTaken && (
                            <p className="mt-1 text-xs text-muted-foreground">Actions: {incident.actionsTaken}</p>
                          )}
                        </div>
                        <Badge variant="outline" className={incident.resolved ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}>
                          {incident.resolved ? "Resolved" : "Open"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {diaryEntries.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Site Diary Entries
                </h3>
                <div className="space-y-3">
                  {diaryEntries.map((entry) => (
                    <div key={entry.id} className="p-3 rounded-lg border bg-card">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm">{entry.content}</p>
                        <Badge variant="outline" className="shrink-0">{entry.category}</Badge>
                      </div>
                      {entry.author && (
                        <p className="text-xs text-muted-foreground mt-1">By: {entry.author}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2 text-green-600">
                  <TrendingUp className="h-5 w-5" />
                  Highlights
                </h3>
                <div className="space-y-2">
                  {highlights.map((highlight, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm p-2 rounded bg-green-50 dark:bg-green-950/20">
                      <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                      <span className="flex-1">{highlight}</span>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleRemoveHighlight(index)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Add a highlight..."
                      value={newHighlight}
                      onChange={(e) => setNewHighlight(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddHighlight()}
                      data-testid="input-highlight"
                    />
                    <Button variant="outline" size="icon" onClick={handleAddHighlight} data-testid="button-add-highlight">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="h-5 w-5" />
                  Issues to Address
                </h3>
                <div className="space-y-2">
                  {issues.map((issue, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm p-2 rounded bg-amber-50 dark:bg-amber-950/20">
                      <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                      <span className="flex-1">{issue}</span>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleRemoveIssue(index)}>
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Add an issue..."
                      value={newIssue}
                      onChange={(e) => setNewIssue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddIssue()}
                      data-testid="input-issue"
                    />
                    <Button variant="outline" size="icon" onClick={handleAddIssue} data-testid="button-add-issue">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Manager Notes
              </h3>
              <Textarea 
                placeholder="Add any additional notes for the organiser..."
                value={managerNotes}
                onChange={(e) => setManagerNotes(e.target.value)}
                className="min-h-[100px]"
                data-testid="textarea-notes"
              />
            </div>

            <div className="pt-6 border-t flex items-center justify-between text-sm text-muted-foreground">
              <div>
                <p>Market: {market.name}</p>
                <p>Date: {formatDate(market.date)}</p>
                {existingSummary && (
                  <p>Last saved: {new Date(existingSummary.submittedAt).toLocaleString()}</p>
                )}
              </div>
              <Button 
                className="gap-2" 
                onClick={handleSaveSummary}
                disabled={saveMutation.isPending}
                data-testid="button-save-summary-bottom"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {existingSummary ? "Update Summary" : "Save & Submit"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
