import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  MapPin, 
  Clock, 
  ArrowRight, 
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  LayoutGrid,
  XCircle,
  Radio,
  FileText,
  ExternalLink
} from "lucide-react";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";
import type { Market } from "@shared/schema";
import { Mail, UserCheck, UserX } from "lucide-react";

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

const MarketCard = ({ market }: { market: MarketWithCategory }) => {
  const isLive = market.status === 'live';
  const isCompleted = market.status === 'completed';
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
                  href={market.categoryDetails.marketManualUrl}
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
                  href={market.categoryDetails.codeOfConductUrl}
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
             {isLive ? (
               <Link href={`/market/${market.id}`}>
                 <Button className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700">
                   Check-in Staff <ArrowRight className="ml-2 h-4 w-4" />
                 </Button>
               </Link>
             ) : !isCompleted ? (
               <Link href={`/market/${market.id}`}>
                  <Button variant="outline" className="w-full md:w-auto">
                    Confirm Logistics
                  </Button>
               </Link>
             ) : (
               <Button variant="ghost" className="w-full md:w-auto text-muted-foreground" disabled>
                 View Summary
               </Button>
             )}
             <Link href={`/market/${market.id}/stall-map`}>
               <Button variant="outline" className="w-full md:w-auto" data-testid={`button-stall-map-${market.id}`}>
                 <LayoutGrid className="mr-2 h-4 w-4" />
                 View Details
               </Button>
             </Link>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default function Schedule() {
  const [markets, setMarkets] = useState<MarketWithCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [traderId, setTraderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  useEffect(() => {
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
      fetchTraderMarkets();
    }
  }, [traderId]);

  const fetchTraderMarkets = async () => {
    if (!traderId) return;
    try {
      const response = await fetch(`/api/markets/trader/${traderId}/relevant`);
      if (response.ok) {
        const data = await response.json();
        setMarkets(data);
      }
    } catch (error) {
      console.error("Error fetching trader markets:", error);
    } finally {
      setIsLoading(false);
    }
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

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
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

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
              <TabsTrigger value="upcoming">Upcoming & Live</TabsTrigger>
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
    </Layout>
  );
}
