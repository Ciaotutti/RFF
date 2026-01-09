import OrganiserLayout from "@/components/OrganiserLayout";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { 
  Send,
  Users,
  Mail,
  MessageSquare,
  Clock,
  CheckCircle2,
  Calendar,
  Filter,
  Search,
  Paperclip,
  Eye,
  Copy,
  Trash2,
  MoreVertical,
  FileText,
  Bell,
  AlertTriangle
} from "lucide-react";

interface MessageTemplate {
  id: string;
  name: string;
  subject: string;
  content: string;
  category: string;
}

interface SentMessage {
  id: string;
  subject: string;
  recipients: number;
  sentAt: string;
  status: 'sent' | 'scheduled' | 'failed';
  openRate: number;
}

interface Trader {
  id: string;
  businessName: string;
  email: string;
  category: string;
  markets: string[];
  selected: boolean;
}

const mockTemplates: MessageTemplate[] = [
  { id: 't1', name: 'Market Reminder', subject: 'Reminder: Market Tomorrow', content: 'Hi {trader_name},\n\nThis is a friendly reminder that you have a booking at {market_name} tomorrow. Setup begins at {setup_time}.\n\nPlease ensure you arrive on time and bring all necessary equipment.\n\nBest regards,\nReal Food Team', category: 'Reminders' },
  { id: 't2', name: 'Weather Alert', subject: 'Weather Alert for {market_name}', content: 'Dear Traders,\n\nPlease be advised that we are expecting {weather_condition} tomorrow at {market_name}.\n\nPlease prepare accordingly and ensure your stall is properly secured.\n\nStay safe,\nReal Food Team', category: 'Alerts' },
  { id: 't3', name: 'Document Reminder', subject: 'Action Required: Document Update', content: 'Dear {trader_name},\n\nOur records show that your {document_type} is due for renewal on {expiry_date}.\n\nPlease upload an updated document at your earliest convenience to avoid any interruption to your trading.\n\nThank you,\nReal Food Team', category: 'Documents' },
  { id: 't4', name: 'New Opportunity', subject: 'New Market Opportunity Available!', content: 'Hi {trader_name},\n\nWe have an exciting new opportunity at {market_name}! We think your business would be a great fit.\n\nStalls are available from {start_date}. Early bird pricing available for the first 10 sign-ups.\n\nInterested? Reply to this email or log into your portal to apply.\n\nBest,\nReal Food Team', category: 'Promotions' },
];

const mockSentMessages: SentMessage[] = [
  { id: 's1', subject: 'Market Reminder: Saturday King\'s Cross', recipients: 24, sentAt: '2026-01-08 09:00', status: 'sent', openRate: 87 },
  { id: 's2', subject: 'Weather Alert: Strong Winds Expected', recipients: 42, sentAt: '2026-01-07 14:30', status: 'sent', openRate: 92 },
  { id: 's3', subject: 'New Year Market Schedule', recipients: 65, sentAt: '2026-01-02 10:00', status: 'sent', openRate: 78 },
  { id: 's4', subject: 'Document Renewal Reminder', recipients: 12, sentAt: '2025-12-28 11:00', status: 'sent', openRate: 75 },
];

const mockTraders: Trader[] = [
  { id: 't-123', businessName: 'The Artisan Baker', email: 'john@artisanbaker.com', category: 'Bakery', markets: ["King's Cross", "Canopy Market"], selected: false },
  { id: 't-124', businessName: 'Spice Route Curry', email: 'sarah@spiceroute.com', category: 'Hot Food', markets: ["Canopy Market"], selected: false },
  { id: 't-125', businessName: 'Organic Greens', email: 'mike@organicgreens.co.uk', category: 'Produce', markets: ["King's Cross"], selected: false },
  { id: 't-126', businessName: 'Cheesy Does It', email: 'tom@cheesydoesit.com', category: 'Hot Food', markets: ["Canopy Market"], selected: false },
  { id: 't-127', businessName: "Mama's Dumplings", email: 'li@mamasdumplings.com', category: 'Hot Food', markets: ["King's Cross", "Elephant Park"], selected: false },
  { id: 't-128', businessName: 'Crafty Candles', email: 'emma@craftycandles.co.uk', category: 'Crafts', markets: ["Canopy Market"], selected: false },
  { id: 't-129', businessName: 'Retro Records', email: 'dave@retrorecords.com', category: 'Retail', markets: ["King's Cross"], selected: false },
  { id: 't-130', businessName: 'The Vegan Vibe', email: 'zoe@veganvibe.com', category: 'Hot Food', markets: ["Elephant Park"], selected: false },
];

