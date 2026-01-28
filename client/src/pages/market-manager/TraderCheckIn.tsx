import { useState } from "react";
import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  MapPin,
  AlertTriangle,
  UserCheck,
  Filter,
  MoreVertical
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

interface Trader {
  id: string;
  name: string;
  business: string;
  stall: string;
  phone: string;
  category: string;
  status: "checked-in" | "expected" | "no-show" | "cancelled";
  checkedInAt?: string;
  notes?: string;
}

const mockTraders: Trader[] = [
  { id: "1", name: "Sarah Mitchell", business: "Sarah's Sourdough", stall: "A12", phone: "07700 123456", category: "Food", status: "checked-in", checkedInAt: "08:45" },
  { id: "2", name: "James Chen", business: "Silk Road Spices", stall: "A08", phone: "07700 234567", category: "Food", status: "checked-in", checkedInAt: "09:00" },
  { id: "3", name: "Emma Williams", business: "Pottery by Emma", stall: "B03", phone: "07700 345678", category: "Crafts", status: "checked-in", checkedInAt: "08:30" },
  { id: "4", name: "Tom Anderson", business: "Vintage Vinyl", stall: "B05", phone: "07700 456789", category: "Music", status: "expected" },
  { id: "5", name: "Lucy Green", business: "Green Fingers Plants", stall: "C08", phone: "07700 567890", category: "Plants", status: "expected" },
  { id: "6", name: "David Brown", business: "Artisan Cheese Co", stall: "A03", phone: "07700 678901", category: "Food", status: "expected" },
  { id: "7", name: "Rachel Taylor", business: "Handmade Jewels", stall: "B07", phone: "07700 789012", category: "Crafts", status: "checked-in", checkedInAt: "09:15" },
  { id: "8", name: "Mike Johnson", business: "Coffee Corner", stall: "A01", phone: "07700 890123", category: "Food", status: "checked-in", checkedInAt: "07:30" },
  { id: "9", name: "Sophie Baker", business: "Baker's Delights", stall: "A05", phone: "07700 901234", category: "Food", status: "no-show", notes: "Called - running late" },
  { id: "10", name: "Chris Lee", business: "Leather Goods", stall: "C02", phone: "07700 012345", category: "Crafts", status: "cancelled", notes: "Family emergency" },
];

