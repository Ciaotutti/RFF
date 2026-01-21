import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Download,
  ExternalLink,
  Users,
  Loader2,
  Calendar,
  MapPin
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { Trader, Market, TraderMarketInvitation } from "@shared/schema";

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  const [trader, setTrader] = useState<Trader | null>(null);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [invitations, setInvitations] = useState<TraderMarketInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingMarket, setTogglingMarket] = useState<string | null>(null);
  
  const traderId = params?.id;

  useEffect(() => {
    if (traderId) {
      fetchData();
    }
  }, [traderId]);

  const fetchData = async () => {
    try {
      const [traderRes, marketsRes, invitationsRes] = await Promise.all([
        fetch(`/api/traders/${traderId}`),
        fetch('/api/markets'),
        fetch(`/api/invitations/trader/${traderId}`)
      ]);
      
      if (traderRes.ok) {
        const traderData = await traderRes.json();
        setTrader(traderData);
      }
      if (marketsRes.ok) {
        const marketsData = await marketsRes.json();
        setMarkets(marketsData);
      }
      if (invitationsRes.ok) {
        const invitationsData = await invitationsRes.json();
        setInvitations(invitationsData);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const isMarketAssigned = (marketId: string) => {
    return invitations.some(inv => inv.marketId === marketId);
  };

  const toggleMarketAccess = async (market: Market) => {
    if (!traderId) return;
    
    setTogglingMarket(market.id);
    const isCurrentlyAssigned = isMarketAssigned(market.id);
    
    try {
      if (isCurrentlyAssigned) {
        const res = await fetch(`/api/invitations/trader/${traderId}/market/${market.id}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setInvitations(prev => prev.filter(inv => inv.marketId !== market.id));
          toast({
            title: "Market Access Removed",
            description: `${trader?.businessName} can no longer request spots at ${market.name}.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to remove access:', error);
          throw new Error(error.error || 'Failed to remove access');
        }
      } else {
        const res = await fetch('/api/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId: traderId,
            marketId: market.id
          })
        });
        if (res.ok) {
          const newInvitation = await res.json();
          setInvitations(prev => [...prev, newInvitation]);
          toast({
            title: "Market Access Granted",
            description: `${trader?.businessName} can now request spots at ${market.name}.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to grant access:', error);
          throw new Error(error.error || 'Failed to grant access');
        }
      }
    } catch (error) {
      console.error('Failed to toggle market access:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update market access. Please try again.",
      });
    } finally {
      setTogglingMarket(null);
    }
  };

  const handleApprove = (docType: string) => {
    toast({
      title: "Document Approved",
      description: `${docType} has been approved.`,
    });
  };

  const handleReject = (docType: string) => {
    toast({
      variant: "destructive",
      title: "Document Rejected",
      description: `${docType} has been rejected. Notification sent to trader.`,
    });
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

  if (!trader) {
    return (
      <OrganiserLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Trader not found.</p>
          <Link href="/organiser/traders">
            <Button variant="link">Return to Traders List</Button>
          </Link>
        </div>
      </OrganiserLayout>
    );
  }

  const assignedCount = invitations.length;

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/organiser/traders">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-serif font-bold">{trader.businessName}</h1>
              <Badge>{trader.status}</Badge>
            </div>
          </div>
          <Button variant="outline">
            <Mail className="mr-2 h-4 w-4" /> Message Trader
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Contact Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 bg-muted p-1.5 rounded">
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Contact Person</p>
                    <p className="text-sm text-muted-foreground">{trader.contactName}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 bg-muted p-1.5 rounded">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Email</p>
                    <a href={`mailto:${trader.email}`} className="text-sm text-primary hover:underline">{trader.email}</a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 bg-muted p-1.5 rounded">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Phone</p>
                    <p className="text-sm text-muted-foreground">{trader.phone || 'Not provided'}</p>
                  </div>
                </div>
                <Separator />
                <div>
                   <p className="text-sm font-medium mb-2">Category</p>
                   <Badge variant="secondary">{trader.category}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground italic">
                  No notes added for this trader.
                </p>
                <Button variant="link" className="px-0 mt-2 h-auto text-xs">Add Note</Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Tabs defaultValue="markets">
              <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
                <TabsTrigger 
                  value="markets" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-markets"
                >
                  Market Access
                  {assignedCount > 0 && (
                    <Badge variant="secondary" className="ml-2">{assignedCount}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger 
                  value="documents" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-documents"
                >
                  Documents & Compliance
                </TabsTrigger>
                <TabsTrigger 
                  value="bookings" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                  data-testid="tab-bookings"
                >
                  Booking History
                </TabsTrigger>
              </TabsList>

              <TabsContent value="markets" className="space-y-4 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Manage Market Access
                    </CardTitle>
                    <CardDescription>
                      Toggle markets on or off to control which events this trader can request spots for. 
                      When enabled, the trader will see the market in their schedule and can submit booking requests.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {markets.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No markets available. Create markets first from the Events page.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {markets.map((market) => {
                          const isAssigned = isMarketAssigned(market.id);
                          const isToggling = togglingMarket === market.id;
                          
                          return (
                            <div 
                              key={market.id} 
                              className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                                isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                              }`}
                              data-testid={`market-row-${market.id}`}
                            >
                              <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                                  isAssigned ? 'bg-green-100' : 'bg-muted'
                                }`}>
                                  <Calendar className={`h-5 w-5 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                                </div>
                                <div>
                                  <h4 className="font-medium">{market.name}</h4>
                                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <MapPin className="h-3 w-3" />
                                      {market.location}
                                    </span>
                                    <span>{market.date}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                {isAssigned && (
                                  <Badge className="bg-green-100 text-green-700 border-green-200">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Assigned
                                  </Badge>
                                )}
                                <Switch
                                  checked={isAssigned}
                                  onCheckedChange={() => toggleMarketAccess(market)}
                                  disabled={isToggling}
                                  data-testid={`toggle-market-${market.id}`}
                                />
                                {isToggling && (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="documents" className="space-y-6 mt-6">
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="h-5 w-5" /> Public Liability Insurance
                      </CardTitle>
                      <Badge className="bg-amber-500">Pending Upload</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">No document uploaded yet.</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <AlertTriangle className="h-5 w-5" /> Risk Assessment (RAMS)
                      </CardTitle>
                      <Badge className="bg-amber-500">Pending Upload</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">No document uploaded yet.</p>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bookings" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Bookings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-4">No booking history yet.</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </OrganiserLayout>
  );
}
