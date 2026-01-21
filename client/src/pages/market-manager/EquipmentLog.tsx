import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Package, 
  Wrench, 
  CheckCircle2, 
  AlertTriangle,
  Search,
  Plus,
  User,
  MapPin,
  Calendar,
  ClipboardList,
  Camera
} from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Equipment {
  id: string;
  name: string;
  type: string;
  serialNumber?: string;
  condition: "excellent" | "good" | "fair" | "needs-repair" | "out-of-service";
  location: string;
  assignedTo?: string;
  lastChecked: string;
  notes?: string;
}

const conditionConfig = {
  excellent: { label: "Excellent", color: "bg-green-100 text-green-700 border-green-200" },
  good: { label: "Good", color: "bg-blue-100 text-blue-700 border-blue-200" },
  fair: { label: "Fair", color: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  "needs-repair": { label: "Needs Repair", color: "bg-orange-100 text-orange-700 border-orange-200" },
  "out-of-service": { label: "Out of Service", color: "bg-red-100 text-red-700 border-red-200" },
};

const equipmentTypes = [
  "Gazebo/Tent",
  "Table",
  "Chair",
  "Signage",
  "Barrier",
  "Power Extension",
  "Lighting",
  "Weight/Anchor",
  "Cart/Trolley",
  "Other",
];

export default function EquipmentLog() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCondition, setFilterCondition] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("inventory");

  const equipment: Equipment[] = [
    { id: "EQ001", name: "Market Gazebo #1", type: "Gazebo/Tent", serialNumber: "GZ-2023-001", condition: "excellent", location: "Storage Unit A", lastChecked: "Today" },
    { id: "EQ002", name: "Market Gazebo #2", type: "Gazebo/Tent", serialNumber: "GZ-2023-002", condition: "good", location: "Stall A05", assignedTo: "The Olive Branch", lastChecked: "Today" },
    { id: "EQ003", name: "Market Gazebo #3", type: "Gazebo/Tent", serialNumber: "GZ-2023-003", condition: "needs-repair", location: "Stall C12", assignedTo: "Pottery Studio", notes: "Bent frame, scheduled for repair", lastChecked: "Yesterday" },
    { id: "EQ004", name: "Folding Table Set A", type: "Table", condition: "good", location: "Storage Unit A", lastChecked: "Last week" },
    { id: "EQ005", name: "Folding Table Set B", type: "Table", condition: "fair", location: "Stall B03", assignedTo: "Craft Candles", lastChecked: "Today" },
    { id: "EQ006", name: "Main Banner Stand", type: "Signage", condition: "excellent", location: "Main Entrance", lastChecked: "Today" },
    { id: "EQ007", name: "A-Frame Signs (x4)", type: "Signage", condition: "good", location: "Various", lastChecked: "Today" },
    { id: "EQ008", name: "Crowd Barriers (x10)", type: "Barrier", condition: "good", location: "Perimeter", lastChecked: "Today" },
    { id: "EQ009", name: "Power Extension Reel #1", type: "Power Extension", condition: "excellent", location: "Section A", lastChecked: "Today" },
    { id: "EQ010", name: "Power Extension Reel #2", type: "Power Extension", condition: "out-of-service", location: "Storage Unit B", notes: "Faulty - DO NOT USE", lastChecked: "Last week" },
    { id: "EQ011", name: "LED String Lights Set", type: "Lighting", condition: "good", location: "Food Court", lastChecked: "Today" },
    { id: "EQ012", name: "Gazebo Weights (x20)", type: "Weight/Anchor", condition: "excellent", location: "Various", lastChecked: "Today" },
  ];

  const filteredEquipment = equipment.filter(eq => {
    const matchesSearch = searchTerm === "" || 
      eq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      eq.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      eq.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterCondition || eq.condition === filterCondition;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: equipment.length,
    inUse: equipment.filter(e => e.assignedTo).length,
    needsRepair: equipment.filter(e => e.condition === "needs-repair").length,
    outOfService: equipment.filter(e => e.condition === "out-of-service").length,
  };

  const maintenanceLog = [
    { date: "Jan 10, 2026", item: "Market Gazebo #3", action: "Repair scheduled", by: "Jamie D." },
    { date: "Jan 8, 2026", item: "Power Extension Reel #2", action: "Marked as out of service - faulty cable", by: "Jamie D." },
    { date: "Jan 5, 2026", item: "Folding Table Set B", action: "Leg tightened, condition updated to Fair", by: "Sarah M." },
    { date: "Jan 3, 2026", item: "LED String Lights Set", action: "Replaced 5 bulbs", by: "Jamie D." },
    { date: "Dec 28, 2025", item: "Market Gazebo #1", action: "Deep cleaned and inspected", by: "Jamie D." },
  ];

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Equipment Log
            </h1>
            <p className="text-muted-foreground mt-1">Track market equipment, condition, and assignments</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-add-equipment">
                <Plus className="h-4 w-4" />
                Add Equipment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-xl font-serif">Add Equipment</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Equipment Name</Label>
                  <Input placeholder="e.g., Market Gazebo #4" data-testid="input-name" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Type</Label>
                    <Select>
                      <SelectTrigger data-testid="select-type">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {equipmentTypes.map(type => (
                          <SelectItem key={type} value={type.toLowerCase()}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Condition</Label>
                    <Select>
                      <SelectTrigger data-testid="select-condition">
                        <SelectValue placeholder="Select condition" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(conditionConfig).map(([key, config]) => (
                          <SelectItem key={key} value={key}>{config.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Serial Number (optional)</Label>
                  <Input placeholder="e.g., GZ-2023-004" data-testid="input-serial" />
                </div>

                <div className="space-y-2">
                  <Label>Current Location</Label>
                  <Input placeholder="e.g., Storage Unit A" data-testid="input-location" />
                </div>

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea placeholder="Any additional notes about this equipment..." data-testid="textarea-notes" />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={() => setDialogOpen(false)} data-testid="button-submit">
                    Add Equipment
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Package className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Items</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.inUse}</p>
                  <p className="text-sm text-muted-foreground">In Use</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                  <Wrench className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.needsRepair}</p>
                  <p className="text-sm text-muted-foreground">Needs Repair</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.outOfService}</p>
                  <p className="text-sm text-muted-foreground">Out of Service</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="maintenance">Maintenance Log</TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="mt-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <CardTitle>Equipment Inventory</CardTitle>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Search equipment..." 
                        className="pl-9 w-[200px]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        data-testid="input-search"
                      />
                    </div>
                    <Select value={filterCondition || "all"} onValueChange={(v) => setFilterCondition(v === "all" ? null : v)}>
                      <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="Condition" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All conditions</SelectItem>
                        {Object.entries(conditionConfig).map(([key, config]) => (
                          <SelectItem key={key} value={key}>{config.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {filteredEquipment.map((item) => (
                    <div 
                      key={item.id}
                      className="p-4 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer"
                      data-testid={`equipment-${item.id}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-medium">{item.name}</h3>
                              <Badge variant="outline" className={conditionConfig[item.condition].color}>
                                {conditionConfig[item.condition].label}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{item.type}</p>
                            {item.notes && (
                              <p className="text-sm text-amber-600 mt-1">{item.notes}</p>
                            )}
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {item.location}
                              </span>
                              {item.assignedTo && (
                                <span className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  {item.assignedTo}
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                Checked: {item.lastChecked}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Badge variant="outline" className="shrink-0">
                          {item.id}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="maintenance" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5" />
                  Maintenance History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {maintenanceLog.map((log, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                      <div className="w-10 h-10 rounded-lg bg-background flex items-center justify-center shrink-0">
                        <Wrench className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-4">
                          <p className="font-medium">{log.item}</p>
                          <span className="text-xs text-muted-foreground">{log.date}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{log.action}</p>
                        <p className="text-xs text-muted-foreground mt-1">By: {log.by}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MarketManagerLayout>
  );
}
