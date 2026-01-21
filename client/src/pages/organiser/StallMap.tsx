import OrganiserLayout from "@/components/OrganiserLayout";
import { useState } from "react";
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
import type { MarketCategory } from "@shared/schema";

interface Stall {
  id: string;
  number: string;
  size: 'small' | 'medium' | 'large';
  trader: string | null;
  category: string | null;
  status: 'available' | 'booked' | 'reserved' | 'blocked';
  amenities: string[];
  position: { x: number; y: number };
  width: number;
  height: number;
}

interface FloorPlan {
  id: string;
  name: string;
  venue: string;
  rows: number;
  cols: number;
  stalls: Stall[];
}

const mockFloorPlan: FloorPlan = {
  id: 'kx-main',
  name: "King's Cross Main Layout",
  venue: "King's Cross Square",
  rows: 6,
  cols: 8,
  stalls: [
    { id: 's1', number: 'A1', size: 'large', trader: 'The Artisan Baker', category: 'Bakery', status: 'booked', amenities: ['power', 'water'], position: { x: 0, y: 0 }, width: 2, height: 1 },
    { id: 's2', number: 'A2', size: 'medium', trader: 'Spice Route Curry', category: 'Hot Food', status: 'booked', amenities: ['power'], position: { x: 2, y: 0 }, width: 1, height: 1 },
    { id: 's3', number: 'A3', size: 'medium', trader: "Mama's Dumplings", category: 'Hot Food', status: 'booked', amenities: ['power'], position: { x: 3, y: 0 }, width: 1, height: 1 },
    { id: 's4', number: 'A4', size: 'small', trader: null, category: null, status: 'available', amenities: ['power'], position: { x: 4, y: 0 }, width: 1, height: 1 },
    { id: 's5', number: 'A5', size: 'small', trader: null, category: null, status: 'available', amenities: ['power'], position: { x: 5, y: 0 }, width: 1, height: 1 },
    { id: 's6', number: 'B1', size: 'large', trader: 'Cheesy Does It', category: 'Hot Food', status: 'booked', amenities: ['power', 'water'], position: { x: 0, y: 1 }, width: 2, height: 1 },
    { id: 's7', number: 'B2', size: 'medium', trader: 'Organic Greens', category: 'Produce', status: 'reserved', amenities: ['power'], position: { x: 2, y: 1 }, width: 1, height: 1 },
    { id: 's8', number: 'B3', size: 'small', trader: 'Crafty Candles', category: 'Crafts', status: 'booked', amenities: [], position: { x: 3, y: 1 }, width: 1, height: 1 },
    { id: 's9', number: 'B4', size: 'small', trader: null, category: null, status: 'blocked', amenities: [], position: { x: 4, y: 1 }, width: 1, height: 1 },
    { id: 's10', number: 'B5', size: 'small', trader: null, category: null, status: 'available', amenities: ['power'], position: { x: 5, y: 1 }, width: 1, height: 1 },
    { id: 's11', number: 'C1', size: 'medium', trader: 'The Vegan Vibe', category: 'Hot Food', status: 'booked', amenities: ['power'], position: { x: 0, y: 2 }, width: 1, height: 1 },
    { id: 's12', number: 'C2', size: 'medium', trader: 'Retro Records', category: 'Retail', status: 'reserved', amenities: [], position: { x: 1, y: 2 }, width: 1, height: 1 },
    { id: 's13', number: 'C3', size: 'small', trader: null, category: null, status: 'available', amenities: ['power'], position: { x: 2, y: 2 }, width: 1, height: 1 },
    { id: 's14', number: 'C4', size: 'small', trader: null, category: null, status: 'available', amenities: ['power'], position: { x: 3, y: 2 }, width: 1, height: 1 },
    { id: 's15', number: 'C5', size: 'large', trader: 'Silver & Stone', category: 'Jewellery', status: 'booked', amenities: ['power'], position: { x: 4, y: 2 }, width: 2, height: 1 },
  ]
};

const traders = [
  { id: 't-123', name: 'The Artisan Baker' },
  { id: 't-124', name: 'Spice Route Curry' },
  { id: 't-125', name: 'Organic Greens' },
  { id: 't-126', name: 'Cheesy Does It' },
  { id: 't-127', name: "Mama's Dumplings" },
  { id: 't-128', name: 'Crafty Candles' },
];

export default function StallMap() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [floorPlan, setFloorPlan] = useState<FloorPlan>(mockFloorPlan);
  const [selectedStall, setSelectedStall] = useState<Stall | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: category, isLoading: categoryLoading, isError: categoryError } = useQuery<MarketCategory>({
    queryKey: ['category', categoryId],
    queryFn: async () => {
      const response = await fetch(`/api/categories/${categoryId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch category');
      }
      return response.json();
    },
    enabled: !!categoryId,
    retry: 1,
  });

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
    total: floorPlan.stalls.length,
    booked: floorPlan.stalls.filter(s => s.status === 'booked').length,
    reserved: floorPlan.stalls.filter(s => s.status === 'reserved').length,
    available: floorPlan.stalls.filter(s => s.status === 'available').length,
    blocked: floorPlan.stalls.filter(s => s.status === 'blocked').length,
  };

  const handleStallClick = (stall: Stall) => {
    setSelectedStall(stall);
    setDialogOpen(true);
  };

  const getStallColor = (status: Stall['status']) => {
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
                  <CardTitle>{floorPlan.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1 mt-1">
                    <MapPin className="h-3 w-3" />
                    {floorPlan.venue}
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
                className="bg-muted/30 rounded-xl p-8 border-2 border-dashed min-w-[600px] transition-transform origin-top-left"
                style={{ transform: `scale(${zoom})` }}
              >
                <div className="text-center mb-6 text-sm text-muted-foreground uppercase tracking-wider font-medium border-b pb-4">
                  Main Entrance
                </div>
                
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(6, minmax(80px, 1fr))' }}>
                  {floorPlan.stalls.map((stall) => (
                    <Tooltip key={stall.id}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => handleStallClick(stall)}
                          className={cn(
                            "rounded-lg p-3 transition-all flex flex-col items-center justify-center text-xs font-medium min-h-[80px]",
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
                          {stall.trader && (
                            <span className="text-[10px] opacity-80 truncate max-w-full mt-0.5">
                              {stall.trader}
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
                        <p className="font-semibold">{stall.number} - {stall.size}</p>
                        {stall.trader && <p>{stall.trader}</p>}
                        <p className="text-xs capitalize">{stall.status}</p>
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
                
                <div className="text-center mt-6 text-sm text-muted-foreground uppercase tracking-wider font-medium border-t pt-4">
                  Food Court / Seating Area
                </div>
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
              <Button variant="outline" className="w-full justify-start" data-testid="button-add-stall">
                <Plus className="h-4 w-4 mr-2" />
                Add New Stall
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
                  <Select defaultValue={selectedStall.status}>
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
                  <Select defaultValue={selectedStall.size}>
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
                <Select defaultValue={selectedStall.trader || ''}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select a trader" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {traders.map(trader => (
                      <SelectItem key={trader.id} value={trader.name}>{trader.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Amenities</label>
                <div className="flex gap-2">
                  <Badge variant={selectedStall.amenities.includes('power') ? 'default' : 'outline'} className="cursor-pointer">
                    <Zap className="h-3 w-3 mr-1" /> Power
                  </Badge>
                  <Badge variant={selectedStall.amenities.includes('water') ? 'default' : 'outline'} className="cursor-pointer">
                    <Droplets className="h-3 w-3 mr-1" /> Water
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setDialogOpen(false)} data-testid="button-save-stall">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}