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
  MapPin,
  CalendarDays,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  ShieldX
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { Trader, MarketCategory, TraderCategoryAccess } from "@shared/schema";

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  const [trader, setTrader] = useState<Trader | null>(null);
  const [categories, setCategories] = useState<MarketCategory[]>([]);
  const [categoryAccess, setCategoryAccess] = useState<TraderCategoryAccess[]>([]);
  const [marketsAttended, setMarketsAttended] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingCategory, setTogglingCategory] = useState<string | null>(null);
  
  const traderId = params?.id;

  useEffect(() => {
    if (traderId) {
      fetchData();
    }
  }, [traderId]);

  const fetchData = async () => {
    try {
      const [traderRes, categoriesRes, accessRes, checkInsRes] = await Promise.all([
        fetch(`/api/traders/${traderId}`),
        fetch('/api/market-categories'),
        fetch(`/api/category-access/trader/${traderId}`),
        fetch(`/api/traders/${traderId}/check-ins`)
      ]);
      
      if (traderRes.ok) {
        const traderData = await traderRes.json();
        setTrader(traderData);
      }
      if (categoriesRes.ok) {
        const categoriesData = await categoriesRes.json();
        setCategories(categoriesData);
      }
      if (accessRes.ok) {
        const accessData = await accessRes.json();
        setCategoryAccess(accessData);
      }
      if (checkInsRes.ok) {
        const checkInsData = await checkInsRes.json();
        const attended = checkInsData.filter((c: { status: string }) => c.status === 'checked-in').length;
        setMarketsAttended(attended);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const isCategoryAssigned = (categoryId: string) => {
    return categoryAccess.some(access => access.categoryId === categoryId);
  };

  const toggleCategoryAccess = async (category: MarketCategory) => {
    if (!traderId) return;
    
    setTogglingCategory(category.id);
    const isCurrentlyAssigned = isCategoryAssigned(category.id);
    
    try {
      if (isCurrentlyAssigned) {
        const res = await fetch(`/api/category-access/trader/${traderId}/category/${category.id}`, {
          method: 'DELETE'
        });
        if (res.ok) {
          setCategoryAccess(prev => prev.filter(access => access.categoryId !== category.id));
          toast({
            title: "Market Access Removed",
            description: `${trader?.businessName} can no longer request spots at ${category.name}.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to remove access:', error);
          throw new Error(error.error || 'Failed to remove access');
        }
      } else {
        const res = await fetch('/api/category-access', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            traderId: traderId,
            categoryId: category.id
          })
        });
        if (res.ok) {
          const newAccess = await res.json();
          setCategoryAccess(prev => [...prev, newAccess]);
          toast({
            title: "Market Access Granted",
            description: `${trader?.businessName} can now request spots at ${category.name} events.`,
          });
        } else {
          const error = await res.json();
          console.error('Failed to grant access:', error);
          throw new Error(error.error || 'Failed to grant access');
        }
      }
    } catch (error) {
      console.error('Failed to toggle category access:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update market access. Please try again.",
      });
    } finally {
      setTogglingCategory(null);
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

  const assignedCount = categoryAccess.length;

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
                <CardTitle>Contact Details & Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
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
                        <a href={`mailto:${trader.email}`} className="text-sm text-primary hover:underline break-all">{trader.email}</a>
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
                    <div className="flex items-start gap-3">
                      <div className="mt-1 bg-muted p-1.5 rounded">
                        <Badge variant="secondary" className="h-6 w-6 flex items-center justify-center p-0 text-xs">{trader.category.charAt(0)}</Badge>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Category</p>
                        <p className="text-sm text-muted-foreground">{trader.category}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4 border-l pl-6">
                    <div className="flex items-start gap-3" data-testid="stat-date-joined">
                      <div className="mt-1 bg-muted p-1.5 rounded">
                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Date Joined</p>
                        <p className="text-sm text-muted-foreground">
                          {trader.createdAt ? new Date(trader.createdAt).toLocaleDateString('en-GB', { 
                            day: 'numeric', 
                            month: 'short', 
                            year: 'numeric' 
                          }) : 'Unknown'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3" data-testid="stat-markets-attended">
                      <div className="mt-1 bg-muted p-1.5 rounded">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Markets Attended</p>
                        <p className="text-sm text-muted-foreground">{marketsAttended}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3" data-testid="stat-compliance">
                      <div className="mt-1 bg-muted p-1.5 rounded">
                        {trader.pli && trader.rams ? (
                          <ShieldCheck className="h-4 w-4 text-green-600" />
                        ) : trader.pli || trader.rams ? (
                          <ShieldAlert className="h-4 w-4 text-amber-600" />
                        ) : (
                          <ShieldX className="h-4 w-4 text-red-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">Compliance</p>
                        <p className="text-sm">
                          {trader.pli && trader.rams ? (
                            <span className="text-green-600">Fully Compliant</span>
                          ) : trader.pli || trader.rams ? (
                            <span className="text-amber-600">Partially Compliant</span>
                          ) : (
                            <span className="text-red-600">Not Compliant</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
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
                      <MapPin className="h-5 w-5" />
                      Manage Market Access
                    </CardTitle>
                    <CardDescription>
                      Toggle market venues on or off to control which events this trader can request spots for. 
                      When enabled, the trader will see all upcoming events at that venue and can submit booking requests.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {categories.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No market venues configured yet.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {categories.map((category) => {
                          const isAssigned = isCategoryAssigned(category.id);
                          const isToggling = togglingCategory === category.id;
                          
                          return (
                            <div 
                              key={category.id} 
                              className={`flex items-center justify-between p-4 rounded-lg border transition-colors ${
                                isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'
                              }`}
                              data-testid={`category-row-${category.id}`}
                            >
                              <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                                  isAssigned ? 'bg-green-100' : 'bg-muted'
                                }`}>
                                  <MapPin className={`h-5 w-5 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                                </div>
                                <div>
                                  <h4 className="font-medium">{category.name}</h4>
                                  {category.location && (
                                    <p className="text-sm text-muted-foreground">{category.location}</p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                {isAssigned && (
                                  <Badge className="bg-green-100 text-green-700 border-green-200">
                                    <CheckCircle2 className="h-3 w-3 mr-1" />
                                    Access Granted
                                  </Badge>
                                )}
                                <Switch
                                  checked={isAssigned}
                                  onCheckedChange={() => toggleCategoryAccess(category)}
                                  disabled={isToggling}
                                  data-testid={`toggle-category-${category.id}`}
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