export default function TraderCheckIn() {
  const { toast } = useToast();
  const [traders, setTraders] = useState<Trader[]>(mockTraders);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  const handleCheckIn = (traderId: string) => {
    setTraders(traders.map(t => 
      t.id === traderId 
        ? { ...t, status: "checked-in", checkedInAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) }
        : t
    ));
    const trader = traders.find(t => t.id === traderId);
    toast({
      title: "Trader Checked In",
      description: `${trader?.name} from ${trader?.business} is now checked in`,
    });
  };

  const handleMarkNoShow = (traderId: string) => {
    setTraders(traders.map(t => 
      t.id === traderId 
        ? { ...t, status: "no-show" }
        : t
    ));
    const trader = traders.find(t => t.id === traderId);
    toast({
      title: "Marked as No Show",
      description: `${trader?.name} has been marked as a no show`,
      variant: "destructive",
    });
  };

  const handleLateCheckIn = (traderId: string) => {
    setTraders(traders.map(t => 
      t.id === traderId 
        ? { ...t, status: "checked-in", checkedInAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), notes: "Late arrival" }
        : t
    ));
    const trader = traders.find(t => t.id === traderId);
    toast({
      title: "Late Check In",
      description: `${trader?.name} checked in late at ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`,
    });
  };

  const filteredTraders = traders.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.business.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.stall.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "all") return matchesSearch;
    if (activeTab === "checked-in") return matchesSearch && t.status === "checked-in";
    if (activeTab === "expected") return matchesSearch && t.status === "expected";
    if (activeTab === "issues") return matchesSearch && (t.status === "no-show" || t.status === "cancelled");
    return matchesSearch;
  });

  const stats = {
    total: traders.length,
    checkedIn: traders.filter(t => t.status === "checked-in").length,
    expected: traders.filter(t => t.status === "expected").length,
    issues: traders.filter(t => t.status === "no-show" || t.status === "cancelled").length,
  };

  const getStatusBadge = (status: Trader["status"]) => {
    switch (status) {
      case "checked-in":
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100"><CheckCircle2 className="h-3 w-3 mr-1" /> Checked In</Badge>;
      case "expected":
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100"><Clock className="h-3 w-3 mr-1" /> Expected</Badge>;
      case "no-show":
        return <Badge className="bg-red-100 text-red-700 hover:bg-red-100"><AlertTriangle className="h-3 w-3 mr-1" /> No Show</Badge>;
      case "cancelled":
        return <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100"><XCircle className="h-3 w-3 mr-1" /> Cancelled</Badge>;
    }
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight" data-testid="text-page-title">
              Trader Check-In
            </h1>
            <p className="text-slate-500 mt-1">Track and manage trader arrivals for today's market</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Traders</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-emerald-50 border-emerald-100">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-emerald-600">{stats.checkedIn}</p>
              <p className="text-sm text-emerald-700">Checked In</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-amber-50 border-amber-100">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-amber-600">{stats.expected}</p>
              <p className="text-sm text-amber-700">Expected</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg shadow-slate-200/50 bg-red-50 border-red-100">
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-red-600">{stats.issues}</p>
              <p className="text-sm text-red-700">Issues</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search by name, business or stall..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-traders"
            />
          </div>
          <Button variant="outline" className="gap-2" data-testid="button-filter">
            <Filter className="h-4 w-4" />
            Filter
          </Button>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-100">
            <TabsTrigger value="all" data-testid="tab-all">All ({stats.total})</TabsTrigger>
            <TabsTrigger value="checked-in" data-testid="tab-checked-in">Checked In ({stats.checkedIn})</TabsTrigger>
            <TabsTrigger value="expected" data-testid="tab-expected">Expected ({stats.expected})</TabsTrigger>
            <TabsTrigger value="issues" data-testid="tab-issues">Issues ({stats.issues})</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-6">
            <div className="space-y-3">
              {filteredTraders.length === 0 ? (
                <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white/80 backdrop-blur">
                  <CardContent className="p-12 text-center">
                    <UserCheck className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">No traders found matching your criteria</p>
                  </CardContent>
                </Card>
              ) : (
                filteredTraders.map((trader) => (
                  <Card 
                    key={trader.id} 
                    className={`border-0 shadow-lg shadow-slate-200/50 transition-all duration-200 hover:shadow-xl ${
                      trader.status === "checked-in" ? "bg-white/80" : 
                      trader.status === "expected" ? "bg-white" : 
                      "bg-slate-50"
                    } backdrop-blur`}
                    data-testid={`card-trader-${trader.id}`}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className={`font-semibold ${
                            trader.status === "checked-in" ? "bg-emerald-100 text-emerald-700" :
                            trader.status === "expected" ? "bg-amber-100 text-amber-700" :
                            "bg-slate-100 text-slate-700"
                          }`}>
                            {trader.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-slate-900 truncate">{trader.name}</p>
                            {getStatusBadge(trader.status)}
                          </div>
                          <p className="text-sm text-slate-600">{trader.business}</p>
                          <div className="flex items-center gap-4 mt-1 text-sm text-slate-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> Stall {trader.stall}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" /> {trader.phone}
                            </span>
                            {trader.checkedInAt && (
                              <span className="flex items-center gap-1 text-emerald-600">
                                <Clock className="h-3 w-3" /> {trader.checkedInAt}
                              </span>
                            )}
                          </div>
                          {trader.notes && (
                            <p className="text-sm text-amber-600 mt-1 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" /> {trader.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {trader.status === "expected" && (
                            <>
                              <Button 
                                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
                                onClick={() => handleCheckIn(trader.id)}
                                data-testid={`button-checkin-${trader.id}`}
                              >
                                <UserCheck className="h-4 w-4 mr-2" />
                                Check In
                              </Button>
                              <Button 
                                variant="outline"
                                className="border-amber-300 text-amber-700 hover:bg-amber-50"
                                onClick={() => handleLateCheckIn(trader.id)}
                                data-testid={`button-late-${trader.id}`}
                              >
                                <Clock className="h-4 w-4 mr-2" />
                                Late
                              </Button>
                              <Button 
                                variant="outline"
                                className="border-red-300 text-red-700 hover:bg-red-50"
                                onClick={() => handleMarkNoShow(trader.id)}
                                data-testid={`button-noshow-${trader.id}`}
                              >
                                <AlertTriangle className="h-4 w-4 mr-2" />
                                No Show
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" data-testid={`button-more-${trader.id}`}>
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>
                                    <Phone className="h-4 w-4 mr-2" />
                                    Call Trader
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </>
                          )}
                          {trader.status === "checked-in" && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem>
                                  <Phone className="h-4 w-4 mr-2" />
                                  Contact Trader
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          {(trader.status === "no-show" || trader.status === "cancelled") && (
                            <Button 
                              variant="outline" 
                              className="border-amber-300 text-amber-700 hover:bg-amber-50"
                              onClick={() => handleLateCheckIn(trader.id)} 
                              data-testid={`button-late-checkin-${trader.id}`}
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Late Check In
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MarketManagerLayout>
  );
}
