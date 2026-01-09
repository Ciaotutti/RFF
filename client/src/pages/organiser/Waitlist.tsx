import OrganiserLayout from "@/components/OrganiserLayout";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { 
  Search,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  Calendar,
  MapPin,
  ChevronRight,
  UserPlus,
  MoreVertical,
  Eye,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  ArrowUp,
  ArrowDown
} from "lucide-react";

interface WaitlistEntry {
  id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: string;
  preferredMarkets: string[];
  requestedDate: string;
  position: number;
  status: 'waiting' | 'offered' | 'accepted' | 'declined' | 'expired';
  notes?: string;
  priority: 'normal' | 'high' | 'vip';
}

const mockWaitlist: WaitlistEntry[] = [
  { id: 'w1', businessName: 'Farm Fresh Eggs', contactName: 'Emma Wilson', email: 'emma@farmfresh.co.uk', phone: '07700 111222', category: 'Produce', preferredMarkets: ["King's Cross", "Canopy Market"], requestedDate: '2026-01-05', position: 1, status: 'waiting', priority: 'high', notes: 'Has been on waitlist for 3 months. Excellent reviews from other markets.' },
  { id: 'w2', businessName: 'Bubble Tea Corner', contactName: 'Lisa Chen', email: 'lisa@bubbletea.com', phone: '07700 222333', category: 'Beverages', preferredMarkets: ["King's Cross"], requestedDate: '2026-01-06', position: 2, status: 'waiting', priority: 'normal' },
  { id: 'w3', businessName: 'Artisan Pickles', contactName: 'Marcus Brown', email: 'marcus@artisanpickles.com', phone: '07700 333444', category: 'Preserves', preferredMarkets: ["Canopy Market", "Elephant Park"], requestedDate: '2026-01-07', position: 3, status: 'offered', priority: 'vip' },
  { id: 'w4', businessName: 'Sushi & Go', contactName: 'Yuki Tanaka', email: 'yuki@sushigo.com', phone: '07700 444555', category: 'Hot Food', preferredMarkets: ["King's Cross"], requestedDate: '2026-01-08', position: 4, status: 'waiting', priority: 'normal' },
  { id: 'w5', businessName: 'Vintage Vinyl', contactName: 'Steve Records', email: 'steve@vintagevinyl.com', phone: '07700 555666', category: 'Retail', preferredMarkets: ["Canopy Market"], requestedDate: '2026-01-09', position: 5, status: 'declined', priority: 'normal' },
  { id: 'w6', businessName: 'Craft Ceramics', contactName: 'Anna Potter', email: 'anna@craftceramics.com', phone: '07700 666777', category: 'Crafts', preferredMarkets: ["Duke of York Sq"], requestedDate: '2025-12-20', position: 6, status: 'accepted', priority: 'high' },
  { id: 'w7', businessName: 'Greek Street Food', contactName: 'Nikos Papadopoulos', email: 'nikos@greekstreet.com', phone: '07700 777888', category: 'Hot Food', preferredMarkets: ["King's Cross", "Elephant Park"], requestedDate: '2026-01-02', position: 7, status: 'expired', priority: 'normal' },
];

const getStatusColor = (status: WaitlistEntry['status']) => {
  switch (status) {
    case 'waiting': return 'bg-blue-100 text-blue-700';
    case 'offered': return 'bg-amber-100 text-amber-700';
    case 'accepted': return 'bg-green-100 text-green-700';
    case 'declined': return 'bg-red-100 text-red-700';
    case 'expired': return 'bg-gray-100 text-gray-500';
    default: return 'bg-gray-100 text-gray-700';
  }
};

const getPriorityBadge = (priority: WaitlistEntry['priority']) => {
  switch (priority) {
    case 'vip': return <Badge className="bg-purple-100 text-purple-700">VIP</Badge>;
    case 'high': return <Badge className="bg-orange-100 text-orange-700">High Priority</Badge>;
    default: return null;
  }
};

export default function Waitlist() {
  const [entries, setEntries] = useState<WaitlistEntry[]>(mockWaitlist);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedEntry, setSelectedEntry] = useState<WaitlistEntry | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);

  const stats = {
    total: entries.length,
    waiting: entries.filter(e => e.status === 'waiting').length,
    offered: entries.filter(e => e.status === 'offered').length,
    accepted: entries.filter(e => e.status === 'accepted').length,
  };

  const filteredEntries = entries.filter(entry => {
    const matchesSearch = entry.businessName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          entry.contactName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || entry.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const movePosition = (entryId: string, direction: 'up' | 'down') => {
    const entryIndex = entries.findIndex(e => e.id === entryId);
    if (entryIndex === -1) return;
    
    const newEntries = [...entries];
    const swapIndex = direction === 'up' ? entryIndex - 1 : entryIndex + 1;
    
    if (swapIndex >= 0 && swapIndex < newEntries.length) {
      [newEntries[entryIndex], newEntries[swapIndex]] = [newEntries[swapIndex], newEntries[entryIndex]];
      newEntries.forEach((e, i) => e.position = i + 1);
      setEntries(newEntries);
    }
  };

  return (
    <OrganiserLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Waitlist Management</h1>
          <p className="text-muted-foreground mt-1">Manage trader applications and queue positions</p>
        </div>
        <Button data-testid="button-add-to-waitlist">
          <UserPlus className="h-4 w-4 mr-2" />
          Add to Waitlist
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-waitlist">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total Entries</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Clock className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-waiting">{stats.waiting}</p>
              <p className="text-xs text-muted-foreground">Waiting</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Mail className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-offered">{stats.offered}</p>
              <p className="text-xs text-muted-foreground">Offers Sent</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-accepted">{stats.accepted}</p>
              <p className="text-xs text-muted-foreground">Accepted</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search traders..." 
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-waitlist"
              />
            </div>
            <div className="flex gap-2">
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40" data-testid="filter-status">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="waiting">Waiting</SelectItem>
                  <SelectItem value="offered">Offered</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {filteredEntries.map((entry) => (
              <div 
                key={entry.id} 
                className="p-4 hover:bg-muted/30 transition-colors"
                data-testid={`waitlist-entry-${entry.id}`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={() => movePosition(entry.id, 'up')}
                      disabled={entry.position === 1}
                      data-testid={`button-move-up-${entry.id}`}
                    >
                      <ArrowUp className="h-3 w-3" />
                    </Button>
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                      {entry.position}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6"
                      onClick={() => movePosition(entry.id, 'down')}
                      disabled={entry.position === entries.length}
                      data-testid={`button-move-down-${entry.id}`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </Button>
                  </div>

                  <Avatar className="h-12 w-12">
                    <AvatarFallback className="bg-muted text-muted-foreground font-semibold">
                      {entry.businessName.split(' ').map(w => w[0]).join('').slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{entry.businessName}</h3>
                      {getPriorityBadge(entry.priority)}
                      <Badge className={cn(getStatusColor(entry.status), 'capitalize')}>
                        {entry.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>{entry.contactName}</span>
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {entry.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Applied {new Date(entry.requestedDate).toLocaleDateString('en-GB')}
                      </span>
                    </div>
                    <div className="flex gap-1 mt-2">
                      {entry.preferredMarkets.map(market => (
                        <Badge key={market} variant="outline" className="text-xs">
                          <MapPin className="h-2.5 w-2.5 mr-1" />
                          {market}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedEntry(entry);
                        setDetailsDialogOpen(true);
                      }}
                      data-testid={`button-view-${entry.id}`}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                    {entry.status === 'waiting' && (
                      <Button 
                        size="sm"
                        onClick={() => {
                          setSelectedEntry(entry);
                          setOfferDialogOpen(true);
                        }}
                        data-testid={`button-offer-${entry.id}`}
                      >
                        <Mail className="h-4 w-4 mr-1" />
                        Send Offer
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {filteredEntries.length === 0 && (
              <div className="p-12 text-center">
                <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="font-medium text-muted-foreground">No entries found</p>
                <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedEntry?.businessName}</DialogTitle>
            <DialogDescription>Waitlist position #{selectedEntry?.position}</DialogDescription>
          </DialogHeader>
          {selectedEntry && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Contact Name</p>
                  <p className="font-medium">{selectedEntry.contactName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Category</p>
                  <p className="font-medium">{selectedEntry.category}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedEntry.email}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedEntry.phone}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Preferred Markets</p>
                <div className="flex gap-2">
                  {selectedEntry.preferredMarkets.map(market => (
                    <Badge key={market} variant="outline">{market}</Badge>
                  ))}
                </div>
              </div>
              {selectedEntry.notes && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedEntry.notes}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailsDialogOpen(false)}>Close</Button>
            <Button onClick={() => {
              setDetailsDialogOpen(false);
              setOfferDialogOpen(true);
            }} data-testid="button-send-offer">
              Send Stall Offer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={offerDialogOpen} onOpenChange={setOfferDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Stall Offer</DialogTitle>
            <DialogDescription>
              Send a stall offer to {selectedEntry?.businessName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">Select Market</label>
              <Select>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose a market" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="kx">King's Cross Saturday</SelectItem>
                  <SelectItem value="canopy">Canopy Market Sunday</SelectItem>
                  <SelectItem value="elephant">Elephant Park Market</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Select Stall</label>
              <Select>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose available stall" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="a4">Stall A4 - Small (£45)</SelectItem>
                  <SelectItem value="a5">Stall A5 - Small (£45)</SelectItem>
                  <SelectItem value="b5">Stall B5 - Small (£45)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Message (Optional)</label>
              <Textarea 
                className="mt-1" 
                placeholder="Add a personal message to the offer email..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOfferDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setOfferDialogOpen(false)} data-testid="button-confirm-offer">
              Send Offer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}