import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  FileText,
  Shield,
  Calendar,
  Search,
  Star,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Trader {
  id: string;
  name: string;
  businessName: string;
  category: string;
  stall: string;
  phone: string;
  email: string;
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  status: "checked-in" | "assigned" | "not-arrived";
  rating: number;
  memberSince: string;
  documents: {
    name: string;
    status: "valid" | "expiring" | "expired";
    expiry?: string;
  }[];
  notes: string[];
}

const traders: Trader[] = [
  {
    id: "T001",
    name: "Sarah Johnson",
    businessName: "Sarah's Sourdough",
    category: "Bakery",
    stall: "A01",
    phone: "07700 900111",
    email: "sarah@sarahssourdough.co.uk",
    emergencyContact: { name: "Tom Johnson", phone: "07700 900112", relation: "Spouse" },
    status: "checked-in",
    rating: 5,
    memberSince: "March 2022",
    documents: [
      { name: "Food Hygiene Certificate", status: "valid", expiry: "Dec 2026" },
      { name: "Public Liability Insurance", status: "valid", expiry: "Jun 2026" },
      { name: "Trading License", status: "expiring", expiry: "Feb 2026" },
    ],
    notes: ["Excellent presentation", "Always on time", "Popular with customers"],
  },
  {
    id: "T002",
    name: "Mike Chen",
    businessName: "Mike's Vintage Records",
    category: "Music",
    stall: "B05",
    phone: "07700 900222",
    email: "mike@vintagerecords.com",
    emergencyContact: { name: "Lisa Chen", phone: "07700 900223", relation: "Sister" },
    status: "not-arrived",
    rating: 3,
    memberSince: "September 2023",
    documents: [
      { name: "Public Liability Insurance", status: "valid", expiry: "Aug 2026" },
      { name: "Trading License", status: "valid", expiry: "Sep 2026" },
    ],
    notes: ["Has had 3 no-shows", "Stock variety is good", "Can be late to pack down"],
  },
  {
    id: "T003",
    name: "Emma Wilson",
    businessName: "The Olive Branch",
    category: "Mediterranean",
    stall: "A05",
    phone: "07700 900333",
    email: "emma@olivebranch.uk",
    emergencyContact: { name: "David Wilson", phone: "07700 900334", relation: "Husband" },
    status: "checked-in",
    rating: 5,
    memberSince: "January 2021",
    documents: [
      { name: "Food Hygiene Certificate", status: "valid", expiry: "Mar 2027" },
      { name: "Public Liability Insurance", status: "valid", expiry: "Jan 2027" },
      { name: "Trading License", status: "valid", expiry: "Jan 2027" },
    ],
    notes: ["Long-standing trader", "Great customer service", "Willing to help other traders"],
  },
  {
    id: "T004",
    name: "James Brown",
    businessName: "Artisan Cheese Co",
    category: "Dairy",
    stall: "A03",
    phone: "07700 900444",
    email: "james@artisancheese.co",
    emergencyContact: { name: "Anne Brown", phone: "07700 900445", relation: "Mother" },
    status: "assigned",
    rating: 4,
    memberSince: "June 2022",
    documents: [
      { name: "Food Hygiene Certificate", status: "expired", expiry: "Dec 2025" },
      { name: "Public Liability Insurance", status: "valid", expiry: "Jul 2026" },
      { name: "Trading License", status: "valid", expiry: "Jun 2026" },
    ],
    notes: ["Need to chase up food hygiene renewal", "High quality products"],
  },
];

const statusConfig = {
  "checked-in": { label: "Checked In", color: "bg-green-100 text-green-700 border-green-200" },
  "assigned": { label: "Assigned", color: "bg-amber-100 text-amber-700 border-amber-200" },
  "not-arrived": { label: "Not Arrived", color: "bg-red-100 text-red-700 border-red-200" },
};

const docStatusConfig = {
  valid: { label: "Valid", color: "bg-green-100 text-green-700" },
  expiring: { label: "Expiring Soon", color: "bg-amber-100 text-amber-700" },
  expired: { label: "Expired", color: "bg-red-100 text-red-700" },
};

