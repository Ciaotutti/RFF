import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  AlertTriangle, 
  Phone, 
  MapPin, 
  Shield,
  Flame,
  Heart,
  Users,
  CloudRain,
  Zap,
  ExternalLink,
  Navigation,
  Clock,
  CheckCircle2,
  Loader2,
  FileWarning,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "wouter";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";

interface EmergencyContact {
  name: string;
  role: string;
  phone: string;
}

interface EmergencyProcedure {
  id: string;
  title: string;
  icon: React.ElementType;
  color: string;
  steps: string[];
}

type DiaryPriority = "low" | "medium" | "high";

const priorityConfig: Record<DiaryPriority, { label: string }> = {
  low: { label: "Low" },
  medium: { label: "Medium" },
  high: { label: "High" },
};

const allPriorities: DiaryPriority[] = ["low", "medium", "high"];

const LOCATION_ICONS: Record<string, React.ElementType> = {
  "First Aid Station": Heart,
  "Fire Assembly Point": Users,
  "Fire Extinguishers": Flame,
  "Defibrillator (AED)": Zap,
  "Emergency Exit A": Navigation,
  "Emergency Exit B": Navigation,
};

const DEFAULT_CONTACTS: EmergencyContact[] = [
  { name: "Emergency Services", role: "Police/Fire/Ambulance", phone: "999" },
  { name: "Market Manager", role: "Market Manager (On-site)", phone: "—" },
  { name: "Deputy Manager", role: "Deputy Manager", phone: "—" },
  { name: "Market Control", role: "Operations Centre", phone: "—" },
  { name: "Local Council", role: "Emergency Line", phone: "—" },
  { name: "Site Security", role: "24/7 Security", phone: "—" },
];

const DEFAULT_LOCATIONS = [
  { name: "First Aid Station", location: "See site map for location" },
  { name: "Fire Assembly Point", location: "See site map for location" },
  { name: "Fire Extinguishers", location: "Located at row junctions" },
  { name: "Defibrillator (AED)", location: "First Aid Station & Security Office" },
  { name: "Emergency Exit A", location: "See site map for location" },
  { name: "Emergency Exit B", location: "See site map for location" },
];

const EMPTY_INCIDENT_FORM = {
  title: "",
  content: "",
  priority: "high" as DiaryPriority,
};

