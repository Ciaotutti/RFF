import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  AlertTriangle, 
  Clock, 
  Plus, 
  FileText,
  User,
  MapPin,
  CheckCircle2,
  AlertCircle,
  XCircle,
  CalendarDays,
  ShieldAlert
} from "lucide-react";
import { useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

interface Incident {
  id: string;
  title: string;
  type: string;
  severity: "low" | "medium" | "high" | "critical";
  location: string;
  reporter: string;
  date: string;
  time: string;
  status: "open" | "in-progress" | "resolved";
  description: string;
  preventionAction: string;
}

const severityConfig = {
  low: { label: "Low", color: "bg-blue-100 text-blue-700 border-blue-200", icon: AlertCircle },
  medium: { label: "Medium", color: "bg-yellow-100 text-yellow-700 border-yellow-200", icon: AlertCircle },
  high: { label: "High", color: "bg-orange-100 text-orange-700 border-orange-200", icon: AlertTriangle },
  critical: { label: "Critical", color: "bg-red-100 text-red-700 border-red-200", icon: XCircle },
};

const statusConfig = {
  open: { label: "Open", color: "bg-red-50 text-red-700 border-red-200" },
  "in-progress": { label: "In Progress", color: "bg-amber-50 text-amber-700 border-amber-200" },
  resolved: { label: "Resolved", color: "bg-green-50 text-green-700 border-green-200" },
};

export default function IncidentReporting() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId || "1";

  const { data: market } = useQuery({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
    enabled: !!marketId,
  });

  const [incidents, setIncidents] = useState<Incident[]>([
    {
      id: "INC001",
      title: "Customer slip near wet floor",
      type: "Safety",
      severity: "high",
      location: "Food Court - Section B",
      reporter: "Jamie D.",
      date: "20/02/2026",
      time: "10:45",
      status: "in-progress",
      description: "Customer slipped on wet floor near the coffee stall. No serious injury but requested first aid.",
      preventionAction: "Place wet floor signs immediately after cleaning. Schedule cleaning during quieter periods.",
    },
    {
      id: "INC002",
      title: "Dispute between traders",
      type: "Dispute",
      severity: "medium",
      location: "Stall A05 / A06",
      reporter: "Jamie D.",
      date: "20/02/2026",
      time: "09:30",
      status: "resolved",
      description: "Disagreement over stall boundary. Resolved with mediation.",
      preventionAction: "Clearly mark stall boundaries before market day. Provide printed layout to each trader.",
    },
    {
      id: "INC003",
      title: "Broken gazebo frame",
      type: "Equipment",
      severity: "low",
      location: "Stall C12",
      reporter: "Sarah M.",
      date: "19/02/2026",
      time: "08:15",
      status: "open",
      description: "Gazebo frame bent during setup. Needs replacement.",
      preventionAction: "Inspect all gazebo frames before each market. Replace any showing signs of wear.",
    },
    {
      id: "INC004",
      title: "Power outage - South side",
      type: "Infrastructure",
      severity: "critical",
      location: "South Power Grid",
      reporter: "Jamie D.",
      date: "19/02/2026",
      time: "14:00",
      status: "resolved",
      description: "Complete power failure affecting 8 stalls. Electrician called and resolved within 2 hours.",
      preventionAction: "Carry out pre-market electrical safety checks. Have backup generator available on site.",
    },
  ]);

  const updateIncidentStatus = (incidentId: string, newStatus: "open" | "in-progress" | "resolved") => {
    setIncidents(prev => prev.map(inc => 
      inc.id === incidentId ? { ...inc, status: newStatus } : inc
    ));
  };

  const filteredIncidents = filter === "all" 
    ? incidents 
    : incidents.filter(i => i.status === filter);

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Incident Reporting
            </h1>
            <p className="text-muted-foreground mt-1">Log and track accidents, disputes, and safety issues</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-new-incident">
                <Plus className="h-4 w-4" />
                Report Incident
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-serif">Report New Incident</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="incident-date">Date of Incident</Label>
                    <Input 
                      id="incident-date" 
                      type="date"
                      defaultValue={new Date().toISOString().split("T")[0]}
                      data-testid="input-incident-date"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="incident-time">Time of Incident</Label>
                    <Input 
                      id="incident-time" 
                      type="time"
                      defaultValue={new Date().toTimeString().slice(0, 5)}
                      data-testid="input-incident-time"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="person-completing">Person Completing the Assessment</Label>
                  <Input 
                    id="person-completing" 
                    placeholder="Your full name"
                    data-testid="input-person-completing"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Which Market</Label>
                  <Input 
                    value={market?.name || "Loading..."}
                    disabled
                    className="bg-muted"
                    data-testid="input-market-name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">Incident Title</Label>
                  <Input 
                    id="title" 
                    placeholder="Brief description of the incident"
                    data-testid="input-incident-title"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Incident Type</Label>
                    <Select>
                      <SelectTrigger data-testid="select-incident-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="safety">Safety</SelectItem>
                        <SelectItem value="dispute">Dispute</SelectItem>
                        <SelectItem value="equipment">Equipment</SelectItem>
                        <SelectItem value="infrastructure">Infrastructure</SelectItem>
                        <SelectItem value="theft">Theft/Security</SelectItem>
                        <SelectItem value="medical">Medical</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Severity Level</Label>
                    <Select>
                      <SelectTrigger data-testid="select-severity">
                        <SelectValue placeholder="Select severity" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low - Minor issue</SelectItem>
                        <SelectItem value="medium">Medium - Needs attention</SelectItem>
                        <SelectItem value="high">High - Urgent</SelectItem>
                        <SelectItem value="critical">Critical - Immediate action</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input 
                    id="location" 
                    placeholder="Where did this occur? (e.g., Stall A05, Main entrance)"
                    data-testid="input-location"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">About the Incident</Label>
                  <p className="text-xs text-muted-foreground">Please give as much detail as possible</p>
                  <Textarea 
                    id="description" 
                    placeholder="Describe what happened, who was involved, and any immediate actions taken..."
                    className="min-h-[120px]"
                    data-testid="textarea-description"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Persons Involved</Label>
                  <Input 
                    placeholder="Names of people involved (optional)"
                    data-testid="input-persons"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signature">Signature</Label>
                  <Input 
                    id="signature" 
                    placeholder="Type your full name as signature"
                    data-testid="input-signature"
                  />
                </div>

                <div className="space-y-2 p-4 rounded-lg border border-amber-200 bg-amber-50">
                  <Label htmlFor="prevention-action" className="flex items-center gap-2 text-amber-800">
                    <ShieldAlert className="h-4 w-4" />
                    What action is required to prevent a recurrence of the incident?
                  </Label>
                  <Textarea 
                    id="prevention-action" 
                    placeholder="Describe the steps or measures needed to prevent this from happening again..."
                    className="min-h-[100px] bg-white"
                    data-testid="textarea-prevention-action"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={() => setDialogOpen(false)} data-testid="button-submit-incident">
                    Submit Report
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("all")}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{incidents.length}</p>
                  <p className="text-sm text-muted-foreground">Total Incidents</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("open")}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{incidents.filter(i => i.status === "open").length}</p>
                  <p className="text-sm text-muted-foreground">Open</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("in-progress")}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{incidents.filter(i => i.status === "in-progress").length}</p>
                  <p className="text-sm text-muted-foreground">In Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("resolved")}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{incidents.filter(i => i.status === "resolved").length}</p>
                  <p className="text-sm text-muted-foreground">Resolved</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle>Recent Incidents</CardTitle>
              {filter !== "all" && (
                <Button variant="ghost" size="sm" onClick={() => setFilter("all")}>
                  Clear filter
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredIncidents.map((incident) => {
                const SeverityIcon = severityConfig[incident.severity].icon;
                return (
                  <div 
                    key={incident.id}
                    className="p-4 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer"
                    data-testid={`incident-${incident.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${severityConfig[incident.severity].color}`}>
                          <SeverityIcon className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium text-foreground">{incident.title}</h3>
                            <Select 
                              value={incident.status} 
                              onValueChange={(val) => updateIncidentStatus(incident.id, val as "open" | "in-progress" | "resolved")}
                            >
                              <SelectTrigger 
                                className={`h-auto px-2 py-0.5 text-xs w-auto border rounded-full font-medium ${statusConfig[incident.status].color}`}
                                data-testid={`select-status-${incident.id}`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="open">Open</SelectItem>
                                <SelectItem value="in-progress">In Progress</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{incident.description}</p>
                          {incident.preventionAction && (
                            <div className="mt-2 p-2 rounded bg-amber-50 border border-amber-200">
                              <p className="text-xs font-medium text-amber-800 flex items-center gap-1">
                                <ShieldAlert className="h-3 w-3" />
                                Prevention Action:
                              </p>
                              <p className="text-xs text-amber-700 mt-0.5">{incident.preventionAction}</p>
                            </div>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              {incident.date}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {incident.time}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {incident.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {incident.reporter}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="shrink-0">
                        {incident.type}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
