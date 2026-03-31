import Layout from "@/components/Layout";
import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MapPin, 
  Calendar as CalendarIcon, 
  CheckCircle2,
  LayoutGrid,
  Loader2,
  Mail,
  X,
  Check,
  AlertCircle,
  Users
} from "lucide-react";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import type { Market, TraderMarketInvitation, TraderStaff } from "@shared/schema";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ClipboardCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface InvitationWithMarket extends TraderMarketInvitation {
  market?: Market;
}

interface StaffWithInduction extends TraderStaff {
  inductionStatus: string;
}

export default function Booking() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [allMarkets, setAllMarkets] = useState<Market[]>([]);
  const [invitations, setInvitations] = useState<InvitationWithMarket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [respondingToId, setRespondingToId] = useState<string | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [acceptedInvitation, setAcceptedInvitation] = useState<InvitationWithMarket | null>(null);
  const [productsToSell, setProductsToSell] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
  const [availableStaff, setAvailableStaff] = useState<StaffWithInduction[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submittingDetails, setSubmittingDetails] = useState(false);
  const [detailsActionTaken, setDetailsActionTaken] = useState(false);

  const traderId = user?.entityId || null;

  useEffect(() => {
    if (traderId) {
      fetchInvitations();
      fetchAllMarkets();
    } else if (user) {
      setIsLoading(false);
    }
  }, [traderId, user]);

  const fetchAllMarkets = async () => {
    try {
      const res = await fetch('/api/markets');
      if (res.ok) {
        const data = await res.json();
        setAllMarkets(data);
      }
    } catch (error) {
      console.error('Failed to fetch all markets:', error);
    } finally {
      setIsLoading(false);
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

  const fetchStaffForCategory = async (categoryId: string) => {
    if (!traderId) return;
    setLoadingStaff(true);
    try {
      const res = await fetch(`/api/traders/${traderId}/staff/with-inductions/${categoryId}`);
      if (res.ok) {
        const data: StaffWithInduction[] = await res.json();
        setAvailableStaff(data);
      } else {
        setAvailableStaff([]);
      }
    } catch (error) {
      console.error('Failed to fetch staff:', error);
      setAvailableStaff([]);
    } finally {
      setLoadingStaff(false);
    }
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
          setSelectedStaffIds([]);
          setSpecialRequests('');
          setDetailsDialogOpen(true);
          if (market?.categoryId) {
            fetchStaffForCategory(market.categoryId);
          } else {
            setAvailableStaff([]);
          }
        } else {
          toast({
            title: 'Invitation Declined',
            description: 'The invitation has been declined.',
          });
        }
        fetchInvitations();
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
          staffCount: selectedStaffIds.length || undefined,
          assignedStaffIds: selectedStaffIds.length > 0 ? selectedStaffIds : undefined,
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

  const toggleStaffSelection = (staffId: string) => {
    setSelectedStaffIds(prev =>
      prev.includes(staffId) ? prev.filter(id => id !== staffId) : [...prev, staffId]
    );
  };

  const getMarketForInvitation = (invitation: TraderMarketInvitation): Market | undefined => {
    return allMarkets.find(m => m.id === invitation.marketId);
  };

  const pendingInvitations = invitations.filter(i => i.status === 'pending');
  const acceptedInvitations = invitations.filter(i => i.status === 'accepted');
  const inductedStaff = availableStaff.filter(s => s.inductionStatus === 'completed');
  const nonInductedStaff = availableStaff.filter(s => s.inductionStatus !== 'completed');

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
          <p className="text-muted-foreground mt-1">Manage your market invitations and bookings</p>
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
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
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
                            Invited on {new Date(invitation.invitedAt).toLocaleDateString("en-GB")}
                          </p>
                        </div>
                        
                        {isPending ? (
                          <div className="flex flex-wrap gap-2">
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

        <TabsContent value="bookings">
          {acceptedInvitations.length === 0 ? (
            <Card className="p-8 text-center">
              <LayoutGrid className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground" data-testid="text-no-bookings">No bookings yet</p>
              <p className="text-sm text-muted-foreground mt-1">Accept an invitation to book your stall</p>
            </Card>
          ) : (
            <div className="space-y-4">
              {acceptedInvitations.map((invitation) => {
                const market = getMarketForInvitation(invitation);
                return (
                  <Card key={invitation.id} data-testid={`booking-${invitation.id}`}>
                    <CardContent className="p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-lg" data-testid={`text-booking-name-${invitation.id}`}>
                              {market?.name || 'Unknown Market'}
                            </h3>
                            <Badge className="bg-green-100 text-green-700 border-green-200" data-testid={`status-booking-${invitation.id}`}>
                              Confirmed
                            </Badge>
                          </div>
                          {market && (
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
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
                              Stall: <span className="font-medium">{invitation.stallNumber}</span>
                            </p>
                          )}
                          {invitation.assignedStaffIds && invitation.assignedStaffIds.length > 0 && (
                            <p className="text-sm text-muted-foreground mt-1">
                              <Users className="h-3 w-3 inline mr-1" />
                              {invitation.assignedStaffIds.length} staff assigned
                            </p>
                          )}
                        </div>
                        {market && (
                          <Link href={`/market/${market.id}`}>
                            <Button size="sm" variant="outline" data-testid={`button-view-booking-${invitation.id}`}>
                              View Market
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
      </Tabs>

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
              <Label>Staff attending</Label>
              {loadingStaff ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading staff...
                </div>
              ) : availableStaff.length === 0 ? (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-amber-800">No staff members found</p>
                      <p className="text-amber-700 mt-1">
                        Add your team members on the{' '}
                        <Link href="/staff-inductions" className="underline font-medium">Staff & Inductions</Link>{' '}
                        page and complete their inductions first.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {inductedStaff.length > 0 && (
                    <div className="space-y-1.5">
                      {inductedStaff.map(staff => (
                        <div
                          key={staff.id}
                          className={cn(
                            "flex items-center gap-3 p-2.5 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors",
                            selectedStaffIds.includes(staff.id) && "border-primary bg-primary/5"
                          )}
                          onClick={() => toggleStaffSelection(staff.id)}
                          data-testid={`staff-select-${staff.id}`}
                        >
                          <Checkbox checked={selectedStaffIds.includes(staff.id)} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{staff.name}</p>
                            {staff.role && (
                              <p className="text-xs text-muted-foreground">{staff.role}</p>
                            )}
                          </div>
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px]">
                            Inducted
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  {nonInductedStaff.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs text-muted-foreground font-medium pt-1">Not yet inducted:</p>
                      {nonInductedStaff.map(staff => (
                        <div
                          key={staff.id}
                          className="flex items-center gap-3 p-2.5 border rounded-lg opacity-50 cursor-not-allowed"
                          data-testid={`staff-disabled-${staff.id}`}
                        >
                          <Checkbox checked={false} disabled />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{staff.name}</p>
                            {staff.role && (
                              <p className="text-xs text-muted-foreground">{staff.role}</p>
                            )}
                          </div>
                          <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-300">
                            {staff.inductionStatus === 'in_progress' ? 'In Progress' : 'Not Started'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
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