export default function EmergencyProcedures() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId;
  const queryClient = useQueryClient();

  const [incidentDialogOpen, setIncidentDialogOpen] = useState(false);
  const [incidentForm, setIncidentForm] = useState(EMPTY_INCIDENT_FORM);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const { data: emergencyInfo, isLoading: isLoadingEmergency } = useQuery<{
    emergencyContacts: EmergencyContact[] | null;
    keyLocations: { name: string; location: string }[] | null;
    quickReference: { assemblyPoint: string; evacuationSignal: string; allClearSignal: string } | null;
  }>({
    queryKey: ["/api/markets", marketId, "emergency-info"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/emergency-info`);
      if (!res.ok) throw new Error("Failed to fetch emergency info");
      return res.json();
    },
    enabled: !!marketId,
  });

  const submitIncidentMutation = useMutation({
    mutationFn: async (data: typeof incidentForm) => {
      return apiRequest("POST", `/api/markets/${marketId}/diary`, {
        ...data,
        category: "incident",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "diary"] });
      setSubmitSuccess(true);
      setIncidentForm(EMPTY_INCIDENT_FORM);
    },
  });

  const handleIncidentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentForm.content.trim()) return;
    submitIncidentMutation.mutate(incidentForm);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIncidentDialogOpen(open);
    if (!open) {
      setSubmitSuccess(false);
      setIncidentForm(EMPTY_INCIDENT_FORM);
      submitIncidentMutation.reset();
    }
  };

  const emergencyContacts: EmergencyContact[] = emergencyInfo?.emergencyContacts || DEFAULT_CONTACTS;
  const keyLocationsData = emergencyInfo?.keyLocations || DEFAULT_LOCATIONS;
  const quickRef = emergencyInfo?.quickReference || {
    assemblyPoint: "Car Park A - North Corner",
    evacuationSignal: "3 long blasts on air horn",
    allClearSignal: "1 long blast on air horn",
  };

  const keyLocations = keyLocationsData.map(loc => ({
    ...loc,
    icon: LOCATION_ICONS[loc.name] || MapPin,
  }));

  const procedures: EmergencyProcedure[] = [
    {
      id: "fire",
      title: "Fire Emergency",
      icon: Flame,
      color: "bg-red-500",
      steps: [
        "Alert all nearby people and traders immediately",
        "Call 999 and report the fire location",
        "Use the PA system or megaphone to announce evacuation",
        "Direct everyone to the nearest emergency exit",
        "Account for all traders at the designated assembly point",
        "Do NOT re-enter the market until given all-clear by fire services",
        "Contact Market Control to report incident",
      ],
    },
    {
      id: "medical",
      title: "Medical Emergency",
      icon: Heart,
      color: "bg-pink-500",
      steps: [
        "Assess the situation - is it safe to approach?",
        "Call 999 if serious, or First Aid team for minor injuries",
        "Retrieve the AED if person is unresponsive (First Aid Station)",
        "Clear the area to give space for treatment",
        "Stay with the person until help arrives",
        "Collect witness details if needed",
        "Log the incident in the site diary",
      ],
    },
    {
      id: "evacuation",
      title: "Full Evacuation",
      icon: Users,
      color: "bg-amber-500",
      steps: [
        "Activate the evacuation signal (3 long blasts)",
        "Use PA/megaphone: 'Please evacuate immediately via the nearest exit'",
        "Station staff at each exit to guide people out",
        "Check all rows and toilets are clear",
        "Direct everyone to the designated assembly point",
        "Take trader attendance using check-in list",
        "Report all clear to Emergency Services",
        "Do not allow re-entry until authorised",
      ],
    },
    {
      id: "weather",
      title: "Severe Weather",
      icon: CloudRain,
      color: "bg-blue-500",
      steps: [
        "Monitor weather warnings via Met Office app",
        "If high winds: instruct all gazebos to be secured or taken down",
        "Alert traders to secure loose items and stock",
        "Consider early closure if conditions worsen",
        "Ensure walkways remain clear of debris",
        "Have first aid ready for any injuries",
        "Document any damage for insurance purposes",
      ],
    },
    {
      id: "security",
      title: "Security Incident",
      icon: Shield,
      color: "bg-purple-500",
      steps: [
        "Do not put yourself at risk",
        "Call 999 if there is immediate danger",
        "Alert site security immediately",
        "Try to keep the area calm without confrontation",
        "Note descriptions of individuals involved",
        "Keep witnesses nearby for statements",
        "Preserve any evidence (CCTV, photos if safe)",
        "Complete full incident report",
      ],
    },
    {
      id: "power",
      title: "Power Failure",
      icon: Zap,
      color: "bg-yellow-500",
      steps: [
        "Remain calm - most stalls can operate without power",
        "Check fuse boxes at each power point",
        "Contact the site electrician (on speed dial)",
        "Inform affected traders of estimated fix time",
        "Ensure emergency lighting is working",
        "Food traders: check food safety protocols",
        "Log the outage duration and cause",
      ],
    },
  ];

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Emergency Procedures
            </h1>
            <p className="text-muted-foreground mt-1">Quick-access guides, contacts, and key locations</p>
          </div>

          <Dialog open={incidentDialogOpen} onOpenChange={handleDialogOpenChange}>
            <DialogTrigger asChild>
              <Button
                variant="destructive"
                className="gap-2 sm:self-start"
                data-testid="button-report-incident"
              >
                <FileWarning className="h-4 w-4" />
                Report Incident
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-red-700">
                  <FileWarning className="h-5 w-5" />
                  Report Incident
                </DialogTitle>
              </DialogHeader>

              {submitSuccess ? (
                <div className="py-8 flex flex-col items-center gap-3 text-center" data-testid="status-incident-success">
                  <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="h-8 w-8 text-green-600" />
                  </div>
                  <p className="font-semibold text-lg text-green-800">Incident Reported</p>
                  <p className="text-sm text-muted-foreground">
                    The incident has been logged to the site diary successfully.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-2"
                    onClick={() => handleDialogOpenChange(false)}
                    data-testid="button-incident-close"
                  >
                    Close
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleIncidentSubmit} className="space-y-4 py-4">
                  <Input
                    placeholder="Incident title (optional)"
                    value={incidentForm.title}
                    onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                    data-testid="input-incident-title"
                  />
                  <Textarea
                    placeholder="Describe what happened..."
                    value={incidentForm.content}
                    onChange={(e) => setIncidentForm({ ...incidentForm, content: e.target.value })}
                    className="min-h-[120px] resize-y"
                    required
                    data-testid="textarea-incident-description"
                  />
                  <Select
                    value={incidentForm.priority}
                    onValueChange={(val) => setIncidentForm({ ...incidentForm, priority: val as DiaryPriority })}
                  >
                    <SelectTrigger data-testid="select-incident-priority">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {allPriorities.map((p) => (
                        <SelectItem key={p} value={p}>
                          {priorityConfig[p].label} Priority
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {submitIncidentMutation.isError && (
                    <p className="text-sm text-red-600" data-testid="text-incident-error">
                      Failed to submit incident report. Please try again.
                    </p>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => handleDialogOpenChange(false)}
                      data-testid="button-incident-cancel"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="destructive"
                      className="flex-1 gap-2"
                      disabled={!incidentForm.content.trim() || submitIncidentMutation.isPending}
                      data-testid="button-incident-submit"
                    >
                      {submitIncidentMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      Submit Report
                    </Button>
                  </div>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-red-200 bg-red-50/30">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-red-700">
                  <AlertTriangle className="h-5 w-5" />
                  Emergency Contacts
                  {isLoadingEmergency && <Loader2 className="h-4 w-4 animate-spin" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-3">
                  {emergencyContacts.map((contact, index) => (
                    <a
                      key={index}
                      href={`tel:${contact.phone.replace(/\s/g, '')}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-white border hover:shadow-md transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center",
                          contact.name === "Emergency Services" ? "bg-red-100" : "bg-primary/10"
                        )}>
                          <Phone className={cn(
                            "h-5 w-5",
                            contact.name === "Emergency Services" ? "text-red-600" : "text-primary"
                          )} />
                        </div>
                        <div>
                          <p className="font-medium">{contact.name}</p>
                          <p className="text-sm text-muted-foreground">{contact.role}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg">{contact.phone}</p>
                        {contact.phone && contact.phone !== "—" && contact.phone !== "" && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                            Available
                          </Badge>
                        )}
                      </div>
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Emergency Procedures
                </CardTitle>
                <CardDescription>Step-by-step guides for common emergencies</CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="space-y-3">
                  {procedures.map((procedure) => (
                    <AccordionItem 
                      key={procedure.id} 
                      value={procedure.id}
                      className="border rounded-lg px-4 data-[state=open]:bg-muted/30"
                    >
                      <AccordionTrigger className="hover:no-underline py-4">
                        <div className="flex items-center gap-3">
                          <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", procedure.color)}>
                            <procedure.icon className="h-5 w-5 text-white" />
                          </div>
                          <span className="font-medium">{procedure.title}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pb-4">
                        <ol className="space-y-3 ml-13 mt-2">
                          {procedure.steps.map((step, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium shrink-0">
                                {index + 1}
                              </span>
                              <span className="text-sm pt-0.5">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" />
                  Key Locations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {keyLocations.map((loc, index) => (
                    <div key={index} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <loc.icon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{loc.name}</p>
                          <p className="text-xs text-muted-foreground">{loc.location}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <Button variant="outline" className="w-full mt-4 gap-2">
                  <ExternalLink className="h-4 w-4" />
                  View Full Site Map
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-amber-50 border-amber-200">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-amber-700 text-base">
                  <Clock className="h-5 w-5" />
                  Last Emergency Drill
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-amber-800">December 15, 2025</p>
                <p className="text-xs text-amber-700 mt-1">Evacuation time: 4 min 32 sec</p>
                <p className="text-xs text-amber-700">All traders accounted for</p>
                <div className="flex items-center gap-1 mt-3 text-xs text-amber-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Next drill scheduled: February 2026
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Reference</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="font-medium text-red-700 text-sm">Assembly Point</p>
                  <p className="text-xs text-red-600">{quickRef.assemblyPoint || "Not configured"}</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <p className="font-medium text-blue-700 text-sm">Evacuation Signal</p>
                  <p className="text-xs text-blue-600">{quickRef.evacuationSignal || "Not configured"}</p>
                </div>
                <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                  <p className="font-medium text-green-700 text-sm">All Clear Signal</p>
                  <p className="text-xs text-green-600">{quickRef.allClearSignal || "Not configured"}</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
