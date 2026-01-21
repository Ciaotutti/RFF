import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Loader2
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import type { Trader } from "@shared/schema";

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  const [trader, setTrader] = useState<Trader | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const traderId = params?.id;

  useEffect(() => {
    if (traderId) {
      fetchTrader();
    }
  }, [traderId]);

  const fetchTrader = async () => {
    try {
      const res = await fetch(`/api/traders/${traderId}`);
      if (res.ok) {
        const data = await res.json();
        setTrader(data);
      }
    } catch (error) {
      console.error('Failed to fetch trader:', error);
    } finally {
      setIsLoading(false);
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
            <Tabs defaultValue="documents">
              <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
                <TabsTrigger 
                  value="documents" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                >
                  Documents & Compliance
                </TabsTrigger>
                <TabsTrigger 
                  value="bookings" 
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3"
                >
                  Booking History
                </TabsTrigger>
              </TabsList>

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
