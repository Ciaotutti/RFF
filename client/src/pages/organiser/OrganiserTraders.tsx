import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, MoreHorizontal, CheckCircle2, AlertTriangle, XCircle, Clock, Store, MapPin, ChevronDown, X, FileText, Ban, RotateCcw, History, Activity, Calendar, Mail, UserCheck, UserX, FileCheck, FileX, Upload, CheckCircle, Loader2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useState, useMemo, useRef, useEffect } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Trader, MarketCategory, TraderCategoryAccess } from "@shared/schema";
import { PRIMARY_TAGS, PRIMARY_TAG_LABELS, SUB_CATEGORIES_BY_PRIMARY, type PrimaryTag } from "@shared/tagConstants";
import { formatDistanceToNow, format } from "date-fns";

function MultiSelectFilter({ 
  label, 
  options, 
  selected, 
  onChange 
}: { 
  label: string; 
  options: { value: string; label: string }[]; 
  selected: string[]; 
  onChange: (values: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter(v => v !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const displayText = selected.length === 0 
    ? label
    : selected.length === 1 
      ? options.find(o => o.value === selected[0])?.label || selected[0]
      : `${selected.length} selected`;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring"
        data-testid={`filter-${label.toLowerCase().replace(/\s/g, '-')}`}
      >
        <span className={selected.length === 0 ? "text-muted-foreground" : ""}>
          {displayText}
        </span>
        <ChevronDown className="h-4 w-4 opacity-50 ml-2 shrink-0" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[180px] rounded-md border bg-popover p-1 shadow-md">
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground cursor-pointer"
            >
              <X className="h-3 w-3" /> Clear all
            </button>
          )}
          <div className="max-h-[200px] overflow-y-auto">
            {options.map(option => {
              const isSelected = selected.includes(option.value);
              return (
                <button
                  type="button"
                  key={option.value}
                  onClick={() => toggle(option.value)}
                  className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm cursor-pointer hover:bg-accent hover:text-accent-foreground ${
                    isSelected ? 'bg-accent/50 font-medium' : ''
                  }`}
                  data-testid={`filter-option-${option.value}`}
                >
                  <div className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                    isSelected ? 'bg-primary border-primary' : 'border-input'
                  }`}>
                    {isSelected && <CheckCircle2 className="h-3 w-3 text-primary-foreground" />}
                  </div>
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

type ComplianceInfo = { hasExpired: boolean; expiredCount: number; approvedCount: number; totalCount: number };

export default function OrganiserTraders() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [subTagFilter, setSubTagFilter] = useState<string[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [marketCategoryFilter, setMarketCategoryFilter] = useState<string[]>([]);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<Trader | null>(null);
  const [suspending, setSuspending] = useState(false);
  const [historyLogOpen, setHistoryLogOpen] = useState(false);
  const [historyLogTrader, setHistoryLogTrader] = useState<Trader | null>(null);

  const subTagOptions = useMemo(() => {
    if (categoryFilter.length !== 1) return [];
    const primary = categoryFilter[0] as PrimaryTag;
    const subCats = SUB_CATEGORIES_BY_PRIMARY[primary];
    if (!subCats) return [];
    return subCats.flatMap(cat => cat.options.map(opt => ({ value: opt, label: opt })));
  }, [categoryFilter]);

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

  const { data: complianceMap = {} } = useQuery<Record<string, ComplianceInfo>>({
    queryKey: ['compliance-map'],
    queryFn: async () => {
      const response = await fetch('/api/documents/compliance-map');
      if (!response.ok) return {};
      return response.json();
    },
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

  const primaryTagOptions = PRIMARY_TAGS.map(tag => ({ value: tag, label: PRIMARY_TAG_LABELS[tag] }));

  const filteredTraders = useMemo(() => 
    traders.filter(t => {
      const searchLower = search.toLowerCase();
      const contactNamesMatch = t.contactNames && t.contactNames.some(name => name.toLowerCase().includes(searchLower));
      const matchesSearch = t.businessName.toLowerCase().includes(searchLower) || 
                            t.contactName.toLowerCase().includes(searchLower) ||
                            contactNamesMatch;
      const matchesCategory = categoryFilter.length === 0 || (t.primaryTag && categoryFilter.includes(t.primaryTag));
      let matchesSubTag = true;
      if (subTagFilter.length > 0 && t.subTags) {
        try {
          const parsed: Record<string, string[]> = JSON.parse(t.subTags);
          const allTags = Object.values(parsed).flat();
          matchesSubTag = subTagFilter.some(tag => allTags.includes(tag));
        } catch {
          matchesSubTag = false;
        }
      } else if (subTagFilter.length > 0) {
        matchesSubTag = false;
      }
      const traderCategoryIds = traderCategoryAccessMap[t.id] || [];
      const matchesMarketCategory = marketCategoryFilter.length === 0 || marketCategoryFilter.some(id => traderCategoryIds.includes(id));
      
      return matchesSearch && matchesCategory && matchesSubTag && matchesMarketCategory;
    }),
    [traders, search, subTagFilter, categoryFilter, marketCategoryFilter, traderCategoryAccessMap]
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
    if (t.status === 'suspended') {
      return <XCircle className="h-5 w-5 text-destructive" />;
    }
    if (t.status === 'pending') {
      return <Clock className="h-5 w-5 text-amber-500" />;
    }
    if (t.status === 'incomplete') {
      return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
    const compliance = complianceMap[t.id];
    if (!compliance || compliance.totalCount === 0) {
      return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
    if (compliance.hasExpired) {
      return <AlertTriangle className="h-5 w-5 text-red-500" />;
    }
    if (compliance.approvedCount < compliance.totalCount) {
      return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
    return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
  };

  const handleSuspendToggle = async () => {
    if (!suspendTarget) return;
    setSuspending(true);
    try {
      const newStatus = suspendTarget.status === 'suspended' ? 'active' : 'suspended';
      const res = await fetch(`/api/traders/${suspendTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update trader status');
      toast({
        title: newStatus === 'suspended' ? 'Trader Suspended' : 'Trader Unsuspended',
        description: `${suspendTarget.businessName} has been ${newStatus === 'suspended' ? 'suspended' : 'reactivated'}.`,
      });
      queryClient.invalidateQueries({ queryKey: ['traders'] });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update trader status. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSuspending(false);
      setSuspendDialogOpen(false);
      setSuspendTarget(null);
    }
  };

  const getMarketCount = (traderId: string) => {
    const categoryIds = traderCategoryAccessMap[traderId] || [];
    return categoryIds.length;
  };

  const handleCategoryChange = (values: string[]) => {
    setCategoryFilter(values);
    setSubTagFilter([]);
  };

  const hasActiveFilters = subTagFilter.length > 0 || categoryFilter.length > 0 || marketCategoryFilter.length > 0 || search.length > 0;

  const exportCSV = () => {
    window.open('/api/traders/export/xlsx', '_blank');
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Trader Matrix</h1>
            <p className="text-muted-foreground mt-1">Comprehensive database of all traders, compliance, and history.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={exportCSV} data-testid="button-export-csv">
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
          <MultiSelectFilter
            label="All Markets"
            options={marketCategories.filter(cat => cat.id).map(cat => ({ value: cat.id, label: cat.name }))}
            selected={marketCategoryFilter}
            onChange={setMarketCategoryFilter}
          />
          <MultiSelectFilter
            label="All Categories"
            options={primaryTagOptions}
            selected={categoryFilter}
            onChange={handleCategoryChange}
          />
          <MultiSelectFilter
            label={categoryFilter.length === 1 ? "Sub-categories" : "Select a category first"}
            options={subTagOptions}
            selected={subTagFilter}
            onChange={setSubTagFilter}
          />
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
          <div className="space-y-2 md:space-y-4">
            {filteredTraders.map((trader) => (
            <div key={trader.id} className="bg-white border rounded-lg shadow-sm hover:shadow-md transition-all duration-200">

              <div className="md:hidden p-2.5" data-testid={`trader-card-mobile-${trader.id}`}>
                <div className="flex items-center gap-2">
                  <Link href={`/organiser/traders/${trader.id}`} className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-gray-900 hover:text-primary truncate transition-colors" data-testid={`text-business-${trader.id}`}>
                      {trader.businessName}
                    </h3>
                  </Link>
                  <div className="flex items-center gap-1 shrink-0">
                    {getStatusBadge(trader.status)}
                    <div title="Compliance">{getComplianceIcon(trader)}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Badge variant="outline" className="bg-slate-50 text-slate-600 font-normal text-[10px] shrink-0 py-0 px-1.5">
                      {trader.category}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground truncate">
                      {(trader.contactNames && trader.contactNames.length > 0 ? trader.contactNames : [trader.contactName])[0]}
                    </span>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      <MapPin className="w-2.5 h-2.5 inline -mt-px" /> {getMarketCount(trader.id)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <Link href={`/organiser/traders/${trader.id}`}>
                      <Button variant="outline" size="sm" className="h-6 text-[10px] px-2">
                        Profile
                      </Button>
                    </Link>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <MoreHorizontal className="h-3.5 w-3.5" />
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
                        <DropdownMenuItem onClick={() => setLocation(`/organiser/traders/${trader.id}?tab=documents`)} data-testid={`action-view-docs-mobile-${trader.id}`}>
                          <FileText className="h-4 w-4 mr-2" />
                          View Documents
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setHistoryLogTrader(trader); setHistoryLogOpen(true); }} data-testid={`action-history-mobile-${trader.id}`}>
                          <History className="h-4 w-4 mr-2" />
                          History Log
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className={trader.status === 'suspended' ? "text-emerald-600" : "text-destructive"}
                          onClick={() => { setSuspendTarget(trader); setSuspendDialogOpen(true); }}
                          data-testid={`action-suspend-mobile-${trader.id}`}
                        >
                          {trader.status === 'suspended' ? <RotateCcw className="h-4 w-4 mr-2" /> : <Ban className="h-4 w-4 mr-2" />}
                          {trader.status === 'suspended' ? 'Unsuspend Trader' : 'Suspend Trader'}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </div>

              <div className="hidden md:block p-5">
                <div className="flex flex-row gap-6">
                
                  <div className="w-[280px] shrink-0">
                    <div className="flex items-start justify-between mb-2">
                      <Link href={`/organiser/traders/${trader.id}`}>
                        <h3 className="text-lg font-bold text-gray-900 hover:text-primary cursor-pointer transition-colors">
                          {trader.businessName}
                        </h3>
                      </Link>
                    </div>
                    
                    <div className="flex items-start gap-2 mb-4 flex-wrap">
                      <Badge variant="outline" className="bg-slate-50 text-slate-600 font-normal whitespace-normal text-left leading-snug w-fit">
                        {trader.category}
                      </Badge>
                      {getStatusBadge(trader.status)}
                    </div>

                    <div className="space-y-1.5 text-sm text-muted-foreground">
                      {(trader.contactNames && trader.contactNames.length > 0 ? trader.contactNames : [trader.contactName]).map((name, idx) => (
                        <div key={idx} className="flex items-center gap-2" data-testid={`contact-row-${trader.id}-${idx}`}>
                          <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs shrink-0">
                            {name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <span className="font-medium text-slate-700 block text-sm truncate" data-testid={`text-contact-name-${trader.id}-${idx}`}>{name}</span>
                            {trader.emails && trader.emails[idx] && (
                              <span className="text-xs text-muted-foreground truncate block" data-testid={`text-contact-email-${trader.id}-${idx}`}>{trader.emails[idx]}</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 border-l border-dashed border-slate-200 pl-6 min-h-[100px]">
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

                  <div className="w-[200px] shrink-0 flex flex-col justify-between border-l border-slate-100 pl-6">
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

                    <div className="flex justify-end mt-4 pt-4 border-t border-slate-50">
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
                            <DropdownMenuItem onClick={() => setLocation(`/organiser/traders/${trader.id}?tab=documents`)} data-testid={`action-view-docs-desktop-${trader.id}`}>
                              <FileText className="h-4 w-4 mr-2" />
                              View Documents
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => { setHistoryLogTrader(trader); setHistoryLogOpen(true); }} data-testid={`action-history-desktop-${trader.id}`}>
                              <History className="h-4 w-4 mr-2" />
                              History Log
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className={trader.status === 'suspended' ? "text-emerald-600" : "text-destructive"}
                              onClick={() => { setSuspendTarget(trader); setSuspendDialogOpen(true); }}
                              data-testid={`action-suspend-desktop-${trader.id}`}
                            >
                              {trader.status === 'suspended' ? <RotateCcw className="h-4 w-4 mr-2" /> : <Ban className="h-4 w-4 mr-2" />}
                              {trader.status === 'suspended' ? 'Unsuspend Trader' : 'Suspend Trader'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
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
                  <Button variant="link" onClick={() => {setSearch(""); setSubTagFilter([]); setCategoryFilter([]); setMarketCategoryFilter([]);}}>
                    Clear all filters
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Dialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="suspend-dialog-title">
              {suspendTarget?.status === 'suspended' ? 'Unsuspend Trader' : 'Suspend Trader'}
            </DialogTitle>
            <DialogDescription>
              {suspendTarget?.status === 'suspended'
                ? `Are you sure you want to reactivate ${suspendTarget?.businessName}? They will regain access to their account and markets.`
                : `Are you sure you want to suspend ${suspendTarget?.businessName}? They will lose access to their account and markets until reactivated.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => { setSuspendDialogOpen(false); setSuspendTarget(null); }} data-testid="suspend-cancel-btn">
              Cancel
            </Button>
            <Button
              variant={suspendTarget?.status === 'suspended' ? 'default' : 'destructive'}
              onClick={handleSuspendToggle}
              disabled={suspending}
              data-testid="suspend-confirm-btn"
            >
              {suspending ? 'Processing...' : suspendTarget?.status === 'suspended' ? 'Unsuspend' : 'Suspend'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TraderHistoryLogDialog
        trader={historyLogTrader}
        open={historyLogOpen}
        onOpenChange={(open) => { setHistoryLogOpen(open); if (!open) setHistoryLogTrader(null); }}
      />
    </OrganiserLayout>
  );
}

const HISTORY_ACTION_CONFIG: Record<string, { icon: typeof Activity; color: string; label: string }> = {
  market_created: { icon: Calendar, color: "text-blue-500", label: "Market Created" },
  market_cancelled: { icon: XCircle, color: "text-red-500", label: "Market Cancelled" },
  invitation_sent: { icon: Mail, color: "text-indigo-500", label: "Invitation Sent" },
  interest_accepted: { icon: UserCheck, color: "text-emerald-500", label: "Interest Accepted" },
  interest_rejected: { icon: UserX, color: "text-red-400", label: "Interest Rejected" },
  document_approved: { icon: FileCheck, color: "text-emerald-500", label: "Document Approved" },
  document_rejected: { icon: FileX, color: "text-red-400", label: "Document Rejected" },
  document_uploaded: { icon: Upload, color: "text-blue-400", label: "Document Uploaded" },
  application_approved: { icon: CheckCircle, color: "text-emerald-500", label: "Application Approved" },
  message_sent: { icon: Mail, color: "text-purple-500", label: "Message Sent" },
  trader_account_created: { icon: UserCheck, color: "text-blue-500", label: "Account Created" },
};

function TraderHistoryLogDialog({ trader, open, onOpenChange }: { trader: Trader | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data, isLoading } = useQuery<{ logs: Array<{ id: string; actionType: string; description: string; actorType: string; actorName: string | null; targetType: string | null; targetId: string | null; targetName: string | null; metadata: string | null; createdAt: string }>; total: number }>({
    queryKey: ["/api/activity-logs", { traderId: trader?.id }],
    queryFn: async () => {
      const res = await fetch(`/api/activity-logs?traderId=${trader!.id}`);
      if (!res.ok) throw new Error("Failed to fetch history");
      return res.json();
    },
    enabled: open && !!trader?.id,
  });

  const logs = data?.logs || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col" data-testid="history-log-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="history-log-title">
            <History className="h-5 w-5 text-primary" />
            History Log
          </DialogTitle>
          <DialogDescription>
            Activity history for {trader?.businessName}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto min-h-0 -mx-6 px-6">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="history-log-empty">
              <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No activity recorded yet</p>
              <p className="text-xs mt-1">Actions related to this trader will appear here</p>
            </div>
          ) : (
            <div className="space-y-1 pb-4">
              {logs.map((log) => {
                const config = HISTORY_ACTION_CONFIG[log.actionType] || { icon: Activity, color: "text-muted-foreground", label: log.actionType };
                const Icon = config.icon;
                const timeAgo = formatDistanceToNow(new Date(log.createdAt), { addSuffix: true });
                const fullDate = format(new Date(log.createdAt), "dd MMM yyyy, HH:mm");

                return (
                  <div
                    key={log.id}
                    className="flex gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                    data-testid={`history-log-entry-${log.id}`}
                  >
                    <div className={`mt-0.5 shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-muted/60 ${config.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-snug text-foreground">{log.description}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground" title={fullDate}>
                          {timeAgo}
                        </span>
                        {log.actorType === "trader" && log.actorName && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 ml-1">
                            Trader
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
