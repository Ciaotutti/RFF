import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { mockTraders } from "@/lib/mockData";
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  FileText, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Download,
  ExternalLink,
  History,
  Users
} from "lucide-react";
import { Link, useRoute } from "wouter";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function OrganiserTraderDetail() {
  const [match, params] = useRoute("/organiser/traders/:id");
  const { toast } = useToast();
  
  const traderId = params?.id;
  const trader = mockTraders.find(t => t.id === traderId) || mockTraders[0];

  const handleApprove = (docType: string) => {
    toast({
      title: "Document Approved",
      description: `${docType} for ${trader.businessName} has been approved.`,
    });
  };

  const handleReject = (docType: string) => {
    toast({
      variant: "destructive",
      title: "Document Rejected",
      description: `${docType} has been rejected. Notification sent to trader.`,
    });
  };

  const getMarketCount = (id: string) => {
    const counts: {[key: string]: number} = {
      't-123': 45, 't-124': 12, 't-125': 0, 't-126': 8, 't-127': 22, 't-128': 15, 't-129': 0, 't-130': 30, 't-131': 5
    };
    return counts[id] || 0;
  };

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
          {/* Left Column - Profile */}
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
                    <p className="text-sm text-muted-foreground">{trader.phone}</p>
                  </div>
                </div>
                <Separator />
                <div>
                   <p className="text-sm font-medium mb-2">Category</p>
                   <Badge variant="secondary">{trader.category}</Badge>
                </div>
                <Separator />
                <div>
                   <p className="text-sm font-medium mb-2">Market History</p>
                   <div className="flex items-center gap-2">
                     <span className="text-2xl font-bold">{getMarketCount(trader.id)}</span>
                     <span className="text-sm text-muted-foreground">markets attended</span>
                   </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Market Access</CardTitle>
              </CardHeader>
              <CardContent>
                 {trader.markets && trader.markets.includes("all") ? (
                   <div className="flex items-center gap-2 text-emerald-600 font-medium">
                     <CheckCircle2 className="h-4 w-4" /> Approved for all markets
                   </div>
                 ) : (
                   <div className="flex flex-wrap gap-2">
                     {trader.markets?.map(m => (
                       <Badge key={m} variant="outline" className="text-sm py-1">{m}</Badge>
                     ))}
                     {!trader.markets && <p className="text-sm text-muted-foreground">No market access assigned.</p>}
                   </div>
                 )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground italic">
                  {trader.notes || "No notes added for this trader."}
                </p>
                <Button variant="link" className="px-0 mt-2 h-auto text-xs">Add Note</Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Tabs */}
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
                {/* PLI Section */}
                <Card className={trader.documents.pliStatus === 'expired' ? "border-red-200" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="h-5 w-5" /> Public Liability Insurance
                      </CardTitle>
                      {trader.documents.pliStatus === 'valid' && <Badge className="bg-emerald-600">Valid</Badge>}
                      {trader.documents.pliStatus === 'expired' && <Badge variant="destructive">Expired</Badge>}
                      {trader.documents.pliStatus === 'pending' && <Badge className="bg-amber-500">Review Needed</Badge>}
                    </div>
                    <CardDescription>
                      Expires: {trader.documents.pliExpiry || "N/A"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex gap-3">
                      <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" /> Download
                      </Button>
                      <Button variant="outline" size="sm">
                        <ExternalLink className="mr-2 h-4 w-4" /> View
                      </Button>
                      {trader.documents.pliStatus === 'pending' && (
                        <div className="ml-auto flex gap-2">
                          <Button size="sm" variant="destructive" onClick={() => handleReject("PLI")}>Reject</Button>
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove("PLI")}>Approve</Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* RAMS Section */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <AlertTriangle className="h-5 w-5" /> Risk Assessment (RAMS)
                      </CardTitle>
                      {trader.documents.ramsStatus === 'approved' && <Badge className="bg-emerald-600">Approved</Badge>}
                      {trader.documents.ramsStatus === 'rejected' && <Badge variant="destructive">Rejected</Badge>}
                      {trader.documents.ramsStatus === 'pending' && <Badge className="bg-amber-500">Review Needed</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent>
                     {trader.documents.ramsStatus === 'rejected' && (
                       <div className="bg-red-50 text-red-800 text-sm p-3 rounded mb-4">
                         <strong>Reason for rejection:</strong> Missing fire safety details for gas equipment.
                       </div>
                     )}
                    <div className="flex gap-3">
                      <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" /> Download
                      </Button>
                      <Button variant="outline" size="sm">
                        <ExternalLink className="mr-2 h-4 w-4" /> View
                      </Button>
                      {trader.documents.ramsStatus === 'pending' && (
                        <div className="ml-auto flex gap-2">
                          <Button size="sm" variant="destructive" onClick={() => handleReject("RAMS")}>Reject</Button>
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove("RAMS")}>Approve</Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="bookings" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Bookings</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b pb-3">
                        <div>
                          <p className="font-medium">Real Food Market, King's Cross</p>
                          <p className="text-sm text-muted-foreground">May 15, 2025</p>
                        </div>
                        <Badge>Confirmed</Badge>
                      </div>
                      <div className="flex items-center justify-between border-b pb-3">
                        <div>
                          <p className="font-medium">Canopy Market</p>
                          <p className="text-sm text-muted-foreground">May 10, 2025</p>
                        </div>
                        <Badge variant="secondary">Attended</Badge>
                      </div>
                    </div>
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
