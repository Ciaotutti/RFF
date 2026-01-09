import Layout from "@/components/Layout";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MapPin, 
  Calendar as CalendarIcon, 
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  Zap,
  Droplets,
  Car,
  Info,
  ChevronRight,
  LayoutGrid
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Stall {
  id: string;
  number: string;
  size: 'small' | 'medium' | 'large';
  price: number;
  amenities: string[];
  status: 'available' | 'booked' | 'reserved' | 'unavailable';
  position: { row: number; col: number };
}

interface Market {
  id: string;
  name: string;
  location: string;
  date: string;
  time: string;
  stalls: Stall[];
  bookedCount: number;
  totalStalls: number;
}

const mockMarkets: Market[] = [
  {
    id: 'kx-sat',
    name: "King's Cross Saturday Market",
    location: "King's Cross Square, London",
    date: '2026-01-17',
    time: '10:00 - 18:00',
    bookedCount: 18,
    totalStalls: 24,
    stalls: Array.from({ length: 24 }, (_, i) => ({
      id: `stall-${i + 1}`,
      number: `${Math.floor(i / 6) + 1}${String.fromCharCode(65 + (i % 6))}`,
      size: i % 5 === 0 ? 'large' : i % 3 === 0 ? 'medium' : 'small',
      price: i % 5 === 0 ? 85 : i % 3 === 0 ? 65 : 45,
      amenities: i % 2 === 0 ? ['power', 'water'] : ['power'],
      status: i < 18 ? (i === 5 ? 'reserved' : 'booked') : 'available',
      position: { row: Math.floor(i / 6), col: i % 6 }
    }))
  },
  {
    id: 'canopy-sun',
    name: "Canopy Market Sunday",
    location: "West Handyside Canopy",
    date: '2026-01-18',
    time: '11:00 - 17:00',
    bookedCount: 12,
    totalStalls: 20,
    stalls: Array.from({ length: 20 }, (_, i) => ({
      id: `stall-c-${i + 1}`,
      number: `C${i + 1}`,
      size: 'medium',
      price: 55,
      amenities: ['power'],
      status: i < 12 ? 'booked' : 'available',
      position: { row: Math.floor(i / 5), col: i % 5 }
    }))
  },
];

interface Booking {
  id: string;
  marketName: string;
  stallNumber: string;
  date: string;
  status: 'confirmed' | 'pending' | 'cancelled';
  price: number;
}

const myBookings: Booking[] = [
  { id: 'b1', marketName: "King's Cross Saturday", stallNumber: '2B', date: '2026-01-10', status: 'confirmed', price: 65 },
  { id: 'b2', marketName: "Canopy Market Sunday", stallNumber: 'C8', date: '2026-01-11', status: 'confirmed', price: 55 },
  { id: 'b3', marketName: "Elephant Park", stallNumber: 'E3', date: '2026-01-24', status: 'pending', price: 45 },
];

