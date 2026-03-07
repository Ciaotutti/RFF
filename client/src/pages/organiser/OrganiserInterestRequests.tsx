import OrganiserLayout from "@/components/OrganiserLayout";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Inbox, 
  Loader2, 
  Check, 
  X, 
  MapPin, 
  Calendar,
  User,
  Building2,
  Clock,
  MessageSquare
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { cn } from "@/lib/utils";
import type { TraderInterestRequest, Trader, Market } from "@shared/schema";

interface InterestRequestWithDetails extends TraderInterestRequest {
  trader?: Trader;
  market?: Market;
}

export default function OrganiserInterestRequests() {
  const { toast } = useToast();
  const [allRequests, setAllRequests] = useState<InterestRequestWithDetails[]>([]);
  const [traders, setTraders] = useState<Trader[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<InterestRequestWithDetails | null>(null);
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [responseType, setResponseType] = useState<'accept' | 'reject'>('accept');
  const [stallNumber, setStallNumber] = useState('');
  const [responseMessage, setResponseMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [requestsRes, tradersRes, marketsRes] = await Promise.all([
        fetch('/api/interest-requests/all'),
        fetch('/api/traders'),
        fetch('/api/markets')
      ]);
      
      if (requestsRes.ok) {
        const requestsData = await requestsRes.json();
        setAllRequests(requestsData);
      }
      if (tradersRes.ok) {
        const tradersData = await tradersRes.json();
        setTraders(tradersData);
      }
      if (marketsRes.ok) {
        const marketsData = await marketsRes.json();
        setMarkets(marketsData);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load data. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshRequests = async () => {
    try {
      const res = await fetch('/api/interest-requests/all');
      if (res.ok) {
        const requestsData = await res.json();
        setAllRequests(requestsData);
      }
    } catch (error) {
      console.error('Failed to fetch requests:', error);
      toast({ variant: "destructive", title: "Error", description: "Failed to load requests. Please try again." });
    }
  };

  const pendingRequests = allRequests.filter(r => r.status === 'pending');
  const acceptedRequests = allRequests.filter(r => r.status === 'accepted');
  const rejectedRequests = allRequests.filter(r => r.status === 'rejected');
  
  const getFilteredRequests = () => {
    switch (activeTab) {
      case 'pending': return pendingRequests;
      case 'accepted': return acceptedRequests;
      case 'rejected': return rejectedRequests;
      default: return allRequests;
    }
  };

  const getTrader = (traderId: string): Trader | undefined => {
    return traders.find(t => t.id === traderId);
  };

  const getMarket = (marketId: string): Market | undefined => {
    return markets.find(m => m.id === marketId);
  };

  const handleOpenResponse = (request: InterestRequestWithDetails, type: 'accept' | 'reject') => {
    setSelectedRequest(request);
    setResponseType(type);
    setStallNumber('');
    setResponseMessage(type === 'accept' 
      ? 'We are pleased to offer you a stall at this market.' 
      : 'Unfortunately we are unable to accommodate your request at this time.'
    );
    setResponseDialogOpen(true);
  };

  const handleSubmitResponse = async () => {
    if (!selectedRequest) return;
    
    if (responseType === 'accept' && !stallNumber.trim()) {
      toast({
        title: 'Stall number required',
        description: 'Please enter a stall number to assign to this trader.',
        variant: 'destructive'
      });
      return;
    }
    
    setIsSubmitting(true);
    try {
      const endpoint = responseType === 'accept' 
        ? `/api/interest-requests/${selectedRequest.id}/accept`
        : `/api/interest-requests/${selectedRequest.id}/reject`;
      
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stallNumber: stallNumber.trim() || undefined,
          message: responseMessage.trim() || undefined
        })
      });
      
      if (res.ok) {
        toast({
          title: responseType === 'accept' ? 'Request Accepted' : 'Request Rejected',
          description: responseType === 'accept' 
            ? 'An invitation has been sent to the trader.'
            : 'The trader has been notified of your decision.'
        });
        setResponseDialogOpen(false);
        setSelectedRequest(null);
        refreshRequests();
      } else {
        const error = await res.json();
        toast({
          title: 'Error',
          description: error.error || 'Failed to respond to request.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Failed to respond:', error);
      toast({
        title: 'Error',
        description: 'Failed to respond to request. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <OrganiserLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </OrganiserLayout>
    );
  }

  const filteredRequests = getFilteredRequests();

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Interest Requests</h1>
            <p className="text-muted-foreground mt-1">Review and respond to trader interest in markets</p>
          </div>
          {pendingRequests.length > 0 && (
            <Badge variant="default" className="text-lg px-3 py-1">
              {pendingRequests.length} pending
            </Badge>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="sm:hidden">
            <Select value={activeTab} onValueChange={setActiveTab}>
              <SelectTrigger data-testid="select-tab-mobile" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending {pendingRequests.length > 0 ? `(${pendingRequests.length})` : ''}</SelectItem>
                <SelectItem value="accepted">Accepted {acceptedRequests.length > 0 ? `(${acceptedRequests.length})` : ''}</SelectItem>
                <SelectItem value="rejected">Rejected {rejectedRequests.length > 0 ? `(${rejectedRequests.length})` : ''}</SelectItem>
                <SelectItem value="all">All ({allRequests.length})</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <TabsList className="hidden sm:grid w-full grid-cols-4">
            <TabsTrigger value="pending" data-testid="tab-pending">
              Pending {pendingRequests.length > 0 && `(${pendingRequests.length})`}
            </TabsTrigger>
            <TabsTrigger value="accepted" data-testid="tab-accepted">
              Accepted {acceptedRequests.length > 0 && `(${acceptedRequests.length})`}
            </TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">
              Rejected {rejectedRequests.length > 0 && `(${rejectedRequests.length})`}
            </TabsTrigger>
            <TabsTrigger value="all" data-testid="tab-all">
              All ({allRequests.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {filteredRequests.length === 0 ? (
          <Card className="p-8 text-center">
            <Inbox className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="font-medium text-muted-foreground">
              {activeTab === 'pending' ? 'No pending interest requests' : 
               activeTab === 'accepted' ? 'No accepted requests' :
               activeTab === 'rejected' ? 'No rejected requests' :
               'No interest requests'}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {activeTab === 'pending' 
                ? 'When traders register interest in markets, requests will appear here'
                : 'Requests matching this filter will appear here'}
            </p>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredRequests.map((request) => {
              const trader = getTrader(request.traderId);
              const market = getMarket(request.marketId);
              
              return (
                <Card key={request.id} className="overflow-hidden" data-testid={`interest-request-${request.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Building2 className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-lg">
                                {trader?.businessName || 'Unknown Trader'}
                              </h3>
                              {request.status === 'accepted' && (
                                <Badge className="bg-green-100 text-green-800">Accepted</Badge>
                              )}
                              {request.status === 'rejected' && (
                                <Badge variant="destructive">Rejected</Badge>
                              )}
                              {request.status === 'pending' && (
                                <Badge variant="outline">Pending</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {trader?.category}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <MapPin className="h-4 w-4" />
                            <span className="font-medium text-foreground">{market?.name || 'Unknown Market'}</span>
                            - {market?.location}
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {market?.date}
                          </div>
                        </div>
                        
                        {request.traderMessage && (
                          <div className="bg-muted/50 rounded-lg p-3">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                              <MessageSquare className="h-4 w-4" />
                              Trader's message:
                            </div>
                            <p className="text-sm">{request.traderMessage}</p>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Requested {new Date(request.createdAt).toLocaleDateString()} at {new Date(request.createdAt).toLocaleTimeString()}
                          {request.respondedAt && (
                            <span className="ml-2">
                              • Responded {new Date(request.respondedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        
                        {request.organiserResponse && request.status !== 'pending' && (
                          <div className={cn(
                            "rounded-lg p-3 mt-2",
                            request.status === 'accepted' ? "bg-green-50" : "bg-red-50"
                          )}>
                            <p className="text-sm font-medium mb-1">
                              {request.status === 'accepted' ? 'Acceptance message:' : 'Rejection message:'}
                            </p>
                            <p className="text-sm">{request.organiserResponse}</p>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex flex-col gap-2 shrink-0">
                        <Link href={`/organiser/traders/${request.traderId}`}>
                          <Button variant="outline" size="sm" className="w-full">
                            <User className="mr-1 h-4 w-4" />
                            View Profile
                          </Button>
                        </Link>
                        {request.status === 'pending' && (
                          <>
                            <Button 
                              size="sm" 
                              onClick={() => handleOpenResponse(request, 'accept')}
                              data-testid={`button-accept-${request.id}`}
                            >
                              <Check className="mr-1 h-4 w-4" />
                              Accept
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleOpenResponse(request, 'reject')}
                              className="text-red-600 hover:text-red-700"
                              data-testid={`button-reject-${request.id}`}
                            >
                              <X className="mr-1 h-4 w-4" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={responseDialogOpen} onOpenChange={setResponseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {responseType === 'accept' ? 'Accept Interest Request' : 'Reject Interest Request'}
            </DialogTitle>
            <DialogDescription>
              {responseType === 'accept' 
                ? 'Accepting will create an invitation for the trader with the assigned stall.'
                : 'The trader will be notified that their request was not successful.'
              }
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-muted/50 p-3 rounded-lg">
                <p className="font-medium">{getTrader(selectedRequest.traderId)?.businessName}</p>
                <p className="text-sm text-muted-foreground">
                  {getMarket(selectedRequest.marketId)?.name} - {getMarket(selectedRequest.marketId)?.date}
                </p>
              </div>
              
              {responseType === 'accept' && (
                <div className="space-y-2">
                  <Label htmlFor="stall-number">Stall Number *</Label>
                  <Input
                    id="stall-number"
                    placeholder="e.g. A1, B12, 15"
                    value={stallNumber}
                    onChange={(e) => setStallNumber(e.target.value)}
                    data-testid="input-stall-number"
                  />
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="response-message">Message to Trader</Label>
                <Textarea
                  id="response-message"
                  value={responseMessage}
                  onChange={(e) => setResponseMessage(e.target.value)}
                  rows={3}
                  data-testid="input-response-message"
                />
              </div>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setResponseDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSubmitResponse}
              disabled={isSubmitting}
              className={responseType === 'reject' ? 'bg-red-600 hover:bg-red-700' : ''}
              data-testid="button-submit-response"
            >
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : responseType === 'accept' ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <X className="mr-2 h-4 w-4" />
              )}
              {responseType === 'accept' ? 'Accept & Send Invite' : 'Reject Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
