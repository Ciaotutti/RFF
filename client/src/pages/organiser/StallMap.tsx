import OrganiserLayout from "@/components/OrganiserLayout";
import { useState, useRef } from "react";
import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Download,
  Printer,
  Users,
  MapPin,
  Zap,
  Droplets,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  Move,
  LayoutGrid,
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import type { MarketCategory, Stall as DbStall, Trader } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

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

export default function StallMap() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedStall, setSelectedStall] = useState<DisplayStall | null>(null);
  const [editedStatus, setEditedStatus] = useState<string>('');
  const [editedSize, setEditedSize] = useState<string>('');
  const [editedTrader, setEditedTrader] = useState<string>('');
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const isCreatingRef = useRef(false);

  const { data: category, isLoading: categoryLoading, isError: categoryError } = useQuery<MarketCategory>({
    queryKey: ['/api/market-categories', categoryId],
    queryFn: async () => {
      const response = await fetch(`/api/market-categories/${categoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch category');
      }
      return response.json();
    },
    enabled: !!categoryId,
    retry: 1,
  });

  const { data: stalls = [], isLoading: stallsLoading } = useQuery<DbStall[]>({
    queryKey: ['stalls', categoryId],
    queryFn: async () => {
      const response = await fetch(`/api/stalls/category/${categoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch stalls');
      }
      return response.json();
    },
    enabled: !!categoryId,
    refetchOnMount: 'always',
    staleTime: 0,
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ['traders'],
    queryFn: async () => {
      const response = await fetch('/api/traders');
      if (!response.ok) {
        throw new Error('Failed to fetch traders');
      }
      return response.json();
    },
  });

  const updateStallMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<DbStall> }) => {
      const response = await fetch(`/api/stalls/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        throw new Error('Failed to update stall');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stalls', categoryId] });
      toast({ title: 'Stall updated', description: 'Changes have been saved.' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to save changes.', variant: 'destructive' });
    },
  });

  const createStallMutation = useMutation({
    mutationFn: async (stall: Omit<DbStall, 'id' | 'createdAt' | 'updatedAt'>) => {
      const response = await fetch('/api/stalls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stall),
      });
      if (!response.ok) {
        throw new Error('Failed to create stall');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stalls', categoryId] });
      toast({ title: 'Stall created', description: 'New stall has been added.' });
    },
  });

  const deleteStallMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/stalls/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error('Failed to delete stall');
      }
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stalls', categoryId] });
      toast({ title: 'Stall deleted', description: 'Stall has been removed.' });
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to delete stall.', variant: 'destructive' });
    },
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

  if (categoryError) {
    return (
      <OrganiserLayout>
        <div className="flex flex-col items-center justify-center py-16">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2">Market Not Found</h2>
          <p className="text-muted-foreground mb-6">This market venue doesn't exist or couldn't be loaded.</p>
          <Link href="/organiser/stall-map">
            <Button data-testid="button-back-to-selection">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Stall Maps
            </Button>
          </Link>
        </div>
      </OrganiserLayout>
    );
  }

  const stats = {
    total: displayStalls.length,
    booked: displayStalls.filter((s: DisplayStall) => s.status === 'booked').length,
    reserved: displayStalls.filter((s: DisplayStall) => s.status === 'reserved').length,
    available: displayStalls.filter((s: DisplayStall) => s.status === 'available').length,
    blocked: displayStalls.filter((s: DisplayStall) => s.status === 'blocked').length,
  };

  const handleStallClick = (stall: DisplayStall) => {
    setSelectedStall(stall);
    setEditedStatus(stall.status);
    setEditedSize(stall.size);
    setEditedTrader(stall.traderName || 'unassigned');
    setDialogOpen(true);
  };

  const handleSaveStall = () => {
    if (selectedStall) {
      updateStallMutation.mutate({
        id: selectedStall.id,
        updates: {
          status: editedStatus,
          size: editedSize,
          traderName: editedTrader === 'unassigned' ? null : editedTrader,
          amenities: selectedStall.amenities,
        },
      });
      setDialogOpen(false);
    }
  };

  const handleAddStall = async () => {
    if (!categoryId || isCreatingRef.current) return;
    isCreatingRef.current = true;
    
    const existingNumbers = displayStalls.map(s => {
      const num = parseInt(s.number, 10);
      return isNaN(num) ? 0 : num;
    });
    const maxNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) : 0;
    const finalNumber = String(maxNumber + 1);
    const newStall = {
      categoryId,
      number: finalNumber,
      size: 'medium' as const,
      status: 'available' as const,
      amenities: ['power'],
      positionX: displayStalls.length % 6,
      positionY: Math.floor(displayStalls.length / 6),
      width: 1,
      height: 1,
      traderId: null,
      traderName: null,
      category: null,
    };
    
    const tempId = `temp-${Date.now()}`;
    const optimisticStall: DbStall = {
      id: tempId,
      ...newStall,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const previousStalls = queryClient.getQueryData<DbStall[]>(['stalls', categoryId]);
    queryClient.setQueryData<DbStall[]>(['stalls', categoryId], (old) => [...(old || []), optimisticStall]);
    
    try {
      await createStallMutation.mutateAsync(newStall);
    } catch {
      queryClient.setQueryData<DbStall[]>(['stalls', categoryId], previousStalls);
      toast({ title: 'Error', description: 'Failed to create stall.', variant: 'destructive' });
    } finally {
      isCreatingRef.current = false;
    }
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

  return (
    <OrganiserLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/organiser/stall-map">
            <Button variant="ghost" size="sm" className="mb-2 -ml-2 text-muted-foreground hover:text-foreground" data-testid="button-back-to-maps">
              <ArrowLeft className="h-4 w-4 mr-1" />
              All Stall Maps
            </Button>
          </Link>
          {categoryLoading ? (
            <Skeleton className="h-9 w-48" />
          ) : (
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-market-name">
              {category?.name || 'Stall Map'}
            </h1>
          )}
          <p className="text-muted-foreground mt-1">Visual floor plan and stall management</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" data-testid="button-print">
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" data-testid="button-export">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button 
            variant={editMode ? "default" : "outline"}
            onClick={() => setEditMode(!editMode)}
            data-testid="button-edit-mode"
          >
            {editMode ? <Save className="h-4 w-4 mr-2" /> : <Edit className="h-4 w-4 mr-2" />}
            {editMode ? 'Save Changes' : 'Edit Layout'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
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
              <p className="text-xs text-muted-foreground">Booked</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <MapPin className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-reserved-stalls">{stats.reserved}</p>
              <p className="text-xs text-muted-foreground">Reserved</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Plus className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-available-stalls">{stats.available}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center">
              <X className="h-5 w-5 text-gray-500" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-blocked-stalls">{stats.blocked}</p>
              <p className="text-xs text-muted-foreground">Blocked</p>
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
                  <CardTitle>{category?.name || 'Floor Plan'}</CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" />
                    {category?.location || 'Market Venue'}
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
                    
                    <div className="absolute left-0 top-12 bottom-12 w-16 bg-stone-300 flex items-center justify-center">
                      <span className="text-stone-600 text-xs font-medium rotate-[-90deg] whitespace-nowrap">Retail Units</span>
                    </div>
                    
                    <div className="absolute right-0 top-12 bottom-12 w-16 bg-stone-300 flex items-center justify-center">
                      <span className="text-stone-600 text-xs font-medium rotate-90 whitespace-nowrap">Retail Units</span>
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
                                  getStallColor(stall.status),
                                  editMode && 'cursor-move'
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
                                  getStallColor(stall.status),
                                  editMode && 'cursor-move'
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
                                  getStallColor(stall.status),
                                  editMode && 'cursor-move'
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
                    
                    <div className="absolute top-[380px] left-1/2 -translate-x-1/2 flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                      <span className="text-stone-500 text-xs ml-2">Seating Area</span>
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                      <div className="w-3 h-3 rounded-full bg-stone-400" />
                    </div>
                  </div>
                ) : (
                  <div className="bg-muted/30 rounded-xl p-8 border-2 border-dashed min-w-[600px]">
                    <div className="text-center mb-2 text-lg font-semibold text-foreground">
                      {category?.name || 'Market'} - Floor Plan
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
                                stall.size === 'large' && 'col-span-2',
                                editMode && 'cursor-move'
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
                    
                    <div className="text-center mt-6 text-sm text-muted-foreground uppercase tracking-wider font-medium border-t pt-4">
                      Seating Area
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Legend</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-green-500" />
                <span className="text-sm">Booked</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-amber-400" />
                <span className="text-sm">Reserved</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-blue-100 border-2 border-dashed border-blue-300" />
                <span className="text-sm">Available</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded bg-gray-200" />
                <span className="text-sm">Blocked</span>
              </div>
              <div className="border-t pt-3 mt-3 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Zap className="h-4 w-4" />
                  <span>Power Available</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Droplets className="h-4 w-4" />
                  <span>Water Access</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" onClick={handleAddStall} disabled={createStallMutation.isPending} data-testid="button-add-stall">
                <Plus className="h-4 w-4 mr-2" />
                {createStallMutation.isPending ? 'Adding...' : 'Add New Stall'}
              </Button>
              <Button variant="outline" className="w-full justify-start" data-testid="button-bulk-assign">
                <Users className="h-4 w-4 mr-2" />
                Bulk Assign Traders
              </Button>
              <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" data-testid="button-clear-all">
                <Trash2 className="h-4 w-4 mr-2" />
                Clear All Assignments
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stall {selectedStall?.number}</DialogTitle>
          </DialogHeader>
          {selectedStall && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Status</label>
                  <Select value={editedStatus} onValueChange={setEditedStatus}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="booked">Booked</SelectItem>
                      <SelectItem value="reserved">Reserved</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Size</label>
                  <Select value={editedSize} onValueChange={setEditedSize}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small (2m x 2m)</SelectItem>
                      <SelectItem value="medium">Medium (3m x 2m)</SelectItem>
                      <SelectItem value="large">Large (4m x 3m)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-muted-foreground">Assigned Trader</label>
                <Select value={editedTrader} onValueChange={setEditedTrader}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select a trader" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {traders.map(trader => (
                      <SelectItem key={trader.id} value={trader.businessName}>{trader.businessName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Amenities</label>
                <div className="flex gap-2">
                  <Badge 
                    variant={selectedStall.amenities.includes('power') ? 'default' : 'outline'} 
                    className="cursor-pointer"
                    onClick={() => {
                      const hasAmenity = selectedStall.amenities.includes('power');
                      const newAmenities = hasAmenity 
                        ? selectedStall.amenities.filter(a => a !== 'power')
                        : [...selectedStall.amenities, 'power'];
                      setSelectedStall({ ...selectedStall, amenities: newAmenities });
                    }}
                    data-testid="badge-toggle-power"
                  >
                    <Zap className="h-3 w-3 mr-1" /> Power
                  </Badge>
                  <Badge 
                    variant={selectedStall.amenities.includes('water') ? 'default' : 'outline'} 
                    className="cursor-pointer"
                    onClick={() => {
                      const hasAmenity = selectedStall.amenities.includes('water');
                      const newAmenities = hasAmenity 
                        ? selectedStall.amenities.filter(a => a !== 'water')
                        : [...selectedStall.amenities, 'water'];
                      setSelectedStall({ ...selectedStall, amenities: newAmenities });
                    }}
                    data-testid="badge-toggle-water"
                  >
                    <Droplets className="h-3 w-3 mr-1" /> Water
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="flex justify-between sm:justify-between">
            <Button 
              variant="destructive" 
              onClick={() => selectedStall && deleteStallMutation.mutate(selectedStall.id)}
              disabled={deleteStallMutation.isPending}
              data-testid="button-delete-stall"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {deleteStallMutation.isPending ? 'Deleting...' : 'Delete Stall'}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveStall} disabled={updateStallMutation.isPending} data-testid="button-save-stall">
                {updateStallMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}