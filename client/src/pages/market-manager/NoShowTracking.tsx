import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  UserX, 
  Clock, 
  Phone, 
  AlertTriangle,
  TrendingUp,
  Calendar,
  Search,
  Plus,
  MessageSquare,
  Ban,
  CheckCircle2
} from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface NoShow {
  id: string;
  trader: string;
  stall: string;
  category: string;
  reason: string;
  reasonDetail?: string;
  date: string;
  contacted: boolean;
  noShowCount: number;
}

const reasonOptions = [
  { value: "no-contact", label: "No contact / Unknown" },
  { value: "illness", label: "Illness" },
  { value: "vehicle", label: "Vehicle breakdown" },
  { value: "personal", label: "Personal emergency" },
  { value: "weather", label: "Weather concerns" },
  { value: "stock", label: "Stock/supply issues" },
  { value: "forgot", label: "Forgot booking" },
  { value: "other", label: "Other" },
];

export default function NoShowTracking() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterReason, setFilterReason] = useState<string | null>(null);

  const noShows: NoShow[] = [
    { 
      id: "1", 
      trader: "Mike's Vintage Records", 
      stall: "B05", 
      category: "Music", 
      reason: "no-contact",
      date: "Today",
      contacted: false,
      noShowCount: 2
    },
    { 
      id: "2", 
      trader: "Green Fingers Plants", 
      stall: "C08", 
      category: "Plants", 
      reason: "vehicle",
      reasonDetail: "Van broke down on M25, couldn't get here in time",
      date: "Today",
      contacted: true,
      noShowCount: 1
    },
    { 
      id: "3", 
      trader: "Artisan Cheese Co", 
      stall: "A03", 
      category: "Dairy", 
      reason: "illness",
      reasonDetail: "Food poisoning, doctor's note provided",
      date: "Today",
      contacted: true,
      noShowCount: 1
    },
    { 
      id: "4", 
      trader: "Spice World", 
      stall: "A07", 
      category: "Spices", 
      reason: "no-contact",
      date: "Last week",
      contacted: false,
      noShowCount: 3
    },
    { 
      id: "5", 
      trader: "Tea Emporium", 
      stall: "C05", 
      category: "Beverages", 
      reason: "stock",
      reasonDetail: "Supplier delivery delayed until Monday",
      date: "Last week",
      contacted: true,
      noShowCount: 1
    },
  ];

  const filteredNoShows = noShows.filter(ns => {
    const matchesSearch = searchTerm === "" || 
      ns.trader.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ns.stall.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterReason || ns.reason === filterReason;
    return matchesSearch && matchesFilter;
  });

  const todayNoShows = noShows.filter(ns => ns.date === "Today").length;
  const repeatOffenders = noShows.filter(ns => ns.noShowCount >= 3).length;
  const uncontacted = noShows.filter(ns => !ns.contacted).length;

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              No-Show Tracking
            </h1>
            <p className="text-muted-foreground mt-1">Log absent traders and track patterns</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-testid="button-log-noshow">
                <Plus className="h-4 w-4" />
                Log No-Show
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-xl font-serif">Log Trader No-Show</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Trader</Label>
                  <Select>
                    <SelectTrigger data-testid="select-trader">
                      <SelectValue placeholder="Select trader" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mikes">Mike's Vintage Records (B05)</SelectItem>
                      <SelectItem value="green">Green Fingers Plants (C08)</SelectItem>
                      <SelectItem value="artisan">Artisan Cheese Co (A03)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Select>
                    <SelectTrigger data-testid="select-reason">
                      <SelectValue placeholder="Select reason" />
                    </SelectTrigger>
                    <SelectContent>
                      {reasonOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Additional Details</Label>
                  <Textarea 
                    placeholder="Any additional information about the no-show..."
                    data-testid="textarea-details"
                  />
                </div>

                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <input type="checkbox" id="contacted" className="w-4 h-4" />
                  <label htmlFor="contacted" className="text-sm">
                    I have attempted to contact this trader
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button onClick={() => setDialogOpen(false)} data-testid="button-submit-noshow">
                    Log No-Show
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
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <UserX className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{todayNoShows}</p>
                  <p className="text-sm text-muted-foreground">Today's No-Shows</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{repeatOffenders}</p>
                  <p className="text-sm text-muted-foreground">Repeat Offenders</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <Phone className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{uncontacted}</p>
                  <p className="text-sm text-muted-foreground">To Contact</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">94%</p>
                  <p className="text-sm text-muted-foreground">Attendance Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <CardTitle>No-Show Records</CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Search traders..." 
                    className="pl-9 w-[200px]"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search"
                  />
                </div>
                <Select value={filterReason || "all"} onValueChange={(v) => setFilterReason(v === "all" ? null : v)}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All reasons</SelectItem>
                    {reasonOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredNoShows.map((noShow) => (
                <div 
                  key={noShow.id}
                  className="p-4 rounded-lg border bg-card hover:shadow-md transition-all"
                  data-testid={`noshow-${noShow.id}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center shrink-0",
                        noShow.noShowCount >= 3 ? "bg-red-100" : "bg-amber-100"
                      )}>
                        <UserX className={cn(
                          "h-5 w-5",
                          noShow.noShowCount >= 3 ? "text-red-600" : "text-amber-600"
                        )} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium">{noShow.trader}</h3>
                          <Badge variant="outline">{noShow.stall}</Badge>
                          {noShow.noShowCount >= 3 && (
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              {noShow.noShowCount} no-shows
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {reasonOptions.find(r => r.value === noShow.reason)?.label}
                          {noShow.reasonDetail && ` - ${noShow.reasonDetail}`}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {noShow.date}
                          </span>
                          {noShow.contacted ? (
                            <span className="flex items-center gap-1 text-green-600">
                              <CheckCircle2 className="h-3 w-3" />
                              Contacted
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-amber-600">
                              <Phone className="h-3 w-3" />
                              Not contacted
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      {!noShow.contacted && (
                        <Button variant="outline" size="sm" className="gap-1">
                          <Phone className="h-4 w-4" />
                          Call
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="gap-1">
                        <MessageSquare className="h-4 w-4" />
                        Note
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              No-Show Patterns
            </CardTitle>
            <CardDescription>Identify trends in trader absences</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Most Common Reason</p>
                <p className="text-lg font-medium">No contact / Unknown</p>
                <p className="text-sm text-muted-foreground mt-1">40% of no-shows</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Peak No-Show Day</p>
                <p className="text-lg font-medium">Rainy Sundays</p>
                <p className="text-sm text-muted-foreground mt-1">3x higher than average</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Category Most Affected</p>
                <p className="text-lg font-medium">Plant Sellers</p>
                <p className="text-sm text-muted-foreground mt-1">Weather-dependent</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MarketManagerLayout>
  );
}
