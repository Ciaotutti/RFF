import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Grid3X3, 
  Search, 
  User, 
  CheckCircle2, 
  Clock, 
  MapPin,
  RotateCcw,
  Loader2,
  AlertTriangle
} from "lucide-react";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Market, Stall as DbStall, Trader, TraderCheckIn } from "@shared/schema";

interface DisplayStall {
  id: string;
  dbId: string;
  row: string;
  number: string;
  trader?: {
    id: string;
    name: string;
    category: string;
  };
  status: "occupied" | "checked-in" | "available" | "reserved" | "blocked" | "late" | "no-show" | "booked";
}

const statusConfig: Record<string, { label: string; color: string; borderColor: string; textColor: string }> = {
  "checked-in": { label: "Checked In", color: "bg-green-500", borderColor: "border-green-500", textColor: "text-green-700" },
  "late": { label: "Late", color: "bg-amber-500", borderColor: "border-amber-400", textColor: "text-amber-700" },
  "occupied": { label: "Assigned", color: "bg-amber-500", borderColor: "border-amber-400", textColor: "text-amber-700" },
  "booked": { label: "Booked", color: "bg-amber-500", borderColor: "border-amber-400", textColor: "text-amber-700" },
  "available": { label: "Available", color: "bg-slate-200", borderColor: "border-slate-300", textColor: "text-slate-500" },
  "reserved": { label: "Reserved", color: "bg-blue-500", borderColor: "border-blue-500", textColor: "text-blue-700" },
  "blocked": { label: "Blocked", color: "bg-red-500", borderColor: "border-red-500", textColor: "text-red-700" },
  "no-show": { label: "No Show", color: "bg-red-400", borderColor: "border-red-400", textColor: "text-red-700" },
};

