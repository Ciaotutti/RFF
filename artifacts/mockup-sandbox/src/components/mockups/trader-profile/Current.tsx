import './_group.css';
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Mail,
  Phone,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Users,
  Calendar,
  MapPin,
  CalendarDays,
  TrendingUp,
  ShieldCheck,
  ShieldAlert,
  Globe,
  Instagram,
  Facebook,
  UtensilsCrossed,
  Zap,
  Droplets,
  Flame,
  Truck,
  Ruler,
  Star,
  User,
  UserCheck,
  Shield,
  Clock,
  Tag,
  Bell,
  ThumbsUp,
  Info,
  Flag,
} from "lucide-react";

const mockTrader = {
  id: '1',
  businessName: 'Rolling Dough Bakery',
  contactName: 'Sarah Johnson',
  email: 'sarah@rollingdough.co.uk',
  phone: '07700 900123',
  status: 'active',
  primaryTag: 'food',
  description: 'Artisan sourdough bakery specialising in wood-fired breads, pastries and seasonal bakes. We source our flour from local mills and use traditional fermentation methods.',
  website: 'https://rollingdough.co.uk',
  instagram: '@rollingdoughbakery',
  facebook: 'Rolling Dough Bakery',
  logoUrl: '',
  createdAt: '2024-08-15T10:30:00Z',
  stallRequirements: {
    power: true,
    water: false,
    gas: true,
    vehicle: true,
    dimensions: '3m x 3m',
  },
};

const mockCategories = [
  { id: 'c1', name: 'Borough Market', location: 'London Bridge' },
  { id: 'c2', name: 'Broadway Market', location: 'Hackney' },
  { id: 'c3', name: 'Maltby Street Market', location: 'Bermondsey' },
];

const mockCategoryAccess = ['c1', 'c3'];

const mockDocuments = [
  { type: 'insurance', label: 'Insurance', status: 'approved', expiryDate: '2025-12-15' },
  { type: 'food_hygiene_certificate', label: 'Food Hygiene Certificate', status: 'approved', expiryDate: '2026-06-01' },
  { type: 'haccp', label: 'HACCP', status: 'pending', expiryDate: null },
  { type: 'risk_assessment', label: 'Risk Assessment', status: 'approved', expiryDate: '2025-09-30' },
  { type: 'gas_safety_certificate', label: 'Gas Safety Certificate', status: 'rejected', expiryDate: null },
  { type: 'food_business_registration', label: 'Food Business Registration', status: 'approved', expiryDate: null },
  { type: 'food_hygiene_rating', label: 'Food Hygiene Rating', status: null, expiryDate: null },
  { type: 'pat_certificate', label: 'PAT Certificate', status: null, expiryDate: null },
  { type: 'fire_risk_assessment', label: 'Fire Risk Assessment', status: null, expiryDate: null },
];

const mockScorecardSummary = {
  attendance: { total: 20, onTime: 18, late: 1, noShow: 1, rate: 93, punctualityRate: 90 },
  compliance: { total: 9, approved: 6, expired: 1, rate: 67 },
  feedback: { count: 5, avgAttitude: 4.5, avgPresentation: 4.2, avgRules: 4.8 },
  overallScore: 4.2,
};

const mockNotes = [
  { id: 'n1', content: 'Very reliable trader. Always sets up on time and keeps a clean stall.', authorName: 'Organiser', createdAt: '2025-01-15T14:20:00Z' },
  { id: 'n2', content: 'Requested to move to a corner stall for better foot traffic.', authorName: 'Market Manager', createdAt: '2025-01-10T09:15:00Z' },
];