export default function Booking() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [selectedStall, setSelectedStall] = useState<Stall | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);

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

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-3xl font-serif font-bold text-foreground">Stall Booking</h1>
        <p className="text-muted-foreground mt-1">Reserve your spot at upcoming markets</p>
      </div>

      <Tabs defaultValue="browse" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="browse" data-testid="tab-browse">Browse Markets</TabsTrigger>
          <TabsTrigger value="my-bookings" data-testid="tab-my-bookings">My Bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="browse" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Select Date</CardTitle>
                </CardHeader>
                <CardContent>
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={setSelectedDate}
                    className="rounded-md border"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">Available Markets</CardTitle>
                  <CardDescription>Markets on selected date</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {mockMarkets.map((market) => (
                    <button
                      key={market.id}
                      onClick={() => setSelectedMarket(market)}
                      className={cn(
                        "w-full p-4 rounded-lg border text-left transition-all",
                        selectedMarket?.id === market.id 
                          ? "border-primary bg-primary/5" 
                          : "hover:border-primary/50 hover:bg-muted/50"
                      )}
                      data-testid={`market-${market.id}`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-sm">{market.name}</h4>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="space-y-1 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {market.location}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {market.time}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <Badge variant="outline" className="text-xs">
                          {market.totalStalls - market.bookedCount} available
                        </Badge>
                        <span className="text-xs font-medium text-primary">From £45</span>
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              {selectedMarket ? (
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>{selectedMarket.name}</CardTitle>
                        <CardDescription className="flex items-center gap-4 mt-1">
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="h-4 w-4" />
                            {new Date(selectedMarket.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {selectedMarket.time}
                          </span>
                        </CardDescription>
                      </div>
                      <Badge className="bg-green-100 text-green-700">
                        {selectedMarket.totalStalls - selectedMarket.bookedCount} stalls available
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-4 flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-green-500" />
                        <span>Available</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-gray-300" />
                        <span>Booked</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-amber-400" />
                        <span>Reserved</span>
                      </div>
                    </div>

                    <div className="bg-muted/30 rounded-xl p-6 border-2 border-dashed">
                      <div className="text-center mb-4 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                        ← Main Entrance →
                      </div>
                      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
                        {selectedMarket.stalls.map((stall) => (
                          <button
                            key={stall.id}
                            onClick={() => handleStallClick(stall)}
                            disabled={stall.status !== 'available'}
                            className={cn(
                              "aspect-square rounded-lg flex flex-col items-center justify-center text-xs font-medium transition-all",
                              stall.status === 'available' && "bg-green-500 hover:bg-green-600 text-white cursor-pointer shadow-sm hover:shadow-md hover:scale-105",
                              stall.status === 'booked' && "bg-gray-200 text-gray-500 cursor-not-allowed",
                              stall.status === 'reserved' && "bg-amber-400 text-amber-900 cursor-not-allowed",
                              stall.status === 'unavailable' && "bg-gray-100 text-gray-400 cursor-not-allowed"
                            )}
                            data-testid={`stall-${stall.number}`}
                          >
                            <span className="font-bold">{stall.number}</span>
                            {stall.status === 'available' && (
                              <span className="text-[10px] opacity-80">£{stall.price}</span>
                            )}
                          </button>
                        ))}
                      </div>
                      <div className="text-center mt-4 text-xs text-muted-foreground uppercase tracking-wider font-medium">
                        ← Food Court →
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="h-full flex items-center justify-center min-h-[400px]">
                  <div className="text-center text-muted-foreground">
                    <LayoutGrid className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">Select a market to view stall layout</p>
                    <p className="text-sm">Choose from the available markets on the left</p>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="my-bookings" className="space-y-4">
          <div className="grid gap-4">
            {myBookings.map((booking) => (
              <Card key={booking.id} data-testid={`booking-${booking.id}`}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg",
                        booking.status === 'confirmed' ? "bg-green-100 text-green-700" :
                        booking.status === 'pending' ? "bg-amber-100 text-amber-700" :
                        "bg-red-100 text-red-700"
                      )}>
                        {booking.stallNumber}
                      </div>
                      <div>
                        <h3 className="font-semibold">{booking.marketName}</h3>
                        <p className="text-sm text-muted-foreground">
                          {new Date(booking.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className={cn(
                        booking.status === 'confirmed' && "bg-green-100 text-green-700",
                        booking.status === 'pending' && "bg-amber-100 text-amber-700",
                        booking.status === 'cancelled' && "bg-red-100 text-red-700"
                      )}>
                        {booking.status === 'confirmed' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </Badge>
                      <p className="text-lg font-bold mt-1">£{booking.price}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Stall {selectedStall?.number}</DialogTitle>
            <DialogDescription>
              {selectedMarket?.name} - {selectedMarket && new Date(selectedMarket.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            </DialogDescription>
          </DialogHeader>
          {selectedStall && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">Stall Size</p>
                  <p className="font-semibold">{getSizeLabel(selectedStall.size)}</p>
                </div>
                <div className="p-4 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground mb-1">Price</p>
                  <p className="font-semibold text-xl text-primary">£{selectedStall.price}</p>
                </div>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground mb-2">Amenities Included</p>
                <div className="flex gap-3">
                  {selectedStall.amenities.includes('power') && (
                    <Badge variant="outline" className="gap-1">
                      <Zap className="h-3 w-3" /> Power (13A)
                    </Badge>
                  )}
                  {selectedStall.amenities.includes('water') && (
                    <Badge variant="outline" className="gap-1">
                      <Droplets className="h-3 w-3" /> Water Access
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2 p-4 rounded-lg bg-blue-50 text-blue-700 text-sm">
                <Info className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p>Setup begins 2 hours before market opens. Please ensure your vehicle is off-site 30 minutes before opening.</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBookingDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setBookingDialogOpen(false)} data-testid="button-confirm-booking">
              Confirm Booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}