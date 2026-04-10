import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  MapPin, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  XCircle,
  Radio,
  FileText,
  ExternalLink,
  Send,
  Star,
  AlertCircle
} from "lucide-react";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import type { Market, TraderInterestRequest, CalendarEvent } from "@shared/schema";
import { Mail, UserCheck, UserX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MarketWithCategory extends Market {
  categoryDetails?: {
    marketManualUrl: string | null;
    marketManualFileName: string | null;
    codeOfConductUrl: string | null;
    codeOfConductFileName: string | null;
  } | null;
  invitationStatus?: string;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'live':
      return (
        <Badge className="bg-emerald-600 hover:bg-emerald-700 animate-pulse shadow-sm flex items-center gap-1">
          <Radio className="h-3 w-3" /> Live
        </Badge>
      );
    case 'completed':
      return (
        <Badge variant="secondary" className="flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" /> Completed
        </Badge>
      );
    case 'cancelled':
      return (
        <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="h-3 w-3" /> Cancelled
        </Badge>
      );
    case 'upcoming':
    default:
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <Calendar className="h-3 w-3" /> Upcoming
        </Badge>
      );
  }
};

const getInvitationBadge = (invitationStatus: string) => {
  switch (invitationStatus) {
    case 'accepted':
      return (
        <Badge className="bg-blue-600 hover:bg-blue-700 flex items-center gap-1" data-testid="badge-invitation-accepted">
          <UserCheck className="h-3 w-3" /> Attending
        </Badge>
      );
    case 'pending':
      return (
        <Badge variant="outline" className="border-amber-500 text-amber-600 flex items-center gap-1" data-testid="badge-invitation-pending">
          <Mail className="h-3 w-3" /> Invited
        </Badge>
      );
    case 'declined':
      return (
        <Badge variant="outline" className="border-gray-400 text-gray-500 flex items-center gap-1" data-testid="badge-invitation-declined">
          <UserX className="h-3 w-3" /> Declined
        </Badge>
      );
    default:
      return null;
  }
};

const getInterestBadge = (status: string) => {
  switch (status) {
    case 'accepted':
      return (
        <Badge className="bg-green-100 text-green-800 flex items-center gap-1" data-testid="badge-interest-accepted">
          <CheckCircle2 className="h-3 w-3" /> Interest Accepted
        </Badge>
      );
    case 'pending':
      return (
        <Badge variant="outline" className="border-amber-500 text-amber-600 flex items-center gap-1" data-testid="badge-interest-pending">
          <Clock className="h-3 w-3" /> Interest Pending
        </Badge>
      );
    case 'rejected':
      return (
        <Badge variant="outline" className="border-red-400 text-red-500 flex items-center gap-1" data-testid="badge-interest-rejected">
          <XCircle className="h-3 w-3" /> Interest Declined
        </Badge>
      );
    default:
      return null;
  }
};

const MarketCard = ({ market }: { market: MarketWithCategory }) => {
  const isLive = market.status === 'live';
  const isCancelled = market.status === 'cancelled';
  const isPending = market.invitationStatus === 'pending';
  const isDeclined = market.invitationStatus === 'declined';
  const hasDocuments = market.categoryDetails?.marketManualUrl || market.categoryDetails?.codeOfConductUrl;

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-md ${isLive ? 'border-emerald-500 border-2' : ''} ${isCancelled ? 'opacity-60' : ''} ${isPending ? 'border-amber-400 border' : ''} ${isDeclined ? 'opacity-50' : ''}`}>
      <div className="flex flex-col md:flex-row">
        <div className={`
          p-6 flex flex-col items-center justify-center min-w-[120px]
          ${isLive ? 'bg-emerald-50 text-emerald-700' : isCancelled ? 'bg-red-50 text-red-700' : isPending ? 'bg-amber-50 text-amber-700' : 'bg-muted/30 text-muted-foreground'}
        `}>
          <span className="text-3xl font-bold">{format(parseISO(market.date), 'dd')}</span>
          <span className="text-sm font-medium uppercase tracking-wider">{format(parseISO(market.date), 'MMM')}</span>
          <span className="text-xs opacity-75 mt-1">{format(parseISO(market.date), 'yyyy')}</span>
          
          {isLive && (
            <Badge className="mt-3 bg-emerald-600 hover:bg-emerald-700 animate-pulse shadow-sm">
              LIVE NOW
            </Badge>
          )}
        </div>

        <div className="flex-1 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 mb-2">
              <h3 className="text-xl font-bold text-foreground">{market.name}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                {market.invitationStatus && getInvitationBadge(market.invitationStatus)}
                {getStatusBadge(market.status)}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {market.location}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                {market.startTime} - {market.endTime}
              </div>
            </div>
          </div>

          {hasDocuments && (
            <div className="flex flex-wrap gap-2">
              {market.categoryDetails?.marketManualUrl && (
                <a
                  href={`${market.categoryDetails.marketManualUrl}?view=true`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`link-schedule-manual-${market.id}`}
                >
                  <Badge variant="outline" className="gap-1 cursor-pointer hover:bg-muted/60 py-1.5">
                    <FileText className="h-3 w-3" /> Market Manual
                    <ExternalLink className="h-3 w-3" />
                  </Badge>
                </a>
              )}
              {market.categoryDetails?.codeOfConductUrl && (
                <a
                  href={`${market.categoryDetails.codeOfConductUrl}?view=true`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`link-schedule-conduct-${market.id}`}
                >
                  <Badge variant="outline" className="gap-1 cursor-pointer hover:bg-muted/60 py-1.5">
                    <FileText className="h-3 w-3" /> Code of Conduct
                    <ExternalLink className="h-3 w-3" />
                  </Badge>
                </a>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 flex-wrap">
             <Link href={`/market/${market.id}`}>
               <Button variant="outline" className="w-full md:w-auto" data-testid={`button-view-details-${market.id}`}>
                 View Details <ArrowRight className="ml-2 h-4 w-4" />
               </Button>
             </Link>
          </div>
        </div>
      </div>
    </Card>
  );
};

const AvailableMarketCard = ({ 
  market, 
  interestRequest,
  onRequestInterest 
}: { 
  market: Market; 
  interestRequest?: TraderInterestRequest;
  onRequestInterest: (market: Market) => void;
}) => {
  const isCancelled = market.status === 'cancelled';

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-md border-blue-200 ${isCancelled ? 'opacity-60' : ''}`} data-testid={`available-market-${market.id}`}>
      <div className="flex flex-col md:flex-row">
        <div className="p-6 flex flex-col items-center justify-center min-w-[120px] bg-blue-50 text-blue-700">
          <span className="text-3xl font-bold">{format(parseISO(market.date), 'dd')}</span>
          <span className="text-sm font-medium uppercase tracking-wider">{format(parseISO(market.date), 'MMM')}</span>
          <span className="text-xs opacity-75 mt-1">{format(parseISO(market.date), 'yyyy')}</span>
        </div>

        <div className="flex-1 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 mb-2">
              <h3 className="text-xl font-bold text-foreground">{market.name}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                {interestRequest ? (
                  getInterestBadge(interestRequest.status)
                ) : (
                  <Badge variant="outline" className="border-blue-400 text-blue-600 flex items-center gap-1" data-testid={`badge-available-${market.id}`}>
                    <Star className="h-3 w-3" /> Available
                  </Badge>
                )}
                {getStatusBadge(market.status)}
              </div>
            </div>
            
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {market.location}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                {market.startTime} - {market.endTime}
              </div>
            </div>

            {interestRequest?.organiserResponse && interestRequest.status !== 'pending' && (
              <div className={`mt-3 rounded-lg p-3 text-sm ${
                interestRequest.status === 'accepted' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                <p className="font-medium mb-1">
                  {interestRequest.status === 'accepted' ? 'Acceptance note:' : 'Response:'}
                </p>
                <p>{interestRequest.organiserResponse}</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2 flex-wrap">
            <Link href={`/market/${market.id}`}>
              <Button variant="outline" className="w-full md:w-auto" data-testid={`button-view-available-${market.id}`}>
                View Details <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            {(!interestRequest || interestRequest.status === 'rejected') && market.status !== 'cancelled' && market.status !== 'completed' && (
              <Button 
                onClick={() => onRequestInterest(market)}
                className="w-full md:w-auto"
                data-testid={`button-request-interest-${market.id}`}
              >
                <Send className="mr-2 h-4 w-4" /> {interestRequest?.status === 'rejected' ? 'Re-request Interest' : 'Request Interest'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default function Schedule() {
  const { toast } = useToast();
  const [markets, setMarkets] = useState<MarketWithCategory[]>([]);
  const [availableMarkets, setAvailableMarkets] = useState<Market[]>([]);
  const [interestRequests, setInterestRequests] = useState<TraderInterestRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [traderId, setTraderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [interestDialogOpen, setInterestDialogOpen] = useState(false);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [interestMessage, setInterestMessage] = useState("");
  const [submittingInterest, setSubmittingInterest] = useState(false);
  const [calendarEvents, setCalendarEvents] = useState<(CalendarEvent & { occurrenceDate?: string })[]>([]);
  const [selectedCalEvent, setSelectedCalEvent] = useState<(CalendarEvent & { occurrenceDate?: string }) | null>(null);

  const { user } = useAuth();

  useEffect(() => {
    if (user?.entityId && user?.role === 'trader') {
      setTraderId(user.entityId);
    } else if (user && user.role !== 'trader') {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (traderId) {
      fetchAllData();
    }
  }, [traderId]);

  const fetchAllData = async () => {
    if (!traderId) return;
    setIsLoading(true);
    try {
      const [marketsRes, availableRes, interestRes, calEventsRes] = await Promise.all([
        fetch(`/api/markets/trader/${traderId}/relevant`),
        fetch(`/api/markets/trader/${traderId}/available`),
        fetch(`/api/interest-requests/trader/${traderId}`),
        fetch('/api/calendar-events')
      ]);
      if (marketsRes.ok) setMarkets(await marketsRes.json());
      if (availableRes.ok) setAvailableMarkets(await availableRes.json());
      if (interestRes.ok) setInterestRequests(await interestRes.json());
      if (calEventsRes.ok) setCalendarEvents(await calEventsRes.json());
    } catch (error) {
      console.error("Error fetching trader data:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load markets. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestInterest = (market: Market) => {
    setSelectedMarket(market);
    setInterestMessage("");
    setInterestDialogOpen(true);
  };

  const submitInterestRequest = async () => {
    if (!selectedMarket || !traderId) return;
    setSubmittingInterest(true);
    try {
      const res = await fetch('/api/interest-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId,
          marketId: selectedMarket.id,
          status: 'pending',
          traderMessage: interestMessage.trim() || undefined
        })
      });
      if (res.ok) {
        toast({ title: "Interest Submitted", description: `Your interest in ${selectedMarket.name} has been sent to the organiser.` });
        setInterestDialogOpen(false);
        setSelectedMarket(null);
        fetchAllData();
      } else {
        const error = await res.json();
        toast({ variant: "destructive", title: "Error", description: error.error || "Failed to submit interest request." });
      }
    } catch (error) {
      console.error("Error submitting interest:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to submit interest request." });
    } finally {
      setSubmittingInterest(false);
    }
  };

  const getInterestForMarket = (marketId: string) => {
    return interestRequests.find(r => r.marketId === marketId);
  };

  const getMarketName = (marketId: string): string => {
    const fromInvited = markets.find(m => m.id === marketId);
    if (fromInvited) return fromInvited.name;
    const fromAvailable = availableMarkets.find(m => m.id === marketId);
    if (fromAvailable) return fromAvailable.name;
    return marketId;
  };

  const sortedMarkets = [...markets].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const filteredMarkets = sortedMarkets.filter(market => {
    if (statusFilter === "all") return true;
    if (statusFilter === "invited") return market.invitationStatus === "pending";
    if (statusFilter === "attending") return market.invitationStatus === "accepted";
    if (statusFilter === "declined") return market.invitationStatus === "declined";
    return market.status === statusFilter;
  });

  const upcomingMarkets = filteredMarkets.filter(market => 
    market.status === 'upcoming' || market.status === 'live'
  );

  const pastMarkets = filteredMarkets.filter(market => 
    market.status === 'completed' || market.status === 'cancelled'
  ).reverse();

  const marketsWithInterestRequests = interestRequests
    .filter(r => !availableMarkets.find(m => m.id === r.marketId))
    .filter(r => !markets.find(m => m.id === r.marketId));

  const upcomingAvailable = availableMarkets.filter(m => m.status === 'upcoming' || m.status === 'live');

  return (
    <Layout>
      <div className="space-y-8">
        <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon" aria-label="Go back">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-3xl font-serif font-bold text-foreground">Full Schedule</h1>
                <p className="text-muted-foreground mt-1">View your upcoming markets and past trading history.</p>
              </div>
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="filter-status">
                <SelectValue placeholder="Filter by status..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Markets</SelectItem>
                <SelectItem value="attending">Attending</SelectItem>
                <SelectItem value="invited">Invited</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
                <SelectItem value="live">Live</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="grid w-full max-w-lg grid-cols-3 mb-6">
              <TabsTrigger value="upcoming">Upcoming & Live</TabsTrigger>
              <TabsTrigger value="available" data-testid="tab-available">
                Available
                {upcomingAvailable.length > 0 && (
                  <Badge variant="secondary" className="ml-2">{upcomingAvailable.length}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="past">Past Events</TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming" className="space-y-4 animate-in fade-in-50">
              {upcomingMarkets.length > 0 ? (
                upcomingMarkets.map(market => (
                  <MarketCard key={market.id} market={market} />
                ))
              ) : (
                <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed">
                  <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="text-lg font-medium">No upcoming events</h3>
                  <p className="text-muted-foreground">You haven't been invited to any markets yet.</p>
                </div>
              )}

              {interestRequests.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-amber-500" />
                    Your Interest Requests
                  </h3>
                  <div className="space-y-3">
                    {interestRequests.map(request => (
                      <Card key={request.id} className="p-4" data-testid={`interest-status-${request.id}`}>
                        <div className="flex items-center justify-between gap-4 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="text-sm">
                              <Link href={`/market/${request.marketId}`}>
                                <span className="font-medium text-primary hover:underline cursor-pointer">{getMarketName(request.marketId)}</span>
                              </Link>
                            </div>
                            {request.traderMessage && (
                              <span className="text-xs text-muted-foreground">"{request.traderMessage}"</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {getInterestBadge(request.status)}
                            <span className="text-xs text-muted-foreground">
                              {new Date(request.createdAt).toLocaleDateString("en-GB")}
                            </span>
                          </div>
                        </div>
                        {request.organiserResponse && request.status !== 'pending' && (
                          <div className={`mt-2 rounded p-2 text-sm ${
                            request.status === 'accepted' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                          }`}>
                            {request.organiserResponse}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {calendarEvents.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-amber-500" />
                    Calendar Notes
                  </h3>
                  <div className="space-y-3">
                    {calendarEvents.map((event, idx) => (
                      <Card
                        key={`${event.id}-${event.occurrenceDate || idx}`}
                        className="p-4 border-l-4 border-l-amber-400 cursor-pointer hover:shadow-md transition-all"
                        onClick={() => setSelectedCalEvent(event)}
                        data-testid={`trader-cal-event-${event.id}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1">
                            <h4 className="font-medium">{event.title}</h4>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>
                                {event.startDate === event.endDate
                                  ? event.startDate
                                  : `${event.startDate} - ${event.endDate}`}
                              </span>
                            </div>
                            {event.description && (
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
                            )}
                          </div>
                          {event.recurrenceType !== 'none' && (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 capitalize shrink-0">
                              {event.recurrenceType === 'fortnightly' ? 'Fortnightly' : event.recurrenceType}
                            </Badge>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="available" className="space-y-4 animate-in fade-in-50">
              {upcomingAvailable.length > 0 ? (
                <>
                  <div className="bg-blue-50 border-l-4 border-blue-400 rounded-lg p-4 mb-4">
                    <p className="text-sm text-blue-700">
                      These markets are in categories you have access to. Submit an interest request to let the organiser know you'd like to attend.
                    </p>
                  </div>
                  {upcomingAvailable.map(market => (
                    <AvailableMarketCard 
                      key={market.id} 
                      market={market}
                      interestRequest={getInterestForMarket(market.id)}
                      onRequestInterest={handleRequestInterest}
                    />
                  ))}
                </>
              ) : (
                <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed">
                  <Star className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="text-lg font-medium">No available markets</h3>
                  <p className="text-muted-foreground">Markets you have category access to will appear here.</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="past" className="space-y-4 animate-in fade-in-50">
               {pastMarkets.length > 0 ? (
                pastMarkets.map(market => (
                  <MarketCard key={market.id} market={market} />
                ))
              ) : (
                <div className="text-center py-12 bg-muted/20 rounded-lg border border-dashed">
                  <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="text-lg font-medium">No past events</h3>
                  <p className="text-muted-foreground">Your trading history will appear here.</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>

      <Dialog open={!!selectedCalEvent} onOpenChange={(open) => { if (!open) setSelectedCalEvent(null); }}>
        <DialogContent className="max-w-md">
          {selectedCalEvent && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-amber-500" />
                  {selectedCalEvent.title}
                </DialogTitle>
                <DialogDescription>
                  {selectedCalEvent.startDate === selectedCalEvent.endDate
                    ? selectedCalEvent.startDate
                    : `${selectedCalEvent.startDate} - ${selectedCalEvent.endDate}`}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {selectedCalEvent.recurrenceType !== 'none' && (
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 capitalize">
                    Repeats {selectedCalEvent.recurrenceType === 'fortnightly' ? 'Fortnightly' : selectedCalEvent.recurrenceType}
                  </Badge>
                )}
                {selectedCalEvent.description && (
                  <div className="space-y-1">
                    <h4 className="text-sm font-medium">Details</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{selectedCalEvent.description}</p>
                  </div>
                )}
                {selectedCalEvent.recurrenceEndDate && (
                  <div className="text-sm text-muted-foreground">
                    Repeats until {selectedCalEvent.recurrenceEndDate}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedCalEvent(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={interestDialogOpen} onOpenChange={setInterestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Interest</DialogTitle>
            <DialogDescription>
              Let the organiser know you'd like to attend {selectedMarket?.name}. You can include an optional message.
            </DialogDescription>
          </DialogHeader>
          
          {selectedMarket && (
            <div className="space-y-4">
              <div className="bg-muted/50 p-3 rounded-lg">
                <p className="font-medium">{selectedMarket.name}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedMarket.location} &middot; {selectedMarket.date}
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="interest-message">Message (optional)</Label>
                <Textarea
                  id="interest-message"
                  placeholder="e.g. I'd love to attend with my food stall..."
                  value={interestMessage}
                  onChange={(e) => setInterestMessage(e.target.value)}
                  rows={3}
                  data-testid="input-interest-message"
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setInterestDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={submitInterestRequest}
              disabled={submittingInterest}
              data-testid="button-submit-interest"
            >
              {submittingInterest ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Submit Interest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
