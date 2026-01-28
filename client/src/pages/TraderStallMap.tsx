import Layout from "@/components/Layout";
import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Users,
  MapPin,
  Zap,
  Droplets,
  LayoutGrid,
  ArrowLeft,
  AlertCircle,
  Calendar,
  Clock
} from "lucide-react";
import type { Market, MarketCategory, Stall as DbStall } from "@shared/schema";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface DisplayStall {
  id: string;
  number: string;
  size: 'small' | 'medium' | 'large';
  traderName: string | null;
  category: string | null;
  status: 'available' | 'booked' | 'reserved' | 'blocked';
  amenities: string[];
  positionX: number;
  positionY: number;
  width: number;
  height: number;
}

export default function TraderStallMap() {
  const { marketId } = useParams<{ marketId: string }>();
  const [zoom, setZoom] = useState(1);
  const [selectedStall, setSelectedStall] = useState<DisplayStall | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: market, isLoading: marketLoading, isError: marketError } = useQuery<Market>({
    queryKey: ['/api/markets', marketId],
    queryFn: async () => {
      const response = await fetch(`/api/markets/${marketId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch market');
      }
      return response.json();
    },
    enabled: !!marketId,
    retry: 1,
  });

  const { data: category, isLoading: categoryLoading } = useQuery<MarketCategory>({
    queryKey: ['/api/market-categories', market?.categoryId],
    queryFn: async () => {
      const response = await fetch(`/api/market-categories/${market?.categoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch category');
      }
      return response.json();
    },
    enabled: !!market?.categoryId,
    retry: 1,
  });

  const { data: stalls = [], isLoading: stallsLoading } = useQuery<DbStall[]>({
    queryKey: ['stalls', market?.categoryId],
    queryFn: async () => {
      const response = await fetch(`/api/stalls/category/${market?.categoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch stalls');
      }
      return response.json();
    },
    enabled: !!market?.categoryId,
    refetchOnMount: 'always',
    staleTime: 0,
  });

  const displayStalls: DisplayStall[] = stalls.map(s => ({
    id: s.id,
    number: s.number,
    size: s.size as 'small' | 'medium' | 'large',
    traderName: s.traderName,
    category: s.category,
    status: s.status as 'available' | 'booked' | 'reserved' | 'blocked',
    amenities: s.amenities || [],
    positionX: s.positionX,
    positionY: s.positionY,
    width: s.width,
    height: s.height,
  }));

  if (marketError) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-16">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2">Market Not Found</h2>
          <p className="text-muted-foreground mb-6">This market doesn't exist or couldn't be loaded.</p>
          <Link href="/schedule">
            <Button data-testid="button-back-to-schedule">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Schedule
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const stats = {
    total: displayStalls.length,
    booked: displayStalls.filter((s: DisplayStall) => s.status === 'booked').length,
    traders: new Set(displayStalls.filter((s: DisplayStall) => s.traderName).map(s => s.traderName)).size,
  };

  const handleStallClick = (stall: DisplayStall) => {
    setSelectedStall(stall);
    setDialogOpen(true);
  };

  const getStallColor = (status: DisplayStall['status']) => {
    switch (status) {
      case 'booked': return 'bg-green-500 hover:bg-green-600 text-white';
      case 'reserved': return 'bg-amber-400 hover:bg-amber-500 text-amber-900';
      case 'available': return 'bg-blue-100 hover:bg-blue-200 text-blue-700 border-2 border-dashed border-blue-300';
      case 'blocked': return 'bg-gray-200 text-gray-400';
      default: return 'bg-gray-100';
    }
  };

  const getSizeLabel = (size: 'small' | 'medium' | 'large') => {
    switch (size) {
      case 'small': return '2m x 2m';
      case 'medium': return '3m x 2m';
      case 'large': return '4m x 3m';
    }
  };

  const isLoading = marketLoading || categoryLoading || stallsLoading;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/schedule">
              <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground hover:text-foreground" data-testid="button-back-to-schedule">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Schedule
              </Button>
            </Link>
            {isLoading ? (
              <Skeleton className="h-9 w-48" />
            ) : (
              <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-market-name">
                {market?.name || 'Stall Map'}
              </h1>
            )}
            <p className="text-muted-foreground mt-1">View the stall layout and see who's trading</p>
          </div>
        </div>

        {market && (
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span data-testid="text-market-location">{market.location}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span data-testid="text-market-date">{market.date}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-primary" />
                  <span data-testid="text-market-time">{market.startTime} - {market.endTime}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <LayoutGrid className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-total-stalls">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Stalls</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-booked-stalls">{stats.booked}</p>
                <p className="text-xs text-muted-foreground">Booked Stalls</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="text-traders-count">{stats.traders}</p>
                <p className="text-xs text-muted-foreground">Traders</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <Card>
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{category?.name || market?.name || 'Floor Plan'}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3" />
                      {category?.location || market?.location || 'Market Venue'}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} data-testid="button-zoom-out">
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="text-sm font-medium w-12 text-center">{Math.round(zoom * 100)}%</span>
                    <Button variant="outline" size="icon" onClick={() => setZoom(z => Math.min(2, z + 0.1))} data-testid="button-zoom-in">
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => setZoom(1)} data-testid="button-reset-zoom">
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 overflow-auto">
                {isLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Skeleton className="h-64 w-full" />
                      <p className="text-muted-foreground mt-4">Loading stall map...</p>
                    </div>
                  </div>
                ) : displayStalls.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <LayoutGrid className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No stalls have been set up for this venue yet.</p>
                  </div>
                ) : (
                  <div 
                    className="transition-transform origin-top-left"
                    style={{ transform: `scale(${zoom})` }}
                  >
                    {category?.name?.toLowerCase().includes('euston') ? (
                      <div className="relative bg-stone-100 rounded-xl min-w-[700px] min-h-[500px] border-2 border-stone-300">
                        <div className="absolute top-0 left-0 right-0 bg-stone-400 h-12 rounded-t-xl flex items-center justify-center">
                          <span className="text-white font-semibold text-sm uppercase tracking-wider">Euston Station Building</span>
                        </div>
                        
                        <div className="absolute top-14 left-4 text-xs text-stone-500 font-medium">Station Entrance</div>
                        <div className="absolute top-14 right-4 text-xs text-stone-500 font-medium">Station Entrance</div>
                        
                        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-amber-100 border-2 border-amber-300 rounded-lg px-4 py-2">
                          <span className="text-amber-800 font-semibold text-sm">EUSTON PIAZZA</span>
                          <p className="text-amber-700 text-xs">Retail Pitches Area</p>
                        </div>
                        
                        <div className="absolute bottom-0 left-0 right-0 bg-stone-400 h-12 rounded-b-xl flex items-center justify-center">
                          <span className="text-white font-semibold text-sm uppercase tracking-wider">Eversholt Street</span>
                        </div>
                        
                        <div className="absolute top-[180px] left-1/2 -translate-x-1/2 flex items-center">
                          <div className="flex gap-0">
                            {displayStalls.filter(s => ['1', '2', '3', '4'].includes(s.number))
                              .sort((a, b) => parseInt(a.number) - parseInt(b.number))
                              .map((stall) => (
                              <Tooltip key={stall.id}>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => handleStallClick(stall)}
                                    className={cn(
                                      "rounded-sm p-2 transition-all flex flex-col items-center justify-center text-xs font-medium w-[80px] h-[70px] border border-white/50",
                                      getStallColor(stall.status)
                                    )}
                                    data-testid={`stall-${stall.number}`}
                                  >
                                    <span className="font-bold text-sm">{stall.number}</span>
                                    {stall.traderName && (
                                      <span className="text-[8px] opacity-80 truncate max-w-full mt-0.5 text-center leading-tight">
                                        {stall.traderName}
                                      </span>
                                    )}
                                    <div className="flex gap-1 mt-1">
                                      {stall.amenities.includes('power') && <Zap className="h-3 w-3" />}
                                      {stall.amenities.includes('water') && <Droplets className="h-3 w-3" />}
                                    </div>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="font-semibold">Stall {stall.number} - {stall.size}</p>
                                  {stall.traderName && <p>{stall.traderName}</p>}
                                  <p className="text-xs capitalize">{stall.status}</p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                          
                          <div className="w-12 flex items-center justify-center">
                            <span className="text-stone-400 text-xs">gap</span>
                          </div>
                          
                          <div className="flex gap-0">
                            {displayStalls.filter(s => ['5', '6'].includes(s.number))
                              .sort((a, b) => parseInt(a.number) - parseInt(b.number))
                              .map((stall) => (
                              <Tooltip key={stall.id}>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => handleStallClick(stall)}
                                    className={cn(
                                      "rounded-sm p-2 transition-all flex flex-col items-center justify-center text-xs font-medium w-[80px] h-[70px] border border-white/50",
                                      getStallColor(stall.status)
                                    )}
                                    data-testid={`stall-${stall.number}`}
                                  >
                                    <span className="font-bold text-sm">{stall.number}</span>
                                    {stall.traderName && (
                                      <span className="text-[8px] opacity-80 truncate max-w-full mt-0.5 text-center leading-tight">
                                        {stall.traderName}
                                      </span>
                                    )}
                                    <div className="flex gap-1 mt-1">
                                      {stall.amenities.includes('power') && <Zap className="h-3 w-3" />}
                                      {stall.amenities.includes('water') && <Droplets className="h-3 w-3" />}
                                    </div>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="font-semibold">Stall {stall.number} - {stall.size}</p>
                                  {stall.traderName && <p>{stall.traderName}</p>}
                                  <p className="text-xs capitalize">{stall.status}</p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        </div>
                        
                        {displayStalls.filter(s => !['1', '2', '3', '4', '5', '6'].includes(s.number)).length > 0 && (
                          <div className="absolute top-[320px] left-1/2 -translate-x-1/2 flex flex-wrap gap-2 justify-center max-w-[400px]">
                            {displayStalls.filter(s => !['1', '2', '3', '4', '5', '6'].includes(s.number)).map((stall) => (
                              <Tooltip key={stall.id}>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => handleStallClick(stall)}
                                    className={cn(
                                      "rounded-md p-2 transition-all flex flex-col items-center justify-center text-xs font-medium w-[80px] h-[60px]",
                                      getStallColor(stall.status)
                                    )}
                                    data-testid={`stall-${stall.number}`}
                                  >
                                    <span className="font-bold text-sm">{stall.number}</span>
                                    {stall.traderName && (
                                      <span className="text-[9px] opacity-80 truncate max-w-full mt-0.5">
                                        {stall.traderName}
                                      </span>
                                    )}
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="font-semibold">Stall {stall.number} - {stall.size}</p>
                                  {stall.traderName && <p>{stall.traderName}</p>}
                                  <p className="text-xs capitalize">{stall.status}</p>
                                </TooltipContent>
                              </Tooltip>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-muted/30 rounded-xl p-8 border-2 border-dashed min-w-[600px]">
                        <div className="text-center mb-2 text-lg font-semibold text-foreground">
                          {category?.name || market?.name || 'Market'} - Floor Plan
                        </div>
                        <div className="text-center mb-6 text-sm text-muted-foreground uppercase tracking-wider font-medium border-b pb-4">
                          Main Entrance
                        </div>
                        
                        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(6, minmax(80px, 1fr))' }}>
                          {displayStalls.map((stall) => (
                            <Tooltip key={stall.id}>
                              <TooltipTrigger asChild>
                                <button
                                  onClick={() => handleStallClick(stall)}
                                  className={cn(
                                    "rounded-md p-3 transition-all flex flex-col items-center justify-center text-xs font-medium min-h-[80px]",
                                    getStallColor(stall.status),
                                    stall.size === 'large' && 'col-span-2'
                                  )}
                                  style={{ 
                                    gridColumn: stall.size === 'large' ? `span ${stall.width}` : undefined 
                                  }}
                                  data-testid={`stall-${stall.number}`}
                                >
                                  <span className="font-bold text-sm">{stall.number}</span>
                                  {stall.traderName && (
                                    <span className="text-[10px] opacity-80 truncate max-w-full mt-0.5">
                                      {stall.traderName}
                                    </span>
                                  )}
                                  <div className="flex gap-1 mt-1">
                                    {stall.amenities.includes('power') && (
                                      <Zap className="h-3 w-3" />
                                    )}
                                    {stall.amenities.includes('water') && (
                                      <Droplets className="h-3 w-3" />
                                    )}
                                  </div>
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-semibold">Stall {stall.number} - {stall.size}</p>
                                {stall.traderName && <p>{stall.traderName}</p>}
                                <p className="text-xs capitalize">{stall.status}</p>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Legend</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3" data-testid="legend-booked">
                  <div className="w-6 h-6 rounded bg-green-500" />
                  <span className="text-sm">Booked</span>
                </div>
                <div className="flex items-center gap-3" data-testid="legend-reserved">
                  <div className="w-6 h-6 rounded bg-amber-400" />
                  <span className="text-sm">Reserved</span>
                </div>
                <div className="flex items-center gap-3" data-testid="legend-available">
                  <div className="w-6 h-6 rounded bg-blue-100 border-2 border-dashed border-blue-300" />
                  <span className="text-sm">Available</span>
                </div>
                <div className="flex items-center gap-3" data-testid="legend-blocked">
                  <div className="w-6 h-6 rounded bg-gray-200" />
                  <span className="text-sm">Blocked</span>
                </div>
                <div className="border-t pt-3 mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm" data-testid="legend-power">
                    <Zap className="h-4 w-4" />
                    <span>Power Available</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm" data-testid="legend-water">
                    <Droplets className="h-4 w-4" />
                    <span>Water Access</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Traders at this Market</CardTitle>
              </CardHeader>
              <CardContent>
                {displayStalls.filter(s => s.traderName).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No traders assigned yet.</p>
                ) : (
                  <div className="space-y-2">
                    {Array.from(new Set(displayStalls.filter(s => s.traderName).map(s => s.traderName))).map((traderName, index) => {
                      const traderStalls = displayStalls.filter(s => s.traderName === traderName);
                      return (
                        <div key={traderName} className="flex items-center justify-between py-2 border-b last:border-0" data-testid={`trader-item-${index}`}>
                          <span className="text-sm font-medium" data-testid={`text-trader-name-${index}`}>{traderName}</span>
                          <Badge variant="secondary" className="text-xs" data-testid={`text-trader-stall-${index}`}>
                            Stall {traderStalls.map(s => s.number).join(', ')}
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="stall-details-dialog">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-stall-number">Stall {selectedStall?.number}</DialogTitle>
          </DialogHeader>
          {selectedStall && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <Badge data-testid="text-dialog-stall-status" className={cn(
                    "mt-1 capitalize",
                    selectedStall.status === 'booked' && "bg-green-100 text-green-700",
                    selectedStall.status === 'reserved' && "bg-amber-100 text-amber-700",
                    selectedStall.status === 'available' && "bg-blue-100 text-blue-700",
                    selectedStall.status === 'blocked' && "bg-gray-100 text-gray-700"
                  )}>
                    {selectedStall.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Size</p>
                  <p className="mt-1 font-medium" data-testid="text-dialog-stall-size">{getSizeLabel(selectedStall.size)}</p>
                </div>
              </div>
              
              {selectedStall.traderName && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Assigned Trader</p>
                  <p className="mt-1 font-medium" data-testid="text-dialog-trader-name">{selectedStall.traderName}</p>
                  {selectedStall.category && (
                    <p className="text-sm text-muted-foreground" data-testid="text-dialog-trader-category">{selectedStall.category}</p>
                  )}
                </div>
              )}

              {selectedStall.amenities.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Amenities</p>
                  <div className="flex gap-2">
                    {selectedStall.amenities.includes('power') && (
                      <Badge variant="outline" data-testid="badge-dialog-power">
                        <Zap className="h-3 w-3 mr-1" /> Power
                      </Badge>
                    )}
                    {selectedStall.amenities.includes('water') && (
                      <Badge variant="outline" data-testid="badge-dialog-water">
                        <Droplets className="h-3 w-3 mr-1" /> Water
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