export default function BulkMessaging() {
  const [traders, setTraders] = useState<Trader[]>(mockTraders);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<MessageTemplate | null>(null);
  const [filterMarket, setFilterMarket] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const selectedCount = traders.filter(t => t.selected).length;

  const filteredTraders = traders.filter(t => {
    const matchesSearch = t.businessName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMarket = filterMarket === 'all' || t.markets.includes(filterMarket);
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    return matchesSearch && matchesMarket && matchesCategory;
  });

  const toggleTrader = (traderId: string) => {
    setTraders(prev => prev.map(t => t.id === traderId ? { ...t, selected: !t.selected } : t));
  };

  const toggleAll = () => {
    const allSelected = filteredTraders.every(t => t.selected);
    const filteredIds = new Set(filteredTraders.map(t => t.id));
    setTraders(prev => prev.map(t => filteredIds.has(t.id) ? { ...t, selected: !allSelected } : t));
  };

  const applyTemplate = (template: MessageTemplate) => {
    setSelectedTemplate(template);
    setSubject(template.subject);
    setMessage(template.content);
  };

  return (
    <OrganiserLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Bulk Messaging</h1>
          <p className="text-muted-foreground mt-1">Send announcements and updates to traders</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-traders">{traders.length}</p>
              <p className="text-xs text-muted-foreground">Total Traders</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-selected">{selectedCount}</p>
              <p className="text-xs text-muted-foreground">Selected</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <Mail className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-sent-today">3</p>
              <p className="text-xs text-muted-foreground">Sent Today</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-scheduled">1</p>
              <p className="text-xs text-muted-foreground">Scheduled</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="compose" className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="compose" data-testid="tab-compose">Compose</TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">Sent Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="compose" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    Select Recipients
                    <Badge variant="secondary">{selectedCount} selected</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Select value={filterMarket} onValueChange={setFilterMarket}>
                      <SelectTrigger className="flex-1" data-testid="filter-market">
                        <SelectValue placeholder="All Markets" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Markets</SelectItem>
                        <SelectItem value="King's Cross">King's Cross</SelectItem>
                        <SelectItem value="Canopy Market">Canopy Market</SelectItem>
                        <SelectItem value="Elephant Park">Elephant Park</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterCategory} onValueChange={setFilterCategory}>
                      <SelectTrigger className="flex-1" data-testid="filter-category">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="Hot Food">Hot Food</SelectItem>
                        <SelectItem value="Bakery">Bakery</SelectItem>
                        <SelectItem value="Produce">Produce</SelectItem>
                        <SelectItem value="Crafts">Crafts</SelectItem>
                        <SelectItem value="Retail">Retail</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search traders..." 
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      data-testid="input-search-traders"
                    />
                  </div>

                  <div className="flex items-center gap-2 py-2 border-b">
                    <Checkbox 
                      checked={filteredTraders.length > 0 && filteredTraders.every(t => t.selected)}
                      onCheckedChange={toggleAll}
                      data-testid="checkbox-select-all"
                    />
                    <Label className="text-sm font-medium cursor-pointer" onClick={toggleAll}>
                      Select All ({filteredTraders.length})
                    </Label>
                  </div>

                  <ScrollArea className="h-[300px]">
                    <div className="space-y-1">
                      {filteredTraders.map((trader) => (
                        <div 
                          key={trader.id} 
                          className={cn(
                            "flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors",
                            trader.selected ? "bg-primary/10" : "hover:bg-muted"
                          )}
                          onClick={() => toggleTrader(trader.id)}
                          data-testid={`trader-${trader.id}`}
                        >
                          <Checkbox checked={trader.selected} />
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {trader.businessName.split(' ').map(w => w[0]).join('').slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{trader.businessName}</p>
                            <p className="text-xs text-muted-foreground truncate">{trader.email}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Compose Message</CardTitle>
                  <CardDescription>
                    Create your message or choose from a template
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="subject">Subject</Label>
                    <Input 
                      id="subject" 
                      placeholder="Enter email subject..." 
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="mt-1"
                      data-testid="input-subject"
                    />
                  </div>
                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea 
                      id="message" 
                      placeholder="Write your message here..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="mt-1 min-h-[250px]"
                      data-testid="input-message"
                    />
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>Available variables:</span>
                    <Badge variant="outline" className="cursor-pointer" onClick={() => setMessage(m => m + '{trader_name}')}>
                      {'{trader_name}'}
                    </Badge>
                    <Badge variant="outline" className="cursor-pointer" onClick={() => setMessage(m => m + '{market_name}')}>
                      {'{market_name}'}
                    </Badge>
                    <Badge variant="outline" className="cursor-pointer" onClick={() => setMessage(m => m + '{date}')}>
                      {'{date}'}
                    </Badge>
                  </div>
                </CardContent>
                <CardFooter className="border-t pt-4 flex justify-between">
                  <div className="flex gap-2">
                    <Button variant="outline" data-testid="button-attach">
                      <Paperclip className="h-4 w-4 mr-2" />
                      Attach File
                    </Button>
                    <Button variant="outline" onClick={() => setPreviewDialogOpen(true)} data-testid="button-preview">
                      <Eye className="h-4 w-4 mr-2" />
                      Preview
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" data-testid="button-schedule">
                      <Clock className="h-4 w-4 mr-2" />
                      Schedule
                    </Button>
                    <Button 
                      onClick={() => setConfirmDialogOpen(true)}
                      disabled={selectedCount === 0 || !subject || !message}
                      data-testid="button-send"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send to {selectedCount} Traders
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mockTemplates.map((template) => (
              <Card key={template.id} className="hover:shadow-md transition-shadow" data-testid={`template-${template.id}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant="outline" className="mb-2">{template.category}</Badge>
                      <CardTitle className="text-lg">{template.name}</CardTitle>
                    </div>
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Subject: {template.subject}</p>
                  <p className="text-sm text-muted-foreground line-clamp-3">{template.content}</p>
                </CardContent>
                <CardFooter className="border-t pt-4">
                  <Button variant="outline" className="w-full" onClick={() => applyTemplate(template)} data-testid={`button-use-template-${template.id}`}>
                    <Copy className="h-4 w-4 mr-2" />
                    Use Template
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-0">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-medium text-sm">Subject</th>
                    <th className="text-left p-4 font-medium text-sm">Recipients</th>
                    <th className="text-left p-4 font-medium text-sm">Sent</th>
                    <th className="text-left p-4 font-medium text-sm">Open Rate</th>
                    <th className="text-left p-4 font-medium text-sm">Status</th>
                    <th className="text-right p-4 font-medium text-sm">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {mockSentMessages.map((msg) => (
                    <tr key={msg.id} className="border-t hover:bg-muted/30 transition-colors" data-testid={`sent-message-${msg.id}`}>
                      <td className="p-4">
                        <p className="font-medium text-sm">{msg.subject}</p>
                      </td>
                      <td className="p-4 text-sm">{msg.recipients} traders</td>
                      <td className="p-4 text-sm text-muted-foreground">{msg.sentAt}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-green-500 rounded-full" 
                              style={{ width: `${msg.openRate}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{msg.openRate}%</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className={cn(
                          msg.status === 'sent' && "bg-green-100 text-green-700",
                          msg.status === 'scheduled' && "bg-amber-100 text-amber-700",
                          msg.status === 'failed' && "bg-red-100 text-red-700"
                        )}>
                          {msg.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={previewDialogOpen} onOpenChange={setPreviewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Message Preview</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="border rounded-lg p-4 bg-muted/30">
              <p className="text-sm text-muted-foreground mb-1">To: {selectedCount} traders</p>
              <p className="text-sm text-muted-foreground">Subject: {subject || '(No subject)'}</p>
            </div>
            <div className="border rounded-lg p-6 bg-white min-h-[200px] whitespace-pre-wrap">
              {message || '(No message content)'}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewDialogOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Send</DialogTitle>
            <DialogDescription>
              You are about to send this message to {selectedCount} traders.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                This action cannot be undone. Please verify that the message content and recipient list are correct before sending.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setConfirmDialogOpen(false)} data-testid="button-confirm-send">
              <Send className="h-4 w-4 mr-2" />
              Send Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}