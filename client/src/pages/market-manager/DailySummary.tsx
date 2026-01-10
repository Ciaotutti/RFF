import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Download, 
  Share2, 
  Users, 
  Camera,
  AlertTriangle,
  Cloud,
  CheckCircle2,
  Clock,
  TrendingUp,
  Calendar,
  Mail,
  Printer
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function DailySummary() {
  const reportData = {
    date: "Saturday, January 10, 2026",
    market: "Camden Sunday Market",
    manager: "Jamie Donovan",
    weather: {
      conditions: "Partly Cloudy",
      temp: "12°C",
      wind: "Light breeze",
    },
    attendance: {
      booked: 32,
      checkedIn: 28,
      noShows: 3,
      lateArrivals: 1,
      rate: 88,
    },
    operations: {
      openingTime: "08:45 AM",
      closingTime: "4:30 PM",
      openingCheckComplete: true,
      closingCheckComplete: true,
    },
    photos: {
      total: 12,
      categories: ["Setup (4)", "Busy period (5)", "Pack-down (3)"],
    },
    incidents: [
      { type: "Safety", description: "Customer slip near wet floor - first aid provided", severity: "high" },
      { type: "Dispute", description: "Stall boundary disagreement A05/A06 - resolved", severity: "medium" },
    ],
    highlights: [
      "Record footfall for January market",
      "New trader Coffee Corner received great feedback",
      "Charity collection raised £245",
    ],
    issues: [
      "Power extension reel #2 marked out of service",
      "Gazebo #3 needs frame repair",
    ],
    notes: "Busy day overall. Weather held up better than forecast. Several customers asked about next week's special event. Need to order more barrier tape.",
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Daily Summary Report
            </h1>
            <p className="text-muted-foreground mt-1">Auto-generated end-of-day report to share with organisers</p>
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
            <Button className="gap-2" data-testid="button-share-report">
              <Mail className="h-4 w-4" />
              Send to Organiser
            </Button>
          </div>
        </div>

        <Card className="border-2">
          <CardHeader className="bg-muted/30 border-b">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl font-serif">{reportData.market}</CardTitle>
                <CardDescription className="text-base mt-1">{reportData.date}</CardDescription>
              </div>
              <Badge className="text-sm px-4 py-1.5 bg-green-500 hover:bg-green-600">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Complete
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
                <p className="text-3xl font-bold">{reportData.attendance.checkedIn}/{reportData.attendance.booked}</p>
                <p className="text-sm text-muted-foreground">{reportData.attendance.rate}% check-in rate</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Camera className="h-4 w-4" />
                  <span className="text-sm font-medium">Photos</span>
                </div>
                <p className="text-3xl font-bold">{reportData.photos.total}</p>
                <p className="text-sm text-muted-foreground">Site documentation</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm font-medium">Incidents</span>
                </div>
                <p className="text-3xl font-bold">{reportData.incidents.length}</p>
                <p className="text-sm text-muted-foreground">Logged today</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Cloud className="h-4 w-4" />
                  <span className="text-sm font-medium">Weather</span>
                </div>
                <p className="text-3xl font-bold">{reportData.weather.temp}</p>
                <p className="text-sm text-muted-foreground">{reportData.weather.conditions}</p>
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
                    <span className="text-sm">Market Opened</span>
                    <span className="font-medium">{reportData.operations.openingTime}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Market Closed</span>
                    <span className="font-medium">{reportData.operations.closingTime}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Opening Checks</span>
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Complete</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Closing Checks</span>
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Complete</Badge>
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
                    <span className="text-sm">Traders Booked</span>
                    <span className="font-medium">{reportData.attendance.booked}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Checked In</span>
                    <span className="font-medium text-green-600">{reportData.attendance.checkedIn}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">No-Shows</span>
                    <span className="font-medium text-red-600">{reportData.attendance.noShows}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <span className="text-sm">Late Arrivals</span>
                    <span className="font-medium text-amber-600">{reportData.attendance.lateArrivals}</span>
                  </div>
                </div>
              </div>
            </div>

            {reportData.incidents.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Incidents
                </h3>
                <div className="space-y-3">
                  {reportData.incidents.map((incident, index) => (
                    <div key={index} className="p-4 rounded-lg border bg-card">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Badge variant="outline" className={cn(
                            incident.severity === "high" ? "bg-orange-100 text-orange-700 border-orange-200" :
                            incident.severity === "medium" ? "bg-yellow-100 text-yellow-700 border-yellow-200" :
                            "bg-blue-100 text-blue-700 border-blue-200"
                          )}>
                            {incident.type}
                          </Badge>
                          <p className="mt-2 text-sm">{incident.description}</p>
                        </div>
                      </div>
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
                <ul className="space-y-2">
                  {reportData.highlights.map((highlight, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 shrink-0" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2 text-amber-600">
                  <AlertTriangle className="h-5 w-5" />
                  Issues to Address
                </h3>
                <ul className="space-y-2">
                  {reportData.issues.map((issue, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm">
                      <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                      {issue}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Manager Notes
              </h3>
              <div className="p-4 rounded-lg bg-muted/30 border">
                <p className="text-sm leading-relaxed">{reportData.notes}</p>
              </div>
            </div>

            <div className="pt-6 border-t flex items-center justify-between text-sm text-muted-foreground">
              <div>
                <p>Report generated: {new Date().toLocaleString()}</p>
                <p>Market Manager: {reportData.manager}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="gap-1">
                  <Share2 className="h-4 w-4" />
                  Share
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Previous Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[
                { date: "Jan 9, 2026", status: "complete", attendance: "30/32" },
                { date: "Jan 8, 2026", status: "complete", attendance: "28/30" },
                { date: "Jan 5, 2026", status: "complete", attendance: "25/28" },
                { date: "Jan 4, 2026", status: "complete", attendance: "31/32" },
              ].map((report, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">{report.date}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Attendance: {report.attendance}</span>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      {report.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
