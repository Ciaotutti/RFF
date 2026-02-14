import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, MoreHorizontal, CheckCircle2, AlertTriangle, XCircle, Clock, BarChart3, Store, MapPin } from "lucide-react";
import { Link } from "wouter";
import { useState, useMemo } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import type { Trader, MarketCategory, TraderCategoryAccess } from "@shared/schema";

export default function OrganiserTraders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [marketCategoryFilter, setMarketCategoryFilter] = useState<string>("all");

  const { data: traders = [], isLoading, isError, error } = useQuery<Trader[]>({
    queryKey: ['traders'],
    queryFn: async () => {
      const response = await fetch('/api/traders');
      if (!response.ok) {
        throw new Error('Failed to fetch traders');
      }
      return response.json();
    },
  });

  const { data: marketCategories = [] } = useQuery<MarketCategory[]>({
    queryKey: ['/api/market-categories'],
    queryFn: async () => {
      const response = await fetch('/api/market-categories');
      if (!response.ok) {
        throw new Error('Failed to fetch categories');
      }
      return response.json();
    },
  });

  const { data: allCategoryAccess = [] } = useQuery<TraderCategoryAccess[]>({
    queryKey: ['all-category-access'],
    queryFn: async () => {
      const response = await fetch('/api/category-access');
      if (!response.ok) {
        throw new Error('Failed to fetch category access');
      }
      return response.json();
    },
    refetchOnMount: 'always',
    staleTime: 0,
  });

  const traderCategoryAccessMap = useMemo(() => {
    const accessMap: Record<string, string[]> = {};
    for (const access of allCategoryAccess) {
      if (!accessMap[access.traderId]) {
        accessMap[access.traderId] = [];
      }
      accessMap[access.traderId].push(access.categoryId);
    }
    return accessMap;
  }, [allCategoryAccess]);

  const getTraderCategories = (traderId: string) => {
    const categoryIds = traderCategoryAccessMap[traderId] || [];
    return marketCategories.filter(c => categoryIds.includes(c.id));
  };

  const uniqueCategories = useMemo(() => 
    Array.from(new Set(traders.map(t => t.category))).filter(c => c && c.length > 0),
    [traders]
  );

  const filteredTraders = useMemo(() => 
    traders.filter(t => {
      const searchLower = search.toLowerCase();
      const contactNamesMatch = t.contactNames && t.contactNames.some(name => name.toLowerCase().includes(searchLower));
      const matchesSearch = t.businessName.toLowerCase().includes(searchLower) || 
                            t.contactName.toLowerCase().includes(searchLower) ||
                            contactNamesMatch;
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      const matchesCategory = categoryFilter === "all" || t.category === categoryFilter;
      const traderCategoryIds = traderCategoryAccessMap[t.id] || [];
      const matchesMarketCategory = marketCategoryFilter === "all" || traderCategoryIds.includes(marketCategoryFilter);
      
      return matchesSearch && matchesStatus && matchesCategory && matchesMarketCategory;
    }),
    [traders, search, statusFilter, categoryFilter, marketCategoryFilter, traderCategoryAccessMap]
  );

  const getStatusBadge = (status: Trader['status']) => {
    switch(status) {
      case 'active': return <Badge className="bg-emerald-600 hover:bg-emerald-700">Active</Badge>;
      case 'pending': return <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-200">Pending</Badge>;
      case 'incomplete': return <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Incomplete</Badge>;
      case 'suspended': return <Badge variant="destructive">Suspended</Badge>;
      default: return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getComplianceIcon = (t: Trader) => {
    if (t.pliStatus === 'expired' || t.ramsStatus === 'rejected') {
      return <XCircle className="h-5 w-5 text-destructive" />;
    }
    if (t.pliStatus === 'pending' || t.ramsStatus === 'pending') {
      return <Clock className="h-5 w-5 text-amber-500" />;
    }
    if (t.status === 'incomplete') {
      return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
    return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
  };

  const getMarketCount = (traderId: string) => {
    const categoryIds = traderCategoryAccessMap[traderId] || [];
    return categoryIds.length;
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Contractor Matrix</h1>
            <p className="text-muted-foreground mt-1">Comprehensive database of all traders, compliance, and history.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline">
              <BarChart3 className="mr-2 h-4 w-4" /> Reports
            </Button>
            <Button>
              Export Matrix CSV
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-4 rounded-lg border shadow-sm">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search traders..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div>
            <Select value={marketCategoryFilter} onValueChange={setMarketCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Market" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Markets</SelectItem>
                {marketCategories.filter(cat => cat.id).map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {uniqueCategories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="incomplete">Incomplete</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12 bg-white border rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></div>
              <p className="text-muted-foreground">Loading traders...</p>
            </div>
          </div>
        ) : isError ? (
          <div className="text-center py-12 bg-white border border-red-200 rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <XCircle className="h-8 w-8 text-red-400" />
              <p className="text-red-600 font-medium">Failed to load traders</p>
              <p className="text-sm text-muted-foreground">{error?.message || "Please try again later"}</p>
              <Button variant="outline" onClick={() => window.location.reload()} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTraders.map((trader) => (
            <div key={trader.id} className="bg-white border rounded-lg p-5 shadow-sm hover:shadow-md transition-all duration-200">
              <div className="flex flex-col md:flex-row gap-6">
                
                {/* 1. Identity & Contact */}
                <div className="md:w-[280px] shrink-0">
                  <div className="flex items-start justify-between mb-2">
                    <Link href={`/organiser/traders/${trader.id}`}>
                      <h3 className="text-lg font-bold text-gray-900 hover:text-primary cursor-pointer transition-colors">
                        {trader.businessName}
                      </h3>
                    </Link>
                  </div>
                  
                  <div className="flex items-center gap-2 mb-4">
                    <Badge variant="outline" className="bg-slate-50 text-slate-600 font-normal">
                      {trader.category}
                    </Badge>
                    {getStatusBadge(trader.status)}
                  </div>

                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    {(trader.contactNames && trader.contactNames.length > 0 ? trader.contactNames : [trader.contactName]).map((name, idx) => (
                      <div key={idx} className="flex items-center gap-2" data-testid={`contact-row-${trader.id}-${idx}`}>
                        <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs">
                          {name.charAt(0)}
                        </div>
                        <div>
                          <span className="font-medium text-slate-700 block" data-testid={`text-contact-name-${trader.id}-${idx}`}>{name}</span>
                          {trader.emails && trader.emails[idx] && (
                            <span className="text-xs text-muted-foreground" data-testid={`text-contact-email-${trader.id}-${idx}`}>{trader.emails[idx]}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Market Access - The Main Visual Feature */}
                <div className="flex-1 md:border-l md:border-dashed border-slate-200 md:pl-6 min-h-[100px]">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                    <MapPin className="w-3 h-3" /> Market Access Permissions
                  </h4>
                  
                  {(() => {
                    const traderCategories = getTraderCategories(trader.id);
                    if (traderCategories.length === 0) {
                      return <div className="text-sm text-slate-400 italic py-2">No markets assigned</div>;
                    }
                    if (traderCategories.length === marketCategories.length && marketCategories.length > 0) {
                      return (
                        <div className="p-3 bg-gradient-to-r from-purple-50 to-white border border-purple-100 rounded-md inline-flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                            <CheckCircle2 className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-purple-900">All Markets Access</p>
                            <p className="text-xs text-purple-600">Full trading privileges approved</p>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div className="flex flex-wrap gap-2">
                        {traderCategories.map(cat => (
                          <div key={cat.id} className="group bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 rounded-md px-3 py-2 transition-all cursor-default">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0" />
                              <span className="text-sm font-medium text-slate-700 group-hover:text-blue-700 whitespace-nowrap">{cat.name}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* 3. Stats & Actions */}
                <div className="md:w-[200px] shrink-0 flex flex-col justify-between md:border-l md:border-slate-100 md:pl-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground">Compliance</span>
                      <div title="Compliance Status">{getComplianceIcon(trader)}</div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Markets</span>
                      <span className="text-sm font-semibold">{getMarketCount(trader.id)}</span>
                    </div>
                  </div>

                  <div className="flex justify-end mt-4 pt-4 border-t border-slate-50 md:border-none md:pt-0">
                    <div className="flex gap-2">
                      <Link href={`/organiser/traders/${trader.id}`}>
                        <Button variant="outline" size="sm" className="h-8 text-xs">
                          Profile
                        </Button>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem asChild>
                            <Link href={`/organiser/traders/${trader.id}`} className="cursor-pointer">
                               View Full Profile
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>View Documents</DropdownMenuItem>
                          <DropdownMenuItem>History Log</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive">Suspend Trader</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ))}

            {filteredTraders.length === 0 && (
              <div className="text-center py-12 text-muted-foreground bg-white border rounded-lg">
                <div className="flex flex-col items-center gap-2">
                  <Search className="h-8 w-8 text-slate-300" />
                  <p>No traders found matching your criteria.</p>
                  <Button variant="link" onClick={() => {setSearch(""); setStatusFilter("all"); setCategoryFilter("all"); setMarketCategoryFilter("all");}}>
                    Clear all filters
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </OrganiserLayout>
  );
}