export default function StallMapPage() {
  const params = useParams<{ marketId: string }>();
  const marketId = params.marketId;
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStall, setSelectedStall] = useState<DisplayStall | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const { data: market, isLoading: marketLoading, isError: marketError } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
    enabled: !!marketId,
  });

  const { data: dbStalls = [], isLoading: stallsLoading, isError: stallsError } = useQuery<DbStall[]>({
    queryKey: ["stalls", market?.categoryId],
    queryFn: async () => {
      const res = await fetch(`/api/stalls/category/${market?.categoryId}`);
      if (!res.ok) throw new Error("Failed to fetch stalls");
      return res.json();
    },
    enabled: !!market?.categoryId,
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) throw new Error("Failed to fetch traders");
      return res.json();
    },
  });

  const { data: checkIns = [] } = useQuery<TraderCheckIn[]>({
    queryKey: ["/api/markets", marketId, "check-ins"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/check-ins`);
      if (!res.ok) throw new Error("Failed to fetch check-ins");
      return res.json();
    },
  });

  const stalls: DisplayStall[] = useMemo(() => dbStalls.map(stall => {
    const trader = stall.traderId ? traders.find(t => t.id === stall.traderId) : null;
    const checkIn = checkIns.find(c => c.stallNumber === stall.number || c.traderId === stall.traderId);
    
    let status: DisplayStall["status"] = stall.status as DisplayStall["status"];
    if (checkIn) {
      if (checkIn.status === "checked-in") status = "checked-in";
      else if (checkIn.status === "late") status = "late";
      else if (checkIn.status === "no-show") status = "no-show";
      else if (checkIn.status === "expected" && stall.traderId) status = "occupied";
    } else if (stall.traderId) {
      status = "occupied";
    } else if (stall.status === "available" || !stall.status) {
      status = "available";
    }

    const stallNumber = stall.number || stall.id;
    const hasRowPrefix = /^[A-Za-z]/.test(stallNumber);
    const row = hasRowPrefix ? stallNumber.charAt(0).toUpperCase() : "A";
    const num = hasRowPrefix ? stallNumber.substring(1) : stallNumber;

    return {
      id: stallNumber,
      dbId: stall.id,
      row,
      number: num,
      trader: trader ? {
        id: trader.id,
        name: trader.businessName || "Unknown",
        category: trader.category || "General",
      } : undefined,
      status,
    };
  }), [dbStalls, traders, checkIns]);

  const rows = Array.from(new Set(stalls.map(s => s.row))).sort();

  const filteredStalls = useMemo(() => stalls.filter(stall => {
    const matchesSearch = searchTerm === "" || 
      stall.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stall.trader?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterStatus || stall.status === filterStatus;
    return matchesSearch && matchesFilter;
  }), [stalls, searchTerm, filterStatus]);

  const stats = {
    total: stalls.length,
    checkedIn: stalls.filter(s => s.status === "checked-in" || s.status === "late").length,
    assigned: stalls.filter(s => s.status === "occupied").length,
    available: stalls.filter(s => s.status === "available").length,
  };

  const isLoading = marketLoading || stallsLoading;

  if (!marketId) {
    return (
      <MarketManagerLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Stall Assignment Map
            </h1>
            <p className="text-muted-foreground mt-1">Visual overview of stall allocations and check-ins</p>
          </div>
          <Card>
            <CardContent className="p-12 text-center">
              <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Market Selected</h3>
              <p className="text-muted-foreground">
                Please select a market from the dashboard to view its stall map.
              </p>
            </CardContent>
          </Card>
        </div>
      </MarketManagerLayout>
    );
  }

  if (isLoading) {
    return (
      <MarketManagerLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MarketManagerLayout>
    );
  }

  if (marketError) {
    return (
      <MarketManagerLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Stall Assignment Map
            </h1>
            <p className="text-muted-foreground mt-1">Visual overview of stall allocations and check-ins</p>
          </div>
          <Card>
            <CardContent className="p-12 text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Market Not Found</h3>
              <p className="text-muted-foreground">
                Could not load market data. Please check the market ID and try again.
              </p>
            </CardContent>
          </Card>
        </div>
      </MarketManagerLayout>
    );
  }

  if (stallsError) {
    return (
      <MarketManagerLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Stall Assignment Map
            </h1>
            <p className="text-muted-foreground mt-1">Visual overview of stall allocations and check-ins</p>
          </div>
          <Card>
            <CardContent className="p-12 text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Unable to Load Stalls</h3>
              <p className="text-muted-foreground">
                Could not load stall data. Please try again later.
              </p>
            </CardContent>
          </Card>
        </div>
      </MarketManagerLayout>
    );
  }

  if (stalls.length === 0) {
    return (
      <MarketManagerLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Stall Assignment Map
            </h1>
            <p className="text-muted-foreground mt-1">Visual overview of stall allocations and check-ins</p>
          </div>
          <Card>
            <CardContent className="p-12 text-center">
              <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Stalls Configured</h3>
              <p className="text-muted-foreground">
                Stalls need to be set up in the Organiser portal before they appear here.
              </p>
            </CardContent>
          </Card>
        </div>
      </MarketManagerLayout>
    );
  }

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Stall Assignment Map
            </h1>
            <p className="text-muted-foreground mt-1">Visual overview of stall allocations and check-ins</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                  <Grid3X3 className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Stalls</p>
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
                  <p className="text-2xl font-bold">{stats.checkedIn}</p>
                  <p className="text-sm text-muted-foreground">Checked In</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.assigned}</p>
                  <p className="text-sm text-muted-foreground">Awaiting</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.available}</p>
                  <p className="text-sm text-muted-foreground">Available</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <Card className="flex-1">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <CardTitle className="flex items-center gap-2">
                  <Grid3X3 className="h-5 w-5" />
                  Market Layout
                </CardTitle>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search stalls or traders..." 
                      className="pl-9 w-[200px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      data-testid="input-search-stalls"
                    />
                  </div>
                  {filterStatus && (
                    <Button variant="ghost" size="sm" onClick={() => setFilterStatus(null)}>
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Reset
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                {Object.entries(statusConfig).map(([key, config]) => (
                  <button
                    key={key}
                    onClick={() => setFilterStatus(filterStatus === key ? null : key)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                      filterStatus === key 
                        ? `${config.color} text-white` 
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    )}
                  >
                    <span className={cn("w-2 h-2 rounded-full", filterStatus === key ? "bg-white" : config.color)} />
                    {config.label}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 overflow-x-auto">
                {rows.map(row => {
                  const rowStalls = stalls.filter(s => s.row === row).sort((a, b) => 
                    parseInt(a.number) - parseInt(b.number)
                  );
                  return (
                    <div key={row} className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center font-bold text-muted-foreground shrink-0">
                        {row}
                      </div>
                      <div className="flex-1 grid grid-cols-4 sm:grid-cols-8 gap-2">
                        {rowStalls.map(stall => {
                          const isFiltered = filteredStalls.includes(stall);
                          const config = statusConfig[stall.status] || statusConfig.available;
                          
                          return (
                            <button
                              key={stall.dbId}
                              onClick={() => setSelectedStall(stall)}
                              className={cn(
                                "relative aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-1 transition-all hover:scale-105",
                                config.borderColor,
                                selectedStall?.id === stall.id ? "ring-2 ring-primary ring-offset-2" : "",
                                !isFiltered && "opacity-30"
                              )}
                              data-testid={`stall-${stall.id}`}
                            >
                              <span className="text-xs font-bold">{stall.id}</span>
                              {stall.trader && (
                                <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                                  {stall.trader.name.split(' ')[0]}
                                </span>
                              )}
                              <div className={cn("absolute bottom-1 right-1 w-2 h-2 rounded-full", config.color)} />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 p-4 rounded-lg bg-muted/50 flex items-center justify-center gap-8 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="w-4 h-2 rounded bg-slate-300" />
                  Main Entrance
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-4 h-2 rounded bg-slate-300" />
                  Food Court
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-4 h-2 rounded bg-slate-300" />
                  Exit
                </span>
              </div>
            </CardContent>
          </Card>

          {selectedStall && (
            <Card className="w-full lg:w-80 h-fit">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Stall {selectedStall.id}</CardTitle>
                  <Badge className={cn((statusConfig[selectedStall.status] || statusConfig.available).color, "text-white")}>
                    {(statusConfig[selectedStall.status] || statusConfig.available).label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedStall.trader ? (
                  <>
                    <div className="p-4 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{selectedStall.trader.name}</p>
                          <p className="text-sm text-muted-foreground">{selectedStall.trader.category}</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button className="w-full" variant="outline" data-testid="button-view-trader">
                        View Trader Profile
                      </Button>
                      {selectedStall.status === "occupied" && (
                        <Button className="w-full" data-testid="button-check-in-trader">
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Check In Trader
                        </Button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6">
                    <MapPin className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">This stall is currently {selectedStall.status}</p>
                    {selectedStall.status === "available" && (
                      <Button className="mt-4" variant="outline" size="sm">
                        Assign Trader
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MarketManagerLayout>
  );
}