function SimpleSidebar() {
  const navItems = [
    { label: "Overview" },
    { label: "Traders", active: true },
    { label: "Market Categories" },
    { label: "Market Schedule" },
    { label: "Stall Map" },
    { label: "Waitlist", badge: 3 },
    { label: "Messaging", badge: 2 },
    { label: "Approvals" },
    { label: "Scorecards" },
    { label: "Staffing" },
  ];

  return (
    <aside className="w-64 bg-[hsl(140,35%,25%)] text-white flex-shrink-0 flex flex-col">
      <div className="p-6 border-b border-white/10">
        <h1 className="font-['Playfair_Display'] text-2xl font-bold tracking-tight flex items-center gap-2">
          <img src="https://www.realfoodfestival.co.uk/wp-content/uploads/2021/02/logo.svg" alt="Logo" className="h-8 w-8 brightness-0 invert" />
          <span className="leading-none">Real Food<br/><span className="text-sm font-['Inter'] font-normal opacity-80 text-[hsl(35,60%,60%)]">Organiser</span></span>
        </h1>
      </div>
      <nav className="flex-1 overflow-auto p-4 space-y-1">
        {navItems.map((item) => (
          <div key={item.label} className={`flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium ${item.active ? 'bg-[hsl(35,60%,60%)] text-white shadow-sm' : 'text-white/80 hover:bg-[hsl(140,30%,30%)]'}`}>
            {item.label}
            {item.badge && <Badge className="ml-auto bg-amber-500 hover:bg-amber-600 text-white border-0">{item.badge}</Badge>}
          </div>
        ))}
      </nav>
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-3 rounded-md bg-white/5">
          <div className="h-8 w-8 rounded-full bg-[hsl(35,60%,60%)] text-white flex items-center justify-center font-bold text-sm">JD</div>
          <div className="overflow-hidden">
            <p className="text-sm font-medium truncate">Jane Doe</p>
            <p className="text-sm opacity-70 truncate">jane@realfood.co.uk</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function ScorecardDisplayStars({ rating }: { rating: number }) {
  if (rating === 0) return <span className="text-sm text-slate-400">Not rated</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`h-4 w-4 ${star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
      ))}
    </div>
  );
}

export function Current() {
  const [activeDetailTab, setActiveDetailTab] = useState("profile");
  const [categoryAccess, setCategoryAccess] = useState(mockCategoryAccess);

  const trader = mockTrader;
  const stats = {
    total: mockDocuments.length,
    approved: mockDocuments.filter(d => d.status === 'approved').length,
    pending: mockDocuments.filter(d => d.status === 'pending').length,
    rejected: mockDocuments.filter(d => d.status === 'rejected').length,
    missing: mockDocuments.filter(d => d.status === null).length,
  };

  const isCategoryAssigned = (id: string) => categoryAccess.includes(id);

  return (
    <div className="min-h-screen bg-[hsl(40,10%,94%)]/40 flex font-['Inter']">
      <SimpleSidebar />
      <main className="flex-1 flex flex-col min-w-0">
        <header className="min-h-16 bg-gradient-to-r from-[hsl(140,35%,25%)] to-[hsl(140,35%,25%)]/85 flex items-center justify-between px-8 shadow-md">
          <div className="relative w-96">
            <input placeholder="Search traders, documents, or events..." className="w-full pl-9 pr-4 py-2 bg-white/15 border border-white/20 rounded-md text-white placeholder:text-white/50 text-sm" />
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20"><Bell className="h-5 w-5" /></Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8 bg-[hsl(40,10%,94%)]/40">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-['Playfair_Display'] font-bold">{trader.businessName}</h1>
                  <Badge>{trader.status}</Badge>
                  <Badge variant="outline" className="text-xs border bg-amber-50 text-amber-800 border-amber-300">
                    <Tag className="h-3 w-3 mr-1" />Food
                  </Badge>
                </div>
              </div>
              <Button variant="outline"><Calendar className="mr-2 h-4 w-4" /> Send Booking Summary</Button>
              <Button variant="outline"><Mail className="mr-2 h-4 w-4" /> Message Trader</Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="space-y-6">
                <Card>
                  <CardHeader><CardTitle>Stats</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="space-y-1">
                        <div className="mx-auto bg-muted p-1.5 rounded w-fit"><CalendarDays className="h-4 w-4 text-muted-foreground" /></div>
                        <p className="text-sm font-semibold">15 Aug 2024</p>
                        <p className="text-xs text-muted-foreground">Joined</p>
                      </div>
                      <div className="space-y-1">
                        <div className="mx-auto bg-muted p-1.5 rounded w-fit"><TrendingUp className="h-4 w-4 text-muted-foreground" /></div>
                        <p className="text-sm font-semibold">18</p>
                        <p className="text-xs text-muted-foreground">Markets Attended</p>
                      </div>
                      <div className="space-y-1">
                        <div className="mx-auto p-1.5 rounded w-fit bg-muted"><ShieldAlert className="h-4 w-4 text-amber-600" /></div>
                        <p className="text-sm font-semibold"><span className="text-amber-600">{stats.approved}/{stats.total}</span></p>
                        <p className="text-xs text-muted-foreground">Compliance</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5" /> Market Access</CardTitle>
                    <CardDescription>Toggle venues on or off to control which events this trader can request spots for.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {mockCategories.map((category) => {
                        const isAssigned = isCategoryAssigned(category.id);
                        return (
                          <div key={category.id} className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${isAssigned ? 'bg-green-50 border-green-200' : 'bg-muted/30'}`}>
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${isAssigned ? 'bg-green-100' : 'bg-muted'}`}>
                                <MapPin className={`h-4 w-4 ${isAssigned ? 'text-green-600' : 'text-muted-foreground'}`} />
                              </div>
                              <div className="min-w-0">
                                <h4 className="font-medium text-sm truncate">{category.name}</h4>
                                <p className="text-xs text-muted-foreground truncate">{category.location}</p>
                              </div>
                            </div>
                            <Switch
                              checked={isAssigned}
                              onCheckedChange={() => {
                                setCategoryAccess(prev => isAssigned ? prev.filter(id => id !== category.id) : [...prev, category.id]);
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-2">
                <Tabs value={activeDetailTab} onValueChange={setActiveDetailTab}>
                  <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
                    <TabsTrigger value="profile" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Trader Profile</TabsTrigger>
                    <TabsTrigger value="notes" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Notes <Badge variant="secondary" className="ml-2">{mockNotes.length}</Badge></TabsTrigger>
                    <TabsTrigger value="documents" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Documents & Compliance</TabsTrigger>
                    <TabsTrigger value="bookings" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Booking History</TabsTrigger>
                    <TabsTrigger value="scorecard" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 py-3">Scorecard</TabsTrigger>
                  </TabsList>

                  <TabsContent value="profile" className="space-y-6 mt-6">
                    <Card>
                      <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> Business Information</CardTitle></CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div><p className="text-xs text-muted-foreground mb-1">Business Name</p><p className="text-sm font-medium">{trader.businessName}</p></div>
                          <div><p className="text-xs text-muted-foreground mb-1">Contact Name</p><p className="text-sm font-medium">{trader.contactName}</p></div>
                          <div><p className="text-xs text-muted-foreground mb-1">Email</p><p className="text-sm font-medium flex items-center gap-1"><Mail className="h-3 w-3" />{trader.email}</p></div>
                          <div><p className="text-xs text-muted-foreground mb-1">Phone</p><p className="text-sm font-medium flex items-center gap-1"><Phone className="h-3 w-3" />{trader.phone}</p></div>
                        </div>
                        <Separator />
                        <div>
                          <p className="text-xs text-muted-foreground mb-1">Description</p>
                          <p className="text-sm">{trader.description}</p>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="flex items-center gap-2"><Globe className="h-4 w-4 text-muted-foreground" /><a href="#" className="text-sm text-primary hover:underline">{trader.website}</a></div>
                          <div className="flex items-center gap-2"><Instagram className="h-4 w-4 text-muted-foreground" /><span className="text-sm">{trader.instagram}</span></div>
                          <div className="flex items-center gap-2"><Facebook className="h-4 w-4 text-muted-foreground" /><span className="text-sm">{trader.facebook}</span></div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader><CardTitle className="flex items-center gap-2"><Ruler className="h-5 w-5" /> Stall Requirements</CardTitle></CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {trader.stallRequirements.power && <Badge variant="outline" className="gap-1"><Zap className="h-3 w-3" /> Power</Badge>}
                          {trader.stallRequirements.water && <Badge variant="outline" className="gap-1"><Droplets className="h-3 w-3" /> Water</Badge>}
                          {trader.stallRequirements.gas && <Badge variant="outline" className="gap-1"><Flame className="h-3 w-3" /> Gas</Badge>}
                          {trader.stallRequirements.vehicle && <Badge variant="outline" className="gap-1"><Truck className="h-3 w-3" /> Vehicle Access</Badge>}
                          <Badge variant="outline" className="gap-1"><Ruler className="h-3 w-3" /> {trader.stallRequirements.dimensions}</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="documents" className="space-y-6 mt-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Compliance Documents</CardTitle>
                        <CardDescription>
                          {stats.approved} approved, {stats.pending} pending, {stats.rejected} rejected, {stats.missing} not uploaded
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {mockDocuments.map((doc) => (
                            <div key={doc.type} className="flex items-center justify-between p-3 rounded-lg border">
                              <div className="flex items-center gap-3">
                                <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${
                                  doc.status === 'approved' ? 'bg-green-100' :
                                  doc.status === 'pending' ? 'bg-amber-100' :
                                  doc.status === 'rejected' ? 'bg-red-100' : 'bg-muted'
                                }`}>
                                  {doc.status === 'approved' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> :
                                   doc.status === 'pending' ? <Clock className="h-4 w-4 text-amber-600" /> :
                                   doc.status === 'rejected' ? <XCircle className="h-4 w-4 text-red-600" /> :
                                   <FileText className="h-4 w-4 text-muted-foreground" />}
                                </div>
                                <div>
                                  <p className="text-sm font-medium">{doc.label}</p>
                                  {doc.expiryDate && <p className="text-xs text-muted-foreground">Expires: {new Date(doc.expiryDate).toLocaleDateString('en-GB')}</p>}
                                  {!doc.status && <p className="text-xs text-muted-foreground">Not uploaded</p>}
                                </div>
                              </div>
                              <div>
                                {doc.status === 'approved' && <Badge className="bg-green-100 text-green-700">Approved</Badge>}
                                {doc.status === 'pending' && (
                                  <div className="flex gap-2">
                                    <Button size="sm" variant="outline" className="text-green-600 border-green-200 hover:bg-green-50">Approve</Button>
                                    <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50">Reject</Button>
                                  </div>
                                )}
                                {doc.status === 'rejected' && <Badge className="bg-red-100 text-red-700">Rejected</Badge>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="notes" className="space-y-6 mt-6">
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle>Internal Notes</CardTitle>
                          <Button size="sm">Add Note</Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {mockNotes.map(note => (
                            <div key={note.id} className="p-3 rounded-lg border bg-muted/20">
                              <p className="text-sm">{note.content}</p>
                              <p className="text-xs text-muted-foreground mt-2">{note.authorName} — {new Date(note.createdAt).toLocaleDateString('en-GB')}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="scorecard" className="space-y-6 mt-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card className="border-0 shadow-md bg-emerald-50">
                        <CardContent className="p-4 text-center">
                          <p className="text-3xl font-bold text-emerald-600">{mockScorecardSummary.overallScore.toFixed(1)}</p>
                          <p className="text-sm text-emerald-700">Overall Score</p>
                          <ScorecardDisplayStars rating={mockScorecardSummary.overallScore} />
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-md">
                        <CardContent className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1 mb-1"><UserCheck className="h-4 w-4 text-slate-500" /></div>
                          <p className="text-2xl font-bold">{mockScorecardSummary.attendance.rate}%</p>
                          <p className="text-sm text-muted-foreground">Attendance</p>
                          <Progress value={mockScorecardSummary.attendance.rate} className="h-1.5 mt-2" />
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-md">
                        <CardContent className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1 mb-1"><Shield className="h-4 w-4 text-slate-500" /></div>
                          <p className="text-2xl font-bold">{mockScorecardSummary.compliance.rate}%</p>
                          <p className="text-sm text-muted-foreground">Compliance</p>
                          <Progress value={mockScorecardSummary.compliance.rate} className="h-1.5 mt-2" />
                        </CardContent>
                      </Card>
                      <Card className="border-0 shadow-md">
                        <CardContent className="p-4 text-center">
                          <div className="flex items-center justify-center gap-1 mb-1"><Star className="h-4 w-4 text-slate-500" /></div>
                          <p className="text-2xl font-bold">{mockScorecardSummary.feedback.count}</p>
                          <p className="text-sm text-muted-foreground">Reviews</p>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>

                  <TabsContent value="bookings" className="space-y-6 mt-6">
                    <Card>
                      <CardHeader><CardTitle>Booking History</CardTitle></CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground text-center py-8">Booking history would appear here with market dates, stall assignments, and attendance records.</p>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
