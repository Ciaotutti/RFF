import { useState } from "react";
import { useRoute } from "wouter";
import OrganiserLayout from "@/components/OrganiserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { mockMarkets, mockTraders } from "@/lib/mockData";
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  ArrowLeft,
  Save,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Share2,
  Facebook,
  Instagram,
  Twitter
} from "lucide-react";
import { Link } from "wouter";

export default function ManageMarket() {
  const [match, params] = useRoute("/organiser/market/:id");
  const id = params?.id || mockMarkets[0].id;
  const market = mockMarkets.find(m => m.id === id) || mockMarkets[0];
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  // Mock approved traders for this market
  const marketTraders = mockTraders.filter((t, i) => i % 2 === 0); // Just grabbing some random traders

  const handlePromote = () => {
    setOpen(false);
    toast({
      title: "Event Promoted!",
      description: "Your social media posts have been scheduled.",
    });
  };

  return (
    <OrganiserLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/organiser/events">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif font-bold text-foreground">{market.name}</h1>
              <Badge variant={market.status === 'upcoming' ? 'default' : 'secondary'}>
                {market.status}
              </Badge>
            </div>
            <p className="text-muted-foreground flex items-center gap-2 mt-1">
              <Calendar className="h-4 w-4" /> {market.nextDate}
              <span className="text-slate-300">|</span>
              <MapPin className="h-4 w-4" /> {market.location}
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-800 hover:border-blue-300">
                  <Share2 className="mr-2 h-4 w-4" /> Promote
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Promote Event</DialogTitle>
                  <DialogDescription>
                    Share this market event across your social media channels.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="space-y-4">
                    <Label>Select Platforms</Label>
                    <div className="flex gap-4">
                      <div className="flex items-center space-x-2 border p-3 rounded-lg flex-1 hover:bg-slate-50 cursor-pointer">
                        <Checkbox id="fb" defaultChecked />
                        <label
                          htmlFor="fb"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2 cursor-pointer w-full"
                        >
                          <Facebook className="h-4 w-4 text-blue-600" /> Facebook
                        </label>
                      </div>
                      <div className="flex items-center space-x-2 border p-3 rounded-lg flex-1 hover:bg-slate-50 cursor-pointer">
                        <Checkbox id="ig" defaultChecked />
                        <label
                          htmlFor="ig"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2 cursor-pointer w-full"
                        >
                          <Instagram className="h-4 w-4 text-pink-600" /> Instagram
                        </label>
                      </div>
                      <div className="flex items-center space-x-2 border p-3 rounded-lg flex-1 hover:bg-slate-50 cursor-pointer">
                        <Checkbox id="tw" />
                        <label
                          htmlFor="tw"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2 cursor-pointer w-full"
                        >
                          <Twitter className="h-4 w-4 text-sky-500" /> Twitter
                        </label>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="post-content">Post Content</Label>
                    <Textarea 
                      id="post-content" 
                      className="min-h-[120px]" 
                      defaultValue={`Join us at ${market.name} on ${market.nextDate}! We'll have amazing local traders, delicious food, and great vibes. Don't miss out! 🥕🥖🧀 #RealFoodFestival #LondonMarkets #ShopLocal`}
                    />
                    <p className="text-xs text-muted-foreground text-right">Character count: 142/280</p>
                  </div>

                  <div className="bg-slate-50 p-3 rounded-lg border flex items-center gap-3">
                    <div className="h-12 w-12 bg-slate-200 rounded flex items-center justify-center text-slate-400">
                      <MapPin className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{market.name}</p>
                      <p className="text-xs text-muted-foreground">{market.location} • {market.nextDate}</p>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button onClick={handlePromote}>Post Now</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" /> Cancel Event
            </Button>
            <Button>
              <Save className="mr-2 h-4 w-4" /> Save Changes
            </Button>
          </div>
        </div>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-6">
            <TabsTrigger 
              value="details" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Event Details
            </TabsTrigger>
            <TabsTrigger 
              value="traders" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Traders & Allocations
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none py-3 px-1"
            >
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Market Information</CardTitle>
                  <CardDescription>Basic details about this market event.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Event Name</Label>
                      <Input defaultValue={market.name} />
                    </div>
                    <div className="space-y-2">
                      <Label>Date</Label>
                      <Input type="date" defaultValue="2024-06-15" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Start Time</Label>
                      <Input type="time" defaultValue="09:00" />
                    </div>
                    <div className="space-y-2">
                      <Label>End Time</Label>
                      <Input type="time" defaultValue="17:00" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Location / Address</Label>
                    <Input defaultValue={market.location} />
                  </div>

                  <div className="space-y-2">
                    <Label>Description / Bio</Label>
                    <Textarea 
                      className="min-h-[120px]" 
                      defaultValue="Join us for a wonderful day of fresh local produce, artisan crafts, and delicious street food. Bring the whole family!" 
                    />
                    <p className="text-xs text-muted-foreground">This description will be visible to traders and on the public page.</p>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Capacity</CardTitle>
                    <CardDescription>Manage stall availability.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Total Pitches</Label>
                      <Input type="number" defaultValue={market.capacity} />
                    </div>
                    
                    <div className="pt-2">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-muted-foreground">Current Occupancy</span>
                        <span className="font-medium">{market.booked} / {market.capacity}</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary" 
                          style={{ width: `${(market.booked / market.capacity) * 100}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Event Status</Label>
                      <Select defaultValue={market.status}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="upcoming">Upcoming</SelectItem>
                          <SelectItem value="active">Live Now</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="traders" className="space-y-6 pt-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Trader Bookings</CardTitle>
                  <CardDescription>Manage approvals and rejections for this event.</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">Download List</Button>
                  <Button size="sm">Invite Traders</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {marketTraders.map(trader => (
                    <div key={trader.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                          {trader.businessName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm">{trader.businessName}</h4>
                          <p className="text-xs text-muted-foreground">{trader.category} • {trader.contactName}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <Badge variant="outline" className="mb-1 bg-green-50 text-green-700 border-green-200">
                            Approved
                          </Badge>
                          <p className="text-xs text-muted-foreground">Pitch 4B</p>
                        </div>
                        <DropdownMenuWrapper />
                      </div>
                    </div>
                  ))}
                  
                  {/* Mock some pending ones */}
                  <div className="flex items-center justify-between p-4 border rounded-lg bg-amber-50/30 border-amber-100">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-bold">
                        TC
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm">The Coffee Pot</h4>
                        <p className="text-xs text-muted-foreground">Beverages • Pending Approval</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <Button size="sm" variant="outline" className="text-destructive border-destructive/20 hover:bg-destructive/10">Reject</Button>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">Approve</Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6 pt-6">
             <Card>
                <CardHeader>
                  <CardTitle>Advanced Settings</CardTitle>
                  <CardDescription>Configure specific rules for this market day.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                   <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-0.5">
                        <Label className="text-base">Allow Instant Booking</Label>
                        <p className="text-sm text-muted-foreground">Traders can book without manual approval if they meet criteria.</p>
                      </div>
                      <input type="checkbox" className="toggle" />
                   </div>
                   
                   <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-0.5">
                        <Label className="text-base">Require Power Info</Label>
                        <p className="text-sm text-muted-foreground">Ask traders for power requirements during checkout.</p>
                      </div>
                      <input type="checkbox" className="toggle" defaultChecked />
                   </div>
                </CardContent>
             </Card>
          </TabsContent>
        </Tabs>
      </div>
    </OrganiserLayout>
  );
}

function DropdownMenuWrapper() {
  return (
    <Button variant="ghost" size="icon">
      <div className="flex gap-1">
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
        <div className="w-1 h-1 bg-slate-400 rounded-full" />
      </div>
    </Button>
  )
}
