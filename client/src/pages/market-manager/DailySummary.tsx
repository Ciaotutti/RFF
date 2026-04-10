import { useState, useEffect, useMemo } from "react";
import { safeUrl } from "@/lib/safeUrl";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { jsPDF } from "jspdf";
import { format, eachDayOfInterval, parseISO, isSameDay } from "date-fns";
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
  Loader2,
  Check
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import type { Market, MarketCategory, TraderCheckIn, SiteDiaryEntry, MarketChecklist, DailySummary, Trader, ShiftSignIn, BombCheck } from "@shared/schema";

interface CheckInWithTrader extends TraderCheckIn {
  trader: Trader | null;
}

interface AttendanceEntry {
  traderId: string;
  traderName: string;
  stallNumber: string | null;
  status: string;
  checkedInAt: string | null;
}

interface MarketDay {
  date: string;
  hasSubmittedSummary: boolean;
}

interface SummaryData {
  market: Market;
  category: MarketCategory | null;
  checkIns: CheckInWithTrader[];
  attendanceList: AttendanceEntry[];
  incidents: SiteDiaryEntry[];
  diaryEntries: SiteDiaryEntry[];
  checklists: MarketChecklist[];
  existingSummary: DailySummary | null;
  shiftSignIns: ShiftSignIn[];
  bombChecks: BombCheck[];
  marketDays: MarketDay[];
}

