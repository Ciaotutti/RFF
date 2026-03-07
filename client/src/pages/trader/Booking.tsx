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
  Loader2,
  ArrowLeft,
  Mail,
  X,
  Check
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { Market, TraderMarketInvitation, TraderInterestRequest } from "@shared/schema";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Inbox, ClipboardCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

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

interface InvitationWithMarket extends TraderMarketInvitation {
  market?: Market;
}

export default function Booking() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [markets, setMarkets] = useState<Market[]>([]);
  const [allMarkets, setAllMarkets] = useState<Market[]>([]);
  const [invitations, setInvitations] = useState<InvitationWithMarket[]>([]);
  const [interestRequests, setInterestRequests] = useState<TraderInterestRequest[]>([]);
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [selectedStall, setSelectedStall] = useState<Stall | null>(null);
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [interestDialogOpen, setInterestDialogOpen] = useState(false);
  const [interestMessage, setInterestMessage] = useState('');
  const [marketForInterest, setMarketForInterest] = useState<Market | null>(null);
  const [respondingToId, setRespondingToId] = useState<string | null>(null);
  const [submittingInterest, setSubmittingInterest] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [acceptedInvitation, setAcceptedInvitation] = useState<InvitationWithMarket | null>(null);
  const [productsToSell, setProductsToSell] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [staffCount, setStaffCount] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submittingDetails, setSubmittingDetails] = useState(false);
  const [detailsActionTaken, setDetailsActionTaken] = useState(false);

  const traderId = user?.entityId || null;

  useEffect(() => {
    if (traderId) {
      fetchMarkets();
      fetchInvitations();
      fetchAllMarkets();
      fetchInterestRequests();
    } else if (user) {
      setIsLoading(false);
    }
  }, [traderId, user]);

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
      toast({ variant: "destructive", title: "Error", description: "Failed to load markets. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllMarkets = async () => {
    try {
      const res = await fetch('/api/markets');
      if (res.ok) {
        const data = await res.json();
        setAllMarkets(data);
      }
    } catch (error) {
      console.error('Failed to fetch all markets:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load markets. Please try again." });
    }
  };

  const fetchInvitations = async () => {
    if (!traderId) return;
    try {
      const res = await fetch(`/api/invitations/trader/${traderId}`);
      if (res.ok) {
        const data: TraderMarketInvitation[] = await res.json();
        setInvitations(data);
      }
    } catch (error) {
      console.error('Failed to fetch invitations:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load invitations. Please try again." });
    }
  };

  const fetchInterestRequests = async () => {
    if (!traderId) return;
    try {
      const res = await fetch(`/api/interest-requests/trader/${traderId}`);
      if (res.ok) {
        const data: TraderInterestRequest[] = await res.json();
        setInterestRequests(data);
      }
    } catch (error) {
      console.error('Failed to fetch interest requests:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load interest requests. Please try again." });
    }
  };

  const handleOpenInterestDialog = (market: Market) => {
    setMarketForInterest(market);
    setInterestMessage('');
    setInterestDialogOpen(true);
  };

  const handleRegisterInterest = async () => {
    if (!traderId || !marketForInterest) return;
    
    setSubmittingInterest(true);
    try {
      const res = await fetch('/api/interest-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId,
          marketId: marketForInterest.id,
          traderMessage: interestMessage || null
        })
      });
      
      if (res.ok) {
        toast({
          title: 'Interest Registered',
          description: `Your interest in ${marketForInterest.name} has been sent to the organiser.`,
        });
        setInterestDialogOpen(false);
        setMarketForInterest(null);
        setInterestMessage('');
        fetchInterestRequests();
      } else {
        const error = await res.json();
        toast({
          title: 'Cannot Register Interest',
          description: error.error || 'Failed to register interest.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Failed to register interest:', error);
      toast({
        title: 'Error',
        description: 'Failed to register interest. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setSubmittingInterest(false);
    }
  };

  const getInterestRequestForMarket = (marketId: string): TraderInterestRequest | undefined => {
    return interestRequests.find(r => r.marketId === marketId);
  };

  const handleRespondToInvite = async (invitationId: string, response: 'accepted' | 'declined') => {
    setRespondingToId(invitationId);
    try {
      const res = await fetch(`/api/invitations/${invitationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: response })
      });
      if (res.ok) {
        if (response === 'accepted') {
          const invitation = invitations.find(i => i.id === invitationId);
          const market = invitation ? allMarkets.find(m => m.id === invitation.marketId) : undefined;
          setAcceptedInvitation(invitation ? { ...invitation, market } : null);
          setProductsToSell('');
          setArrivalTime('');
          setStaffCount('');
          setSpecialRequests('');
          setDetailsDialogOpen(true);
        } else {
          toast({
            title: 'Invitation Declined',
            description: 'The invitation has been declined.',
          });
        }
        fetchInvitations();
        fetchMarkets();
      }
    } catch (error) {
      console.error('Failed to respond to invitation:', error);
      toast({
        title: 'Error',
        description: 'Failed to respond to invitation. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setRespondingToId(null);
    }
  };

  const handleSubmitDetails = async () => {
    if (!acceptedInvitation) return;
    
    setSubmittingDetails(true);
    try {
      const res = await fetch(`/api/invitations/${acceptedInvitation.id}/details`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productsToSell: productsToSell.trim() || undefined,
          arrivalTime: arrivalTime.trim() || undefined,
          staffCount: staffCount ? parseInt(staffCount) : undefined,
          specialRequests: specialRequests.trim() || undefined
        })
      });
      
      if (res.ok) {
        toast({
          title: 'Details Submitted',
          description: 'Your market details have been saved. You\'re all set!',
        });
        setDetailsActionTaken(true);
        setDetailsDialogOpen(false);
        setAcceptedInvitation(null);
        fetchInvitations();
      } else {
        toast({
          title: 'Error',
          description: 'Failed to submit details. Please try again.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Failed to submit details:', error);
      toast({
        title: 'Error',
        description: 'Failed to submit details. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setSubmittingDetails(false);
    }
  };

  const handleDetailsDialogClose = (open: boolean) => {
    if (!open) {
      if (!detailsActionTaken) {
        toast({
          title: 'Invitation Accepted',
          description: 'You can add your market details later from your bookings.',
        });
      }
      setDetailsDialogOpen(false);
      setAcceptedInvitation(null);
      setDetailsActionTaken(false);
    }
  };

  const handleSkipDetails = () => {
    setDetailsActionTaken(true);
    toast({
      title: 'Invitation Accepted',
      description: 'You can add your market details later from your bookings.',
    });
    setDetailsDialogOpen(false);
    setAcceptedInvitation(null);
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

  const getMarketForInvitation = (invitation: TraderMarketInvitation): Market | undefined => {
    return allMarkets.find(m => m.id === invitation.marketId);
  };

  const pendingInvitations = invitations.filter(i => i.status === 'pending');

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (selectedMarket) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" aria-label="Go back" onClick={() => setSelectedMarket(null)} data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-serif font-bold text-foreground">{selectedMarket.name}</h1>
              <p className="text-muted-foreground mt-1">Market Details</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Market Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Location</p>
                    <p className="font-medium">{selectedMarket.location}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <CalendarIcon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-medium">{selectedMarket.date}</p>
                  </div>
                </div>
                {selectedMarket.startTime && selectedMarket.endTime && (
                  <div className="flex items-center gap-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Trading Hours</p>
                      <p className="font-medium">{selectedMarket.startTime} - {selectedMarket.endTime}</p>
                    </div>
                  </div>
                )}
                {selectedMarket.capacity && (
                  <div className="flex items-center gap-3">
                    <LayoutGrid className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Capacity</p>
                      <p className="font-medium">{selectedMarket.capacity}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Stall Booking</CardTitle>
                <CardDescription>
                  Stall bookings are managed by the organiser via invitation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <p className="font-medium text-blue-900">How Stall Booking Works</p>
                      <p className="text-sm text-blue-700 mt-1">
                        The organiser will send you an invitation when a stall is available for you at this market. 
                        Check the "Invites" tab to view and respond to any pending invitations.
                      </p>
                    </div>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setSelectedMarket(null)}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Markets
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Stall Booking</h1>
          <p className="text-muted-foreground mt-1">Browse available markets and manage your bookings</p>
        </div>
      </div>

      <Tabs defaultValue="invites" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="invites" data-testid="tab-invites" className="relative">
            Invites
            {pendingInvitations.length > 0 && (
              <Badge className="ml-2 bg-primary text-primary-foreground h-5 w-5 p-0 flex items-center justify-center text-xs">
                {pendingInvitations.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="browse" data-testid="tab-browse">Browse Markets</TabsTrigger>
          <TabsTrigger value="bookings" data-testid="tab-bookings">My Bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="invites">
          {invitations.length === 0 ? (
            <Card className="p-8 text-center">
              <Mail className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground">No invitations yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                When an organiser invites you to a market, it will appear here
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {invitations.map((invitation) => {
                const market = getMarketForInvitation(invitation);
                const isPending = invitation.status === 'pending';
                const isResponding = respondingToId === invitation.id;
                
                return (
                  <Card key={invitation.id} className={cn(
                    "overflow-hidden",
                    isPending && "border-primary/50"
                  )} data-testid={`invitation-${invitation.id}`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            {market ? (
                              <Link href={`/market/${market.id}`}>
                                <h3 className="font-semibold text-lg hover:text-primary hover:underline cursor-pointer">
                                  {market.name}
                                </h3>
                              </Link>
                            ) : (
                              <h3 className="font-semibold text-lg">Unknown Market</h3>
                            )}
                            <Badge className={cn(
                              invitation.status === 'pending' && "bg-amber-100 text-amber-700 border-amber-200",
                              invitation.status === 'accepted' && "bg-green-100 text-green-700 border-green-200",
                              invitation.status === 'declined' && "bg-red-100 text-red-700 border-red-200"
                            )}>
                              {invitation.status}
                            </Badge>
                          </div>
                          {market && (
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {market.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <CalendarIcon className="h-4 w-4" />
                                {market.date}
                              </span>
                            </div>
                          )}
                          {invitation.stallNumber && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Assigned stall: <span className="font-medium">{invitation.stallNumber}</span>
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-2">
                            Invited on {new Date(invitation.invitedAt).toLocaleDateString()}
                          </p>
                        </div>
                        
                        {isPending ? (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRespondToInvite(invitation.id, 'declined')}
                              disabled={isResponding}
                              data-testid={`button-decline-${invitation.id}`}
                            >
                              {isResponding ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <X className="mr-1 h-4 w-4" />
                                  Decline
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleRespondToInvite(invitation.id, 'accepted')}
                              disabled={isResponding}
                              data-testid={`button-accept-${invitation.id}`}
                            >
                              {isResponding ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <Check className="mr-1 h-4 w-4" />
                                  Accept
                                </>
                              )}
                            </Button>
                          </div>
                        ) : invitation.status === 'accepted' && market && (
                          <Link href={`/market/${market.id}`}>
                            <Button size="sm" variant="outline" data-testid={`button-view-details-${invitation.id}`}>
                              <LayoutGrid className="mr-1 h-4 w-4" />
                              View Details
                            </Button>
                          </Link>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="browse">
          {markets.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No markets available for booking.</p>
              <p className="text-sm text-muted-foreground mt-2">Check back later or contact the organiser.</p>
            </Card>
          ) : (
            <div className="grid gap-6">
              {markets.map((market) => {
                const existingRequest = getInterestRequestForMarket(market.id);
                const hasInvite = invitations.some(i => i.marketId === market.id);
                
                return (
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
                        <div className="flex flex-col gap-1 items-end">
                          {existingRequest ? (
                            <Badge className={cn(
                              existingRequest.status === 'pending' && "bg-amber-100 text-amber-700 border-amber-200",
                              existingRequest.status === 'accepted' && "bg-green-100 text-green-700 border-green-200",
                              existingRequest.status === 'rejected' && "bg-red-100 text-red-700 border-red-200"
                            )}>
                              Interest: {existingRequest.status}
                            </Badge>
                          ) : hasInvite ? (
                            <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                              Invited
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              Available
                            </Badge>
                          )}
                        </div>
                      </div>
                      {existingRequest && existingRequest.organiserResponse && (
                        <div className={cn(
                          "mt-3 p-3 rounded-lg text-sm",
                          existingRequest.status === 'accepted' && "bg-green-50 border border-green-200",
                          existingRequest.status === 'rejected' && "bg-red-50 border border-red-200"
                        )}>
                          <p className="font-medium mb-1">Organiser Response:</p>
                          <p>{existingRequest.organiserResponse}</p>
                          {existingRequest.assignedStallNumber && (
                            <p className="mt-1 font-medium">Assigned Stall: {existingRequest.assignedStallNumber}</p>
                          )}
                        </div>
                      )}
                    </CardHeader>
                    <CardFooter className="bg-muted/30 border-t flex justify-between gap-2">
                      {!existingRequest && !hasInvite && (
                        <Button 
                          variant="outline" 
                          onClick={() => handleOpenInterestDialog(market)} 
                          data-testid={`button-register-interest-${market.id}`}
                        >
                          <Inbox className="mr-2 h-4 w-4" />
                          Register Interest
                        </Button>
                      )}
                      {existingRequest?.status === 'pending' && (
                        <Badge variant="outline" className="text-amber-600 border-amber-300">
                          <Clock className="mr-1 h-3 w-3" />
                          Awaiting Response
                        </Badge>
                      )}
                      <Button className="ml-auto" onClick={() => setSelectedMarket(market)} data-testid={`button-view-stalls-${market.id}`}>
                        View Market Details <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="bookings">
          {myBookings.length === 0 ? (
            <Card className="p-8 text-center">
              <LayoutGrid className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground">No bookings yet</p>
              <p className="text-sm text-muted-foreground mt-1">Accept an invitation to book your stall</p>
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

      <Dialog open={interestDialogOpen} onOpenChange={setInterestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register Interest</DialogTitle>
            <DialogDescription>
              Let the organiser know you're interested in trading at {marketForInterest?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{marketForInterest?.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                <span>{marketForInterest?.date}</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="interest-message">Message (optional)</Label>
              <Textarea
                id="interest-message"
                placeholder="Tell the organiser why you'd like to trade at this market..."
                value={interestMessage}
                onChange={(e) => setInterestMessage(e.target.value)}
                rows={3}
                data-testid="input-interest-message"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInterestDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleRegisterInterest} 
              disabled={submittingInterest}
              data-testid="button-submit-interest"
            >
              {submittingInterest ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Inbox className="mr-2 h-4 w-4" />
              )}
              Register Interest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailsDialogOpen} onOpenChange={handleDetailsDialogClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-green-600" />
              Invitation Accepted!
            </DialogTitle>
            <DialogDescription>
              Please tell us a bit more about what you're planning for {acceptedInvitation?.market?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {acceptedInvitation && (
              <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="font-medium">You're confirmed for stall {acceptedInvitation.stallNumber}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <CalendarIcon className="h-3 w-3" />
                    {acceptedInvitation.market?.date}
                  </span>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="products-to-sell">What products will you be selling?</Label>
              <Textarea
                id="products-to-sell"
                placeholder="e.g., Fresh pasta, artisan sauces, homemade pesto..."
                value={productsToSell}
                onChange={(e) => setProductsToSell(e.target.value)}
                rows={2}
                data-testid="input-products-to-sell"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="arrival-time">Planned arrival time</Label>
                <Input
                  id="arrival-time"
                  placeholder="e.g., 7:00 AM"
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  data-testid="input-arrival-time"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="staff-count">Number of staff</Label>
                <Input
                  id="staff-count"
                  type="number"
                  min="1"
                  placeholder="e.g., 2"
                  value={staffCount}
                  onChange={(e) => setStaffCount(e.target.value)}
                  data-testid="input-staff-count"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="special-requests">Any special requirements or notes?</Label>
              <Textarea
                id="special-requests"
                placeholder="e.g., Need extra power, bringing a food truck, dietary allergy signage..."
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                rows={2}
                data-testid="input-special-requests"
              />
            </div>
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={handleSkipDetails}>
              Skip for now
            </Button>
            <Button 
              onClick={handleSubmitDetails} 
              disabled={submittingDetails}
              data-testid="button-submit-details"
            >
              {submittingDetails ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-2 h-4 w-4" />
              )}
              Submit Details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