export default function TraderProfiles() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filteredTraders = traders.filter(trader => {
    return searchTerm === "" ||
      trader.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trader.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trader.stall.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const openTraderProfile = (trader: Trader) => {
    setSelectedTrader(trader);
    setDialogOpen(true);
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
              Trader Profiles
            </h1>
            <p className="text-muted-foreground mt-1">Quick access to trader documents, certifications, and contacts</p>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search traders..." 
              className="pl-9 w-[250px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-search"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.filter(t => t.status === "checked-in").length}</p>
                  <p className="text-sm text-muted-foreground">Checked In</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.filter(t => t.status === "assigned").length}</p>
                  <p className="text-sm text-muted-foreground">Awaiting</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {traders.filter(t => t.documents.some(d => d.status === "expired" || d.status === "expiring")).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Doc Issues</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{traders.length}</p>
                  <p className="text-sm text-muted-foreground">Total Traders</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Today's Traders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {filteredTraders.map((trader) => {
                const hasDocIssues = trader.documents.some(d => d.status === "expired" || d.status === "expiring");
                return (
                  <div 
                    key={trader.id}
                    onClick={() => openTraderProfile(trader)}
                    className="p-4 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer"
                    data-testid={`trader-${trader.id}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <span className="text-lg font-bold text-primary">
                            {trader.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-medium">{trader.businessName}</h3>
                            <Badge variant="outline" className={statusConfig[trader.status].color}>
                              {statusConfig[trader.status].label}
                            </Badge>
                            {hasDocIssues && (
                              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                Doc Issue
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{trader.name} • {trader.category}</p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              Stall {trader.stall}
                            </span>
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {trader.phone}
                            </span>
                            <span className="flex items-center gap-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star key={i} className={cn(
                                  "h-3 w-3",
                                  i < trader.rating ? "text-amber-400 fill-amber-400" : "text-gray-300"
                                )} />
                              ))}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        View Profile
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            {selectedTrader && (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-2xl font-bold text-primary">
                        {selectedTrader.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-serif">{selectedTrader.businessName}</DialogTitle>
                      <p className="text-muted-foreground">{selectedTrader.name}</p>
                    </div>
                  </div>
                </DialogHeader>

                <Tabs defaultValue="details" className="mt-4">
                  <TabsList className="w-full">
                    <TabsTrigger value="details" className="flex-1">Details</TabsTrigger>
                    <TabsTrigger value="documents" className="flex-1">Documents</TabsTrigger>
                    <TabsTrigger value="notes" className="flex-1">Notes</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Category</p>
                        <p className="font-medium mt-1">{selectedTrader.category}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Stall</p>
                        <p className="font-medium mt-1">{selectedTrader.stall}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Member Since</p>
                        <p className="font-medium mt-1">{selectedTrader.memberSince}</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/50">
                        <p className="text-xs text-muted-foreground uppercase tracking-wide">Rating</p>
                        <div className="flex items-center gap-1 mt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star key={i} className={cn(
                              "h-4 w-4",
                              i < selectedTrader.rating ? "text-amber-400 fill-amber-400" : "text-gray-300"
                            )} />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium">Contact Information</h4>
                      <div className="space-y-2">
                        <a href={`tel:${selectedTrader.phone}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <Phone className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedTrader.phone}</span>
                        </a>
                        <a href={`mailto:${selectedTrader.email}`} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span>{selectedTrader.email}</span>
                        </a>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="font-medium flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        Emergency Contact
                      </h4>
                      <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                        <p className="font-medium">{selectedTrader.emergencyContact.name}</p>
                        <p className="text-sm text-muted-foreground">{selectedTrader.emergencyContact.relation}</p>
                        <a href={`tel:${selectedTrader.emergencyContact.phone}`} className="text-sm text-primary hover:underline">
                          {selectedTrader.emergencyContact.phone}
                        </a>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="documents" className="mt-4 space-y-3">
                    {selectedTrader.documents.map((doc, index) => (
                      <div key={index} className="flex items-center justify-between p-4 rounded-lg border">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.name}</p>
                            {doc.expiry && <p className="text-sm text-muted-foreground">Expires: {doc.expiry}</p>}
                          </div>
                        </div>
                        <Badge className={docStatusConfig[doc.status].color}>
                          {docStatusConfig[doc.status].label}
                        </Badge>
                      </div>
                    ))}
                    <Button variant="outline" className="w-full gap-2">
                      <ExternalLink className="h-4 w-4" />
                      View All Documents
                    </Button>
                  </TabsContent>

                  <TabsContent value="notes" className="mt-4 space-y-3">
                    {selectedTrader.notes.map((note, index) => (
                      <div key={index} className="p-3 rounded-lg bg-muted/50 text-sm">
                        • {note}
                      </div>
                    ))}
                    <Button variant="outline" className="w-full gap-2">
                      Add Note
                    </Button>
                  </TabsContent>
                </Tabs>

                <div className="flex gap-2 mt-4 pt-4 border-t">
                  <Button variant="outline" className="flex-1 gap-2">
                    <Phone className="h-4 w-4" />
                    Call
                  </Button>
                  <Button variant="outline" className="flex-1 gap-2">
                    <Mail className="h-4 w-4" />
                    Email
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MarketManagerLayout>
  );
}