export default function DailySummaryPage() {
  const { marketId } = useParams<{ marketId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [selectedDay, setSelectedDay] = useState<string>("");
  const [selectedDayInitialized, setSelectedDayInitialized] = useState(false);
  const [highlights, setHighlights] = useState<string[]>([]);
  const [issues, setIssues] = useState<string[]>([]);
  const [managerNotes, setManagerNotes] = useState("");
  const [weatherConditions, setWeatherConditions] = useState("");
  const [temperature, setTemperature] = useState("");
  const [newHighlight, setNewHighlight] = useState("");
  const [newIssue, setNewIssue] = useState("");

  const { data: marketInfo } = useQuery<Market>({
    queryKey: [`/api/markets/${marketId}`],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
    enabled: !!marketId,
  });

  useEffect(() => {
    setSelectedDay("");
    setSelectedDayInitialized(false);
  }, [marketId]);

  useEffect(() => {
    if (!marketInfo?.date || selectedDayInitialized) return;
    const today = new Date().toISOString().split("T")[0];
    const startDate = marketInfo.date;
    const endDate = marketInfo.endDate || startDate;
    if (today >= startDate && today <= endDate) {
      setSelectedDay(today);
    } else {
      setSelectedDay(startDate);
    }
    setSelectedDayInitialized(true);
  }, [marketInfo, selectedDayInitialized]);

  const marketDays = useMemo(() => {
    if (!marketInfo?.date) return [];
    const startDate = parseISO(marketInfo.date);
    const endDate = marketInfo.endDate ? parseISO(marketInfo.endDate) : startDate;
    if (isSameDay(startDate, endDate)) return [];
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [marketInfo]);

  const isMultiDay = marketDays.length > 1;

  const { data: summaryData, isLoading, error } = useQuery<SummaryData>({
    queryKey: [`/api/markets/${marketId}/summary-data`, selectedDay],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/summary-data?date=${selectedDay}`);
      if (!res.ok) throw new Error("Failed to fetch summary data");
      return res.json();
    },
    enabled: !!marketId && !!selectedDay,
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
    } else if (summaryData) {
      setHighlights([]);
      setIssues([]);
      setManagerNotes("");
      setWeatherConditions("");
      setTemperature("");
    }
  }, [summaryData?.existingSummary, summaryData, marketId, selectedDay]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (summaryData?.existingSummary) {
        return apiRequest("PATCH", `/api/daily-summaries/${summaryData.existingSummary.id}`, data);
      } else {
        return apiRequest("POST", `/api/markets/${marketId}/daily-summary`, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${marketId}/summary-data`, selectedDay] });
      toast({ title: "Summary Saved", description: "Daily summary has been saved successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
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

    const attList = summaryData.attendanceList || [];
    const totalTraders = attList.length;
    const tradersCheckedIn = attList.filter(a => a.status === "checked-in").length;
    const tradersNoShow = attList.filter(a => a.status === "no-show").length;

    const openingChecklist = summaryData.checklists?.find(c => c.type === "opening");
    const closingChecklist = summaryData.checklists?.find(c => c.type === "closing");
    const packdownChecklist = summaryData.checklists?.find(c => c.type === "packdown");

    const summaryPayload = {
      marketId,
      summaryDate: selectedDay,
      totalTraders,
      tradersCheckedIn,
      tradersNoShow,
      openingChecklistComplete: !!openingChecklist?.completedAt,
      closingChecklistComplete: !!closingChecklist?.completedAt,
      packdownChecklistComplete: !!packdownChecklist?.completedAt,
      openingTime: openingChecklist?.completedAt ? new Date(openingChecklist.completedAt).toLocaleTimeString("en-GB") : null,
      closingTime: closingChecklist?.completedAt ? new Date(closingChecklist.completedAt).toLocaleTimeString("en-GB") : null,
      incidentCount: summaryData.incidents?.length || 0,
      photoCount: 0,
      diaryEntryCount: summaryData.diaryEntries?.length || 0,
      bombCheckCount: summaryData?.bombChecks?.length ?? 0,
      weatherConditions: weatherConditions || null,
      temperature: temperature || null,
      highlights: JSON.stringify(highlights),
      issues: JSON.stringify(issues),
      managerNotes: managerNotes || null,
      submittedBy: user?.name || "Market Manager",
    };

    saveMutation.mutate(summaryPayload);
  };

  if (isLoading || !selectedDay) {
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

  const { market, category, checkIns, attendanceList = [], incidents, diaryEntries, checklists, existingSummary, shiftSignIns = [], bombChecks = [], marketDays: serverMarketDays = [] } = summaryData;

  const attendance = attendanceList;
  const totalTraders = attendance.length;
  const tradersCheckedIn = attendance.filter(a => a.status === "checked-in").length;
  const tradersNoShow = attendance.filter(a => a.status === "no-show").length;
  const tradersLate = attendance.filter(a => a.status === "late").length;
  const checkInRate = totalTraders > 0 ? Math.round((tradersCheckedIn / totalTraders) * 100) : 0;

  const openingChecklist = checklists.find(c => c.type === "opening");
  const closingChecklist = checklists.find(c => c.type === "closing");

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  };

  const handleExportPDF = async () => {
    const doc = new jsPDF();
    const primaryColor: [number, number, number] = [74, 124, 89];
    const accentColor: [number, number, number] = [194, 163, 100];
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = 20;

    const checkPageBreak = (neededSpace: number) => {
      if (y + neededSpace > pageHeight - 25) {
        doc.addPage();
        y = 20;
        return true;
      }
      return false;
    };

    const drawSectionHeader = (title: string, color: [number, number, number] = primaryColor) => {
      checkPageBreak(20);
      doc.setFillColor(color[0], color[1], color[2]);
      doc.rect(margin, y - 4, contentWidth, 10, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(title, margin + 4, y + 3);
      y += 14;
      doc.setTextColor(0, 0, 0);
    };

    const drawInfoRow = (label: string, value: string, indent: number = 0) => {
      checkPageBreak(8);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(label, margin + 4 + indent, y);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.text(value, margin + 70 + indent, y);
      y += 7;
    };

    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.rect(0, 0, pageWidth, 55, "F");

    doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.rect(0, 55, pageWidth, 4, "F");

    const logoX = margin + 12;
    const logoY = 27;
    const logoRadius = 10;
    
    doc.setFillColor(255, 255, 255);
    doc.circle(logoX, logoY, logoRadius, "F");
    
    doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.circle(logoX, logoY, logoRadius - 2, "F");
    
    doc.setFillColor(255, 255, 255);
    doc.circle(logoX, logoY, 4, "F");
    
    const numRays = 8;
    for (let i = 0; i < numRays; i++) {
      const angle = (i * Math.PI * 2) / numRays;
      const innerR = 5;
      const outerR = 8;
      const x1 = logoX + Math.cos(angle) * innerR;
      const y1 = logoY + Math.sin(angle) * innerR;
      const x2 = logoX + Math.cos(angle) * outerR;
      const y2 = logoY + Math.sin(angle) * outerR;
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(1.5);
      doc.line(x1, y1, x2, y2);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("REAL FOOD FESTIVAL", margin + 28, 22);
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text("DAILY SUMMARY REPORT", margin + 28, 35);

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(market.name, margin + 28, 46);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`${formatDate(selectedDay || market.date)} | ${category?.location || market.location}`, pageWidth - margin, 22, { align: "right" });
    doc.text(`${market.startTime} - ${market.endTime}`, pageWidth - margin, 30, { align: "right" });
    doc.text(`Generated: ${new Date().toLocaleString("en-GB")}`, pageWidth - margin, 46, { align: "right" });

    y = 70;

    drawSectionHeader("MARKET OVERVIEW");
    
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y - 2, contentWidth, 32, 3, 3, "F");
    
    const boxWidth = contentWidth / 4;
    const statsY = y + 8;
    
    const stats = [
      { label: "Expected", value: totalTraders.toString(), color: primaryColor },
      { label: "Checked In", value: tradersCheckedIn.toString(), color: [34, 139, 34] as [number, number, number] },
      { label: "No-Show", value: tradersNoShow.toString(), color: [220, 53, 69] as [number, number, number] },
      { label: "Late", value: tradersLate.toString(), color: [255, 193, 7] as [number, number, number] }
    ];
    
    stats.forEach((stat, index) => {
      const x = margin + (boxWidth * index) + boxWidth / 2;
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(stat.color[0], stat.color[1], stat.color[2]);
      doc.text(stat.value, x, statsY, { align: "center" });
      
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(stat.label, x, statsY + 10, { align: "center" });
    });
    
    y += 38;

    const rateText = `Check-in Rate: ${checkInRate}%`;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.text(rateText, margin + 4, y);
    y += 12;

    if (checkIns.length > 0) {
      checkPageBreak(40);
      drawSectionHeader("TRADER ATTENDANCE DETAILS");
      
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(margin, y - 2, contentWidth, 8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("Trader Name", margin + 4, y + 4);
      doc.text("Stall", margin + 90, y + 4);
      doc.text("Status", margin + 115, y + 4);
      doc.text("Time", margin + 145, y + 4);
      y += 12;
      
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      
      checkIns.forEach((checkIn, index) => {
        if (checkPageBreak(8)) {
          doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
          doc.rect(margin, y - 2, contentWidth, 8, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.text("Trader Name", margin + 4, y + 4);
          doc.text("Stall", margin + 90, y + 4);
          doc.text("Status", margin + 115, y + 4);
          doc.text("Time", margin + 145, y + 4);
          y += 12;
          doc.setTextColor(0, 0, 0);
          doc.setFont("helvetica", "normal");
        }
        
        if (index % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y - 4, contentWidth, 7, "F");
        }
        
        doc.setFontSize(9);
        const traderName = checkIn.trader?.businessName || "Unknown Trader";
        doc.text(traderName.substring(0, 35), margin + 4, y);
        doc.text(checkIn.stallNumber || "-", margin + 90, y);
        
        const statusColors: Record<string, [number, number, number]> = {
          "checked-in": [34, 139, 34],
          "late": [255, 193, 7],
          "no-show": [220, 53, 69],
          "expected": [100, 100, 100]
        };
        const statusColor = statusColors[checkIn.status] || [0, 0, 0];
        doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
        doc.setFont("helvetica", "bold");
        doc.text(checkIn.status.replace("-", " ").toUpperCase(), margin + 115, y);
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "normal");
        
        const timeStr = checkIn.checkedInAt 
          ? new Date(checkIn.checkedInAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
          : "-";
        doc.text(timeStr, margin + 145, y);
        y += 7;
      });
      y += 8;
    }

    checkPageBreak(30);
    drawSectionHeader("OPERATIONS STATUS");
    
    drawInfoRow("Opening Checks:", openingChecklist?.completedAt ? "✓ Complete" : "○ Pending");
    if (openingChecklist?.completedAt) {
      drawInfoRow("  Completed At:", new Date(openingChecklist.completedAt).toLocaleTimeString("en-GB"));
    }
    drawInfoRow("Closing Checks:", closingChecklist?.completedAt ? "✓ Complete" : "○ Pending");
    if (closingChecklist?.completedAt) {
      drawInfoRow("  Completed At:", new Date(closingChecklist.completedAt).toLocaleTimeString("en-GB"));
    }
    
    if (bombChecks.length > 0) {
      drawInfoRow("Bomb Checks:", `${bombChecks.length} hourly checks completed`);
    }
    if (temperature || weatherConditions) {
      y += 4;
      drawInfoRow("Weather:", `${temperature}${temperature && weatherConditions ? ", " : ""}${weatherConditions}`);
    }
    y += 8;

    if (shiftSignIns.length > 0) {
      checkPageBreak(30);
      drawSectionHeader("STAFF & SECURITY SIGN IN/OUT");

      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(margin, y - 2, contentWidth, 8, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("Name", margin + 4, y + 4);
      doc.text("Role", margin + 60, y + 4);
      doc.text("Signed In", margin + 110, y + 4);
      doc.text("Signed Out", margin + 140, y + 4);
      y += 12;

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");

      shiftSignIns.forEach((entry, index) => {
        if (checkPageBreak(8)) {
          doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
          doc.rect(margin, y - 2, contentWidth, 8, "F");
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          doc.text("Name", margin + 4, y + 4);
          doc.text("Role", margin + 60, y + 4);
          doc.text("Signed In", margin + 110, y + 4);
          doc.text("Signed Out", margin + 140, y + 4);
          y += 12;
          doc.setTextColor(0, 0, 0);
          doc.setFont("helvetica", "normal");
        }

        if (index % 2 === 0) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, y - 4, contentWidth, 7, "F");
        }

        doc.setFontSize(9);
        doc.text(entry.personName.substring(0, 25), margin + 4, y);
        doc.text(entry.role.substring(0, 20), margin + 60, y);
        doc.text(entry.signInTime || "-", margin + 110, y);
        doc.text(entry.signOutTime || "-", margin + 140, y);
        y += 7;
      });
      y += 8;
    }

    if (diaryEntries.length > 0) {
      checkPageBreak(30);
      drawSectionHeader("SITE DIARY ENTRIES", accentColor);
      
      diaryEntries.forEach((entry, index) => {
        checkPageBreak(25);
        
        doc.setFillColor(252, 250, 245);
        const entryHeight = 18;
        doc.roundedRect(margin, y - 2, contentWidth, entryHeight, 2, 2, "F");
        
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
        const entryTime = entry.createdAt 
          ? new Date(entry.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
          : `Entry ${index + 1}`;
        doc.text(entryTime, margin + 4, y + 4);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        const entryLines = doc.splitTextToSize(entry.content || "", contentWidth - 50);
        doc.text(entryLines.slice(0, 2), margin + 30, y + 4);
        
        y += entryHeight + 4;
      });
      y += 4;
    }

    if (incidents.length > 0) {
      checkPageBreak(30);
      drawSectionHeader("INCIDENTS REPORTED", [220, 53, 69]);
      
      incidents.forEach((incident) => {
        const hasLocation = !!incident.location;
        const hasResolved = incident.resolved !== null && incident.resolved !== undefined;
        const extraLines = (hasLocation ? 1 : 0) + (hasResolved ? 1 : 0);
        const blockHeight = 28 + (extraLines * 7);
        checkPageBreak(blockHeight + 5);
        
        doc.setFillColor(254, 242, 242);
        doc.roundedRect(margin, y - 2, contentWidth, blockHeight, 2, 2, "F");
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(220, 53, 69);
        doc.text(incident.title || "Incident", margin + 4, y + 5);
        
        const severityColors: Record<string, [number, number, number]> = {
          "critical": [220, 53, 69],
          "high": [220, 53, 69],
          "medium": [255, 193, 7],
          "low": [100, 100, 100]
        };
        const sev = incident.severity || "low";
        const sevColor = severityColors[sev] || [100, 100, 100];
        doc.setFillColor(sevColor[0], sevColor[1], sevColor[2]);
        doc.roundedRect(margin + 60, y - 1, 20, 6, 1, 1, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7);
        doc.text(sev.toUpperCase(), margin + 62, y + 4);
        
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const descLines = doc.splitTextToSize(incident.content, contentWidth - 10);
        doc.text(descLines.slice(0, 3), margin + 4, y + 14);
        
        let detailY = y + 14 + Math.min(descLines.length, 3) * 5;
        if (hasLocation) {
          doc.setFontSize(8);
          doc.setTextColor(100, 100, 100);
          doc.text(`Location: ${incident.location}`, margin + 4, detailY);
          detailY += 7;
        }
        if (hasResolved) {
          doc.setFontSize(8);
          const resolvedColor: [number, number, number] = incident.resolved ? [34, 139, 34] : [255, 193, 7];
          doc.setTextColor(resolvedColor[0], resolvedColor[1], resolvedColor[2]);
          doc.text(incident.resolved ? "Status: Resolved" : "Status: Open", margin + 4, detailY);
        }
        
        y += blockHeight + 4;
      });
      y += 4;
    }

    if (highlights.length > 0) {
      checkPageBreak(30);
      drawSectionHeader("TODAY'S HIGHLIGHTS", [34, 139, 34]);
      
      highlights.forEach((h) => {
        checkPageBreak(12);
        doc.setFillColor(240, 253, 244);
        doc.circle(margin + 6, y - 1, 2, "F");
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        const lines = doc.splitTextToSize(h, contentWidth - 15);
        doc.text(lines, margin + 12, y);
        y += lines.length * 5 + 4;
      });
      y += 4;
    }

    if (issues.length > 0) {
      checkPageBreak(30);
      drawSectionHeader("ISSUES TO ADDRESS", [255, 193, 7]);
      
      issues.forEach((issue) => {
        checkPageBreak(12);
        doc.setFillColor(255, 251, 235);
        doc.circle(margin + 6, y - 1, 2, "F");
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        const lines = doc.splitTextToSize(issue, contentWidth - 15);
        doc.text(lines, margin + 12, y);
        y += lines.length * 5 + 4;
      });
      y += 4;
    }

    if (managerNotes) {
      checkPageBreak(30);
      drawSectionHeader("MANAGER NOTES");
      
      doc.setFillColor(248, 250, 252);
      const noteLines = doc.splitTextToSize(managerNotes, contentWidth - 10);
      const notesHeight = noteLines.length * 5 + 8;
      doc.roundedRect(margin, y - 2, contentWidth, notesHeight, 2, 2, "F");
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.text(noteLines, margin + 5, y + 4);
      y += notesHeight + 4;
    }

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      
      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(0.5);
      doc.line(margin, pageHeight - 18, pageWidth - margin, pageHeight - 18);
      
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("REAL FOOD FESTIVAL", margin, pageHeight - 10);
      doc.text(`${market.name} | ${selectedDay || market.date}`, pageWidth / 2, pageHeight - 10, { align: "center" });
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: "right" });
    }

    doc.save(`Daily-Summary-${market.name.replace(/\s+/g, "-")}-${selectedDay || market.date}.pdf`);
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

        {isMultiDay && (
          <div className="flex gap-2 overflow-x-auto pb-1" data-testid="day-selector">
            {marketDays.map((day, idx) => {
              const dayStr = format(day, "yyyy-MM-dd");
              const isSelected = selectedDay === dayStr;
              const serverDay = serverMarketDays.find(d => d.date === dayStr);
              return (
                <button
                  key={dayStr}
                  onClick={() => setSelectedDay(dayStr)}
                  className={`relative flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background text-muted-foreground border-border hover:bg-accent"
                  }`}
                  data-testid={`button-day-${idx + 1}`}
                >
                  <div>Day {idx + 1}</div>
                  <div className="text-xs opacity-80">{format(day, "EEE d MMM")}</div>
                  {serverDay?.hasSubmittedSummary && (
                    <span
                      className={cn(
                        "absolute -top-1 -right-1 flex items-center justify-center h-5 w-5 rounded-full",
                        isSelected ? "bg-white text-primary" : "bg-green-500 text-white"
                      )}
                      data-testid={`submitted-indicator-day-${idx + 1}`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <Card className="border-2 overflow-hidden">
          <div className="bg-primary p-6 text-white">
            <div className="flex items-center gap-4">
              <img 
                src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" 
                alt="Real Food Festival" 
                className="h-12 w-12 brightness-0 invert"
              />
              <div className="flex-1">
                <h2 className="text-xl font-bold tracking-wide">DAILY SUMMARY REPORT</h2>
                <p className="text-sm opacity-90 mt-0.5">{market.name}</p>
              </div>
              <div className="text-right text-sm opacity-90">
                <p>{formatDate(selectedDay || market.date)}</p>
                <p>{category?.location || market.location}</p>
              </div>
            </div>
          </div>
          <div className="h-1 bg-secondary"></div>
          <CardHeader className="bg-muted/30 border-b pt-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-serif">Market Overview</CardTitle>
                <CardDescription className="text-sm mt-1">
                  {market.startTime} - {market.endTime}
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
            <div className="grid sm:grid-cols-3 gap-4">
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
                  {bombChecks.length > 0 && (
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30" data-testid="summary-bomb-checks">
                      <span className="text-sm">Hourly Bomb Checks</span>
                      <Badge className="bg-red-100 text-red-700 hover:bg-red-100">
                        {bombChecks.length} completed
                      </Badge>
                    </div>
                  )}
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
                    <span className="text-sm">Checked In (On Time)</span>
                    <span className="font-medium text-green-600">{tradersCheckedIn}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Late Arrivals</span>
                    <span className="font-medium text-amber-600">{tradersLate}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">No-Shows</span>
                    <span className="font-medium text-red-600">{tradersNoShow}</span>
                  </div>
                </div>
              </div>
            </div>

            {attendance.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Individual Trader Attendance
                </h3>
                <div className="rounded-lg border">
                  <div className="grid grid-cols-[2fr_auto_auto_auto] gap-2 p-3 bg-muted/50 text-sm font-medium text-muted-foreground border-b">
                    <span>Trader</span>
                    <span>Stall</span>
                    <span>Status</span>
                    <span>Time</span>
                  </div>
                  <div className="divide-y">
                    {attendance.map((entry) => (
                      <div key={entry.traderId} className="grid grid-cols-[2fr_auto_auto_auto] gap-2 p-3 text-sm items-center" data-testid={`row-trader-attendance-${entry.traderId}`}>
                        <span className="font-medium truncate">{entry.traderName}</span>
                        <span className="text-muted-foreground">{entry.stallNumber || "-"}</span>
                        <Badge variant="outline" className={cn(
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
                        <span className="text-muted-foreground">
                          {entry.checkedInAt
                            ? new Date(entry.checkedInAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
                            : "-"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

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
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            {incident.severity && (
                              <Badge variant="outline" className={cn(
                                incident.severity === "high" || incident.severity === "critical" ? "bg-orange-100 text-orange-700 border-orange-200" :
                                incident.severity === "medium" ? "bg-yellow-100 text-yellow-700 border-yellow-200" :
                                "bg-blue-100 text-blue-700 border-blue-200"
                              )}>
                                {incident.severity}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-2 text-sm">{incident.content}</p>
                          {incident.location && (
                            <p className="mt-1 text-xs text-muted-foreground">Location: {incident.location}</p>
                          )}
                          {incident.photoUrl && (
                            <div className="mt-2">
                              <a href={safeUrl(incident.photoUrl) || '#'} target="_blank" rel="noopener noreferrer" data-testid={`summary-incident-photo-${incident.id}`}>
                                <img src={safeUrl(incident.photoUrl) || ''} alt="Incident photo" className="h-24 w-auto rounded-lg border object-cover hover:opacity-90 transition-opacity" />
                              </a>
                            </div>
                          )}
                        </div>
                        {incident.resolved !== null && (
                          <Badge variant="outline" className={incident.resolved ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}>
                            {incident.resolved ? "Resolved" : "Open"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {shiftSignIns.length > 0 && (
              <div className="space-y-4" data-testid="section-shift-sign-ins">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Staff & Security Sign In/Out
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 pr-4 font-medium">Name</th>
                        <th className="text-left py-2 pr-4 font-medium">Role</th>
                        <th className="text-left py-2 pr-4 font-medium">Signed In</th>
                        <th className="text-left py-2 pr-4 font-medium">Signed Out</th>
                        <th className="text-left py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shiftSignIns.map((entry) => (
                        <tr key={entry.id} className="border-b last:border-0" data-testid={`summary-shift-${entry.id}`}>
                          <td className="py-2 pr-4 font-medium">{entry.personName}</td>
                          <td className="py-2 pr-4">{entry.role}</td>
                          <td className="py-2 pr-4">{entry.signInTime || "—"}</td>
                          <td className="py-2 pr-4">{entry.signOutTime || "—"}</td>
                          <td className="py-2">
                            <Badge variant={entry.signOutTime ? "outline" : "default"} className={cn(
                              entry.signOutTime ? "text-muted-foreground" : "bg-green-600"
                            )}>
                              {entry.signOutTime ? "Completed" : "On Shift"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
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
                    <Button variant="outline" size="icon" aria-label="Add highlight" onClick={handleAddHighlight} data-testid="button-add-highlight">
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
                    <Button variant="outline" size="icon" aria-label="Add issue" onClick={handleAddIssue} data-testid="button-add-issue">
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

            <div className="pt-6 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-muted-foreground">
              <div>
                <p>Market: {market.name}</p>
                <p>Date: {formatDate(selectedDay || market.date)}</p>
                {existingSummary && (
                  <p>Last saved: {new Date(existingSummary.submittedAt).toLocaleString("en-GB")}</p>
                )}
              </div>
              <Button 
                className="gap-2 w-full sm:w-auto" 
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
