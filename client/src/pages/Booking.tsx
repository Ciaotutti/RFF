import Layout from "@/components/Layout";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MapPin, 
  Calendar as CalendarIcon, 
  Clock,
  Users,
  CheckCircle2,
  Zap,
  Droplets,
  Info,
  ChevronRight,
  LayoutGrid,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Market } from "@shared/schema";

interface Stall {
  id: string;
  number: string;
  size: 'small' | 'medium' | 'large';
  price: number;
  amenities: string[];
  status: 'available' | 'booked' | 'reserved' | 'unavailable';
  position: { row: number; col: number };
}

interface Booking {
  id: string;
  marketName: string;
  stallNumber: string;
  date: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  price: number;
}

export default function Booking() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [selectedStall, setSelectedStall] = useState<Stall | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [traderId, setTraderId] = useState<string | null>(null);

  useEffect(() => {
    // TODO: Replace with actual authenticated user ID when auth is implemented
    // For demo purposes, fetch the first trader from the database
    const fetchDemoTrader = async () => {
      try {
        const res = await fetch('/api/traders');
        if (res.ok) {
          const traders = await res.json();
          if (traders.length > 0) {
            setTraderId(traders[0].id);
          } else {
            setIsLoading(false);
          }
        } else {
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Error fetching demo trader:", error);
        setIsLoading(false);
      }
    };
    fetchDemoTrader();
  }, []);

  useEffect(() => {
    if (traderId) {
      fetchMarkets();
    }
  }, [traderId]);

  const fetchMarkets = async () => {
    if (!traderId) return;
    try {
      const res = await fetch(`/api/markets/trader/${traderId}`);
      if (res.ok) {
        const data = await res.json();
        setMarkets(data);
      }
    } catch (error) {
      console.error('Failed to fetch markets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStallClick = (stall: Stall) => {
    if (stall.status === 'available') {
      setSelectedStall(stall);
      setBookingDialogOpen(true);
    }
  };

  const getSizeLabel = (size: 'small' | 'medium' | 'large') => {
    switch (size) {
      case 'small': return '2m x 2m';
      case 'medium': return '3m x 2m';
      case 'large': return '4m x 3m';
    }
  };

  const getStallColor = (status: Stall['status']) => {
    switch (status) {
      case 'available': return 'bg-green-100 hover:bg-green-200 border-green-300 cursor-pointer';
      case 'booked': return 'bg-red-100 border-red-200 cursor-not-allowed';
      case 'reserved': return 'bg-amber-100 border-amber-200 cursor-not-allowed';
      case 'unavailable': return 'bg-gray-100 border-gray-200 cursor-not-allowed';
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Stall Booking</h1>
          <p className="text-muted-foreground mt-1">Browse available markets and book your stall</p>
        </div>
      </div>

      <Tabs defaultValue="browse" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="browse" data-testid="tab-browse">Browse Markets</TabsTrigger>
          <TabsTrigger value="bookings" data-testid="tab-bookings">My Bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="browse">
          {markets.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No markets available for booking.</p>
              <p className="text-sm text-muted-foreground mt-2">Check back later or contact the organiser.</p>
            </Card>
          ) : (
            <div className="grid gap-6">
              {markets.map((market) => (
                <Card key={market.id} className="overflow-hidden hover:shadow-lg transition-shadow" data-testid={`market-card-${market.id}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-xl">{market.name}</CardTitle>
                        <CardDescription className="flex items-center gap-4 mt-2">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {market.location}
                          </span>
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="h-4 w-4" />
                            {market.date}
                          </span>
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        Available
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardFooter className="bg-muted/30 border-t">
                    <Button className="ml-auto" onClick={() => setSelectedMarket(market)} data-testid={`button-view-stalls-${market.id}`}>
                      View Available Stalls <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="bookings">
          {myBookings.length === 0 ? (
            <Card className="p-8 text-center">
              <LayoutGrid className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground">No bookings yet</p>
              <p className="text-sm text-muted-foreground mt-1">Browse available markets to make your first booking</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {myBookings.map((booking) => (
                <Card key={booking.id} data-testid={`booking-${booking.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{booking.marketName}</h3>
                        <p className="text-sm text-muted-foreground">
                          Stall {booking.stallNumber} - {booking.date}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className={cn(
                          booking.status === 'confirmed' && "bg-green-100 text-green-700",
                          booking.status === 'pending' && "bg-amber-100 text-amber-700",
                          booking.status === 'cancelled' && "bg-red-100 text-red-700"
                        )}>
                          {booking.status}
                        </Badge>
                        <p className="text-sm font-medium mt-1">£{booking.price}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Stall Booking</DialogTitle>
            <DialogDescription>
              Review your stall selection before confirming
            </DialogDescription>
          </DialogHeader>
          {selectedStall && (
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Stall Number</span>
                  <span className="font-medium">{selectedStall.number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Size</span>
                  <span className="font-medium">{getSizeLabel(selectedStall.size)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amenities</span>
                  <div className="flex gap-2">
                    {selectedStall.amenities.includes('power') && (
                      <Badge variant="outline" className="gap-1">
                        <Zap className="h-3 w-3" /> Power
                      </Badge>
                    )}
                    {selectedStall.amenities.includes('water') && (
                      <Badge variant="outline" className="gap-1">
                        <Droplets className="h-3 w-3" /> Water
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="font-medium">Total</span>
                  <span className="font-bold text-lg">£{selectedStall.price}</span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setBookingDialogOpen(false)} data-testid="button-confirm-booking">
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Confirm Booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
