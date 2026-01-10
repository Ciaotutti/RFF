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
  XCircle,
  MapPin,
  Filter,
  RotateCcw
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface Stall {
  id: string;
  row: string;
  number: number;
  trader?: {
    name: string;
    category: string;
  };
  status: "occupied" | "checked-in" | "available" | "reserved" | "maintenance";
}

const statusConfig = {
  "checked-in": { label: "Checked In", color: "bg-green-500", borderColor: "border-green-500", textColor: "text-green-700" },
  "occupied": { label: "Assigned", color: "bg-amber-500", borderColor: "border-amber-400", textColor: "text-amber-700" },
  "available": { label: "Available", color: "bg-slate-200", borderColor: "border-slate-300", textColor: "text-slate-500" },
  "reserved": { label: "Reserved", color: "bg-blue-500", borderColor: "border-blue-500", textColor: "text-blue-700" },
  "maintenance": { label: "Maintenance", color: "bg-red-500", borderColor: "border-red-500", textColor: "text-red-700" },
};

export default function StallMapPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStall, setSelectedStall] = useState<Stall | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const stalls: Stall[] = [
    { id: "A01", row: "A", number: 1, trader: { name: "Sarah's Sourdough", category: "Bakery" }, status: "checked-in" },
    { id: "A02", row: "A", number: 2, trader: { name: "Fresh Farm Eggs", category: "Dairy" }, status: "checked-in" },
    { id: "A03", row: "A", number: 3, trader: { name: "Artisan Cheese Co", category: "Dairy" }, status: "occupied" },
    { id: "A04", row: "A", number: 4, trader: { name: "Honey Haven", category: "Produce" }, status: "checked-in" },
    { id: "A05", row: "A", number: 5, trader: { name: "The Olive Branch", category: "Mediterranean" }, status: "checked-in" },
    { id: "A06", row: "A", number: 6, status: "available" },
    { id: "A07", row: "A", number: 7, trader: { name: "Spice World", category: "Spices" }, status: "occupied" },
    { id: "A08", row: "A", number: 8, trader: { name: "Coffee Corner", category: "Beverages" }, status: "checked-in" },
    { id: "B01", row: "B", number: 1, trader: { name: "Vintage Vinyl", category: "Music" }, status: "checked-in" },
    { id: "B02", row: "B", number: 2, trader: { name: "Handmade Jewelry", category: "Accessories" }, status: "checked-in" },
    { id: "B03", row: "B", number: 3, status: "maintenance" },
    { id: "B04", row: "B", number: 4, trader: { name: "Craft Candles", category: "Home" }, status: "occupied" },
    { id: "B05", row: "B", number: 5, trader: { name: "Mike's Vintage Records", category: "Music" }, status: "occupied" },
    { id: "B06", row: "B", number: 6, trader: { name: "Leather Works", category: "Accessories" }, status: "checked-in" },
    { id: "B07", row: "B", number: 7, status: "reserved" },
    { id: "B08", row: "B", number: 8, trader: { name: "Plant Paradise", category: "Plants" }, status: "checked-in" },
    { id: "C01", row: "C", number: 1, trader: { name: "Antique Books", category: "Books" }, status: "checked-in" },
    { id: "C02", row: "C", number: 2, status: "available" },
    { id: "C03", row: "C", number: 3, trader: { name: "Pottery Studio", category: "Art" }, status: "checked-in" },
    { id: "C04", row: "C", number: 4, trader: { name: "Fresh Pasta Co", category: "Food" }, status: "checked-in" },
    { id: "C05", row: "C", number: 5, trader: { name: "Tea Emporium", category: "Beverages" }, status: "occupied" },
    { id: "C06", row: "C", number: 6, trader: { name: "Organic Veg Box", category: "Produce" }, status: "checked-in" },
    { id: "C07", row: "C", number: 7, status: "available" },
    { id: "C08", row: "C", number: 8, trader: { name: "Green Fingers Plants", category: "Plants" }, status: "occupied" },
  ];

  const rows = ["A", "B", "C"];
  const stallsPerRow = 8;

  const filteredStalls = stalls.filter(stall => {
    const matchesSearch = searchTerm === "" || 
      stall.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      stall.trader?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = !filterStatus || stall.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: stalls.length,
    checkedIn: stalls.filter(s => s.status === "checked-in").length,
    assigned: stalls.filter(s => s.status === "occupied").length,
    available: stalls.filter(s => s.status === "available").length,
  };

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
              <div className="space-y-4">
                {rows.map(row => (
                  <div key={row} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center font-bold text-muted-foreground shrink-0">
                      {row}
                    </div>
                    <div className="flex-1 grid grid-cols-4 sm:grid-cols-8 gap-2">
                      {Array.from({ length: stallsPerRow }, (_, i) => {
                        const stallId = `${row}0${i + 1}`;
                        const stall = stalls.find(s => s.id === stallId);
                        if (!stall) return null;
                        
                        const isFiltered = filteredStalls.includes(stall);
                        const config = statusConfig[stall.status];
                        
                        return (
                          <button
                            key={stallId}
                            onClick={() => setSelectedStall(stall)}
                            className={cn(
                              "relative aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-1 transition-all hover:scale-105",
                              config.borderColor,
                              selectedStall?.id === stallId ? "ring-2 ring-primary ring-offset-2" : "",
                              !isFiltered && "opacity-30"
                            )}
                            data-testid={`stall-${stallId}`}
                          >
                            <span className="text-xs font-bold">{stallId}</span>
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
                ))}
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
                  <Badge className={cn(statusConfig[selectedStall.status].color, "text-white")}>
                    {statusConfig[selectedStall.status].label}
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
