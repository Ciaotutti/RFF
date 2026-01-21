import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jsPDF } from "jspdf";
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

  const { data: summaryData, isLoading, error } = useQuery<SummaryData>({
    queryKey: [`/api/markets/${marketId}/summary-data`],
    enabled: !!marketId,
  });

  useEffect(() => {
    if (summaryData?.existingSummary) {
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
  }, [summaryData?.existingSummary]);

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

  const handleExportPDF = async () => {
    const doc = new jsPDF();
    const primaryColor = [74, 124, 89];
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, pageWidth, 50, "F");

    try {
      const logoUrl = "https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg";
      const response = await fetch(logoUrl);
      const svgText = await response.text();
      
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 60;
      const ctx = canvas.getContext("2d");
      
      const img = new Image();
      img.src = "data:image/svg+xml;base64," + btoa(svgText);
      
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        setTimeout(resolve, 500);
      });
      
      if (ctx && img.complete && img.naturalWidth > 0) {
        ctx.filter = "brightness(0) invert(1)";
        ctx.drawImage(img, 0, 0, 180, 50);
        const logoData = canvas.toDataURL("image/png");
        doc.addImage(logoData, "PNG", 15, 8, 50, 15);
      }
    } catch (e) {
      console.log("Could not load logo, using text fallback");
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("Real Food Festival", 70, 18);

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text("Daily Summary Report", 70, 28);

    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 70, 38);

    y = 65;

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text(market.name, 15, y);
    y += 10;

    doc.setTextColor(100, 100, 100);
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(formatDate(market.date), 15, y);
    y += 6;
    doc.text(`${category?.location || market.location} | ${market.startTime} - ${market.endTime}`, 15, y);
    y += 15;

    doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setLineWidth(0.5);
    doc.line(15, y, pageWidth - 15, y);
    y += 12;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Attendance Summary", 15, y);
    y += 10;

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    const attendanceData = [
      ["Traders Expected", totalTraders.toString()],
      ["Checked In", tradersCheckedIn.toString()],
      ["No-Shows", tradersNoShow.toString()],
      ["Late Arrivals", tradersLate.toString()],
      ["Check-in Rate", `${checkInRate}%`]
    ];

    attendanceData.forEach(([label, value]) => {
      doc.text(label, 20, y);
      doc.text(value, 80, y);
      y += 7;
    });
    y += 8;

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("Operations", 15, y);
    y += 10;

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("Opening Checks:", 20, y);
    doc.text(openingChecklist?.completedAt ? "Complete" : "Pending", 80, y);
    y += 7;
    doc.text("Closing Checks:", 20, y);
    doc.text(closingChecklist?.completedAt ? "Complete" : "Pending", 80, y);
    y += 10;

    if (temperature || weatherConditions) {
      doc.text("Weather:", 20, y);
      doc.text(`${temperature} ${weatherConditions}`.trim(), 80, y);
      y += 10;
    }
    y += 5;

    if (incidents.length > 0) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(`Incidents (${incidents.length})`, 15, y);
      y += 10;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      incidents.forEach((incident) => {
        if (y > 260) {
          doc.addPage();
          y = 20;
        }
        doc.setFont("helvetica", "bold");
        doc.text(`${incident.type} (${incident.severity})`, 20, y);
        y += 6;
        doc.setFont("helvetica", "normal");
        const descLines = doc.splitTextToSize(incident.description, pageWidth - 40);
        doc.text(descLines, 20, y);
        y += descLines.length * 5 + 5;
      });
      y += 5;
    }

    if (highlights.length > 0) {
      if (y > 240) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(34, 139, 34);
      doc.text("Highlights", 15, y);
      y += 10;

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      highlights.forEach((h) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        const lines = doc.splitTextToSize(`• ${h}`, pageWidth - 40);
        doc.text(lines, 20, y);
        y += lines.length * 6;
      });
      y += 5;
    }

    if (issues.length > 0) {
      if (y > 240) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(218, 165, 32);
      doc.text("Issues to Address", 15, y);
      y += 10;

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      issues.forEach((issue) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        const lines = doc.splitTextToSize(`• ${issue}`, pageWidth - 40);
        doc.text(lines, 20, y);
        y += lines.length * 6;
      });
      y += 5;
    }

    if (managerNotes) {
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0, 0, 0);
      doc.text("Manager Notes", 15, y);
      y += 10;

      doc.setFontSize(11);
      doc.setFont("helvetica", "normal");
      const noteLines = doc.splitTextToSize(managerNotes, pageWidth - 40);
      doc.text(noteLines, 20, y);
    }

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `Real Food Festival | ${market.name} | ${market.date} | Page ${i} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: "center" }
      );
    }

    doc.save(`Daily-Summary-${market.name.replace(/\s+/g, "-")}-${market.date}.pdf`);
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
            <Button variant="outline" className="gap-2" onClick={handleExportPDF} data-testid="button-export-pdf">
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
