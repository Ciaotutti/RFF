import OrganiserLayout from "@/components/OrganiserLayout";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DatePicker } from "@/components/ui/date-picker";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { 
  Send,
  Mail,
  Clock,
  Search,
  Eye,
  Edit,
  AlertTriangle,
  Bell,
  FileText,
  Calendar as CalendarIcon,
  Inbox
} from "lucide-react";
import type { Trader, MessageTemplate, ConversationThread } from "@shared/schema";
import BulkMessagingInbox from "./messaging/BulkMessagingInbox";
import BulkMessagingDialogs from "./messaging/BulkMessagingDialogs";

interface ThreadWithTraderName extends ConversationThread {
  traderName: string;
}

interface TraderWithSelection extends Trader {
  selected: boolean;
}

const MESSAGE_CATEGORIES = [
  { value: 'general', label: 'General', icon: Mail },
  { value: 'alert', label: 'Alert (Popup)', icon: AlertTriangle },
  { value: 'reminder', label: 'Reminder', icon: Bell },
  { value: 'document', label: 'Document Request', icon: FileText },
  { value: 'promotion', label: 'Promotion', icon: Send },
];

export default function BulkMessaging() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [tradersWithSelection, setTradersWithSelection] = useState<TraderWithSelection[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [messageCategory, setMessageCategory] = useState('general');
  const [filterMarket, setFilterMarket] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<MessageTemplate | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateSubject, setTemplateSubject] = useState('');
  const [templateContent, setTemplateContent] = useState('');
  const [templateCategory, setTemplateCategory] = useState('general');
  const [activeTab, setActiveTab] = useState('compose');
  const [pendingConversationId, setPendingConversationId] = useState<string | null>(null);
  const [bulkSummaryStartDate, setBulkSummaryStartDate] = useState('');
  const [bulkSummaryEndDate, setBulkSummaryEndDate] = useState('');
  const [sendingBulkSummary, setSendingBulkSummary] = useState(false);
  const [bulkSummaryConfirmOpen, setBulkSummaryConfirmOpen] = useState(false);

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
  });

  const { data: marketCategories = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["/api/market-categories"],
  });

  const { data: templates = [] } = useQuery<MessageTemplate[]>({
    queryKey: ["/api/message-templates"],
  });

  const { data: conversationThreads = [] } = useQuery<ThreadWithTraderName[]>({
    queryKey: ["/api/conversations/organiser"],
    queryFn: async () => {
      const res = await fetch('/api/conversations/organiser');
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 30000,
  });

  const unreadInboxCount = conversationThreads.reduce((acc, t) => acc + (t.organiserUnreadCount > 0 ? 1 : 0), 0);

  useEffect(() => {
    if (traders.length > 0) {
      setTradersWithSelection(traders.map(t => ({ ...t, selected: false })));
    }
  }, [traders]);

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { subject: string; content: string; category: string; traderIds: string[]; scheduledFor?: string }) => {
      const results = await Promise.all(
        data.traderIds.map(traderId =>
          fetch('/api/conversations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              traderId,
              subject: data.subject,
              message: data.content,
              senderType: 'organiser',
            }),
          })
        )
      );
      const failed = results.filter(r => !r.ok);
      if (failed.length === results.length) throw new Error('Failed to send messages');
      return { sent: results.length - failed.length, failed: failed.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
      toast({
        title: "Message Sent",
        description: `Message sent to ${result.sent} trader${result.sent !== 1 ? 's' : ''} successfully.${result.failed > 0 ? ` ${result.failed} failed.` : ''}`,
      });
      setConfirmDialogOpen(false);
      setScheduleDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (data: { name: string; subject: string; content: string; category: string }) => {
      const res = await fetch('/api/message-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, 'Failed to create template');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Created", description: "Template saved successfully." });
      setTemplateDialogOpen(false);
      resetTemplateForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name: string; subject: string; content: string; category: string } }) => {
      const res = await fetch(`/api/message-templates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      await throwIfFetchFailed(res, 'Failed to update template');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Updated", description: "Template updated successfully." });
      setTemplateDialogOpen(false);
      resetTemplateForm();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/message-templates/${id}`, { method: 'DELETE' });
      await throwIfFetchFailed(res, 'Failed to delete template');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Deleted", description: "Template deleted successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetForm = () => {
    setSubject('');
    setMessage('');
    setMessageCategory('general');
    setTradersWithSelection(prev => prev.map(t => ({ ...t, selected: false })));
  };

  const resetTemplateForm = () => {
    setEditingTemplate(null);
    setTemplateName('');
    setTemplateSubject('');
    setTemplateContent('');
    setTemplateCategory('general');
  };

  const selectedCount = tradersWithSelection.filter(t => t.selected).length;

  const uniqueMarkets = Array.from(new Set(traders.flatMap(t => t.markets || []))).filter(Boolean);

  const filteredTraders = tradersWithSelection.filter(t => {
    const matchesSearch = t.businessName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMarket = filterMarket === 'all' || (t.markets || []).includes(filterMarket);
    return matchesSearch && matchesMarket;
  });

  const toggleTrader = (traderId: string) => {
    setTradersWithSelection(prev => prev.map(t => t.id === traderId ? { ...t, selected: !t.selected } : t));
  };

  const toggleAll = () => {
    const allSelected = filteredTraders.every(t => t.selected);
    const filteredIds = new Set(filteredTraders.map(t => t.id));
    setTradersWithSelection(prev => prev.map(t => filteredIds.has(t.id) ? { ...t, selected: !allSelected } : t));
  };

  const applyTemplate = (template: MessageTemplate) => {
    setSubject(template.subject);
    setMessage(template.content);
    setMessageCategory(template.category);
    setActiveTab('compose');
    toast({ title: "Template Applied", description: `"${template.name}" template loaded.` });
  };

  const handleSendBulkSummary = async () => {
    const selectedTraderIds = tradersWithSelection.filter(t => t.selected).map(t => t.id);
    if (selectedTraderIds.length === 0 || !bulkSummaryStartDate || !bulkSummaryEndDate) return;

    setSendingBulkSummary(true);
    try {
      const res = await fetch('/api/booking-summary/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderIds: selectedTraderIds,
          startDate: bulkSummaryStartDate,
          endDate: bulkSummaryEndDate,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const withBookings = data.results.filter((r: any) => r.bookingCount > 0).length;
        queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
        toast({
          title: "Booking Summaries Sent",
          description: `Summaries sent to ${withBookings} trader${withBookings !== 1 ? 's' : ''} with bookings. ${data.results.filter((r: any) => r.bookingCount === 0).length} had no bookings in this period.`,
        });
        setBulkSummaryConfirmOpen(false);
        setBulkSummaryStartDate('');
        setBulkSummaryEndDate('');
        setTradersWithSelection(prev => prev.map(t => ({ ...t, selected: false })));
      } else {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.error || 'Failed to send booking summaries');
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send booking summaries. Please try again.";
      toast({
        variant: "destructive",
        title: "Error",
        description: message,
      });
    } finally {
      setSendingBulkSummary(false);
    }
  };

  const handleSendMessage = (scheduled: boolean = false) => {
    const selectedTraderIds = tradersWithSelection.filter(t => t.selected).map(t => t.id);
    sendMessageMutation.mutate({
      subject,
      content: message,
      category: messageCategory,
      traderIds: selectedTraderIds,
      scheduledFor: scheduled && scheduledDate && scheduledTime ? `${scheduledDate}T${scheduledTime}` : undefined,
    });
  };

  const handleSaveTemplate = () => {
    const data = {
      name: templateName,
      subject: templateSubject,
      content: templateContent,
      category: templateCategory,
    };
    if (editingTemplate) {
      updateTemplateMutation.mutate({ id: editingTemplate.id, data });
    } else {
      createTemplateMutation.mutate(data);
    }
  };

  const openEditTemplate = (template: MessageTemplate) => {
    setEditingTemplate(template);
    setTemplateName(template.name);
    setTemplateSubject(template.subject);
    setTemplateContent(template.content);
    setTemplateCategory(template.category);
    setTemplateDialogOpen(true);
  };

  return (
    <OrganiserLayout>
      <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
        <h1 className="text-3xl font-serif font-bold text-foreground">Messaging</h1>
        <p className="text-muted-foreground mt-1">Send announcements and updates to traders</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="md:hidden">
          <Select value={activeTab} onValueChange={setActiveTab}>
            <SelectTrigger className="bg-white border shadow-sm rounded-lg h-11" data-testid="tab-dropdown">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inbox" data-testid="tab-inbox-mobile">
                <span className="flex items-center gap-2">
                  <Inbox className="h-4 w-4" />
                  Inbox
                  {unreadInboxCount > 0 && (
                    <Badge variant="destructive" className="h-5 min-w-5 px-1.5 text-xs">
                      {unreadInboxCount}
                    </Badge>
                  )}
                </span>
              </SelectItem>
              <SelectItem value="compose" data-testid="tab-compose-mobile">
                <span className="flex items-center gap-2">
                  <Send className="h-4 w-4" />
                  Compose
                </span>
              </SelectItem>
              <SelectItem value="booking-summaries" data-testid="tab-booking-summaries-mobile">
                <span className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  Booking Summaries
                </span>
              </SelectItem>
              <SelectItem value="history" data-testid="tab-history-mobile">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Sent Messages
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TabsList className="hidden md:flex bg-white border shadow-sm rounded-lg p-1 h-auto gap-1">
          <TabsTrigger value="inbox" data-testid="tab-inbox" className="relative rounded-md px-4 py-2.5 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-all">
            <Inbox className="h-4 w-4 mr-2" />
            Inbox
            {unreadInboxCount > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 min-w-5 px-1.5 text-xs">
                {unreadInboxCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="compose" data-testid="tab-compose" className="rounded-md px-4 py-2.5 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-all">
            <Send className="h-4 w-4 mr-2" />
            Compose
          </TabsTrigger>
          <TabsTrigger value="booking-summaries" data-testid="tab-booking-summaries" className="rounded-md px-4 py-2.5 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-all">
            <CalendarIcon className="h-4 w-4 mr-2" />
            Booking Summaries
          </TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history" className="rounded-md px-4 py-2.5 text-sm font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm transition-all">
            <Clock className="h-4 w-4 mr-2" />
            Sent Messages
          </TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-6">
          <BulkMessagingInbox traders={traders} unreadInboxCount={unreadInboxCount} initialConversationId={pendingConversationId} />
        </TabsContent>

        <TabsContent value="compose" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    Select Recipients
                    <Badge variant="secondary">{selectedCount} selected</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 flex flex-col flex-1 overflow-hidden">
                  <Select value={filterMarket} onValueChange={setFilterMarket}>
                    <SelectTrigger data-testid="filter-market">
                      <SelectValue placeholder="All Markets" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Markets</SelectItem>
                      {uniqueMarkets.map(market => (
                        <SelectItem key={market} value={market}>{market}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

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

                  <ScrollArea className="flex-1 min-h-[200px]">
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
                      {filteredTraders.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">No traders found</p>
                      )}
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
                    <Label>Message Type</Label>
                    <Select value={messageCategory} onValueChange={setMessageCategory}>
                      <SelectTrigger className="mt-1" data-testid="select-message-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MESSAGE_CATEGORIES.map(cat => (
                          <SelectItem key={cat.value} value={cat.value}>
                            <div className="flex items-center gap-2">
                              <cat.icon className="h-4 w-4" />
                              {cat.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {messageCategory === 'alert' && (
                      <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" />
                        Alerts will show as popup messages that traders must acknowledge
                      </p>
                    )}
                  </div>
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
                      className="mt-1 min-h-[200px]"
                      data-testid="input-message"
                    />
                  </div>
                </CardContent>
                <CardFooter className="border-t pt-4 flex flex-wrap gap-2 justify-between">
                  <Button variant="outline" onClick={() => setPreviewDialogOpen(true)} data-testid="button-preview" className="shrink-0">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={() => setScheduleDialogOpen(true)} disabled={selectedCount === 0 || !subject || !message} data-testid="button-schedule" className="shrink-0">
                      <Clock className="h-4 w-4 mr-2" />
                      Schedule
                    </Button>
                    <Button 
                      onClick={() => setConfirmDialogOpen(true)}
                      disabled={selectedCount === 0 || !subject || !message}
                      data-testid="button-send"
                      className="shrink-0"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      <span className="hidden sm:inline">Send to </span>{selectedCount}<span className="hidden sm:inline"> Traders</span><span className="sm:hidden"> Send</span>
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="booking-summaries" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-full flex flex-col">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    Select Traders
                    <Badge variant="secondary">{selectedCount} selected</Badge>
                  </CardTitle>
                  <CardDescription>Choose which traders should receive their booking summary</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 flex flex-col flex-1 overflow-hidden">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search traders..."
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      data-testid="input-search-traders-summary"
                    />
                  </div>

                  <div className="flex items-center gap-2 py-2 border-b">
                    <Checkbox
                      checked={filteredTraders.length > 0 && filteredTraders.every(t => t.selected)}
                      onCheckedChange={toggleAll}
                      data-testid="checkbox-select-all-summary"
                    />
                    <Label className="text-sm font-medium cursor-pointer" onClick={toggleAll}>
                      Select All ({filteredTraders.length})
                    </Label>
                  </div>

                  <ScrollArea className="flex-1 min-h-[200px]">
                    <div className="space-y-1">
                      {filteredTraders.map((trader) => (
                        <div
                          key={trader.id}
                          className={cn(
                            "flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors",
                            trader.selected ? "bg-primary/10" : "hover:bg-muted"
                          )}
                          onClick={() => toggleTrader(trader.id)}
                          data-testid={`summary-trader-${trader.id}`}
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
                      {filteredTraders.length === 0 && (
                        <p className="text-center text-muted-foreground py-8">No traders found</p>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5" />
                    Booking Summary Settings
                  </CardTitle>
                  <CardDescription>
                    Select a date range to generate booking summaries. Each trader will receive their own personalised message listing only their confirmed bookings for this period.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="bulkStartDate">From Date</Label>
                      <DatePicker
                        id="bulkStartDate"
                        value={bulkSummaryStartDate}
                        onChange={(e) => setBulkSummaryStartDate(e.target.value)}
                        data-testid="input-bulk-start-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bulkEndDate">To Date</Label>
                      <DatePicker
                        id="bulkEndDate"
                        value={bulkSummaryEndDate}
                        onChange={(e) => setBulkSummaryEndDate(e.target.value)}
                        data-testid="input-bulk-end-date"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border p-4 bg-muted/30">
                    <h4 className="text-sm font-semibold mb-2">What traders will receive:</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>- A personalised in-app message with all their confirmed bookings</li>
                      <li>- Market name, date, location, time, and stall number for each booking</li>
                      <li>- Traders with no bookings in the period will not receive a message</li>
                    </ul>
                  </div>

                  {bulkSummaryStartDate && bulkSummaryEndDate && bulkSummaryStartDate > bulkSummaryEndDate && (
                    <p className="text-sm text-destructive">The 'From' date must be before the 'To' date.</p>
                  )}

                  {selectedCount > 0 && bulkSummaryStartDate && bulkSummaryEndDate && bulkSummaryStartDate <= bulkSummaryEndDate && (
                    <div className="rounded-lg border p-4 bg-primary/5">
                      <p className="text-sm">
                        Ready to send booking summaries to <strong>{selectedCount} trader{selectedCount !== 1 ? 's' : ''}</strong> for the period{' '}
                        <strong>{new Date(bulkSummaryStartDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong> to{' '}
                        <strong>{new Date(bulkSummaryEndDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.
                      </p>
                    </div>
                  )}
                </CardContent>
                <CardFooter className="border-t pt-4 flex justify-end">
                  <Button
                    onClick={() => setBulkSummaryConfirmOpen(true)}
                    disabled={selectedCount === 0 || !bulkSummaryStartDate || !bulkSummaryEndDate || bulkSummaryStartDate > bulkSummaryEndDate}
                    data-testid="button-send-bulk-summaries"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send to {selectedCount} Trader{selectedCount !== 1 ? 's' : ''}
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-0">
              {conversationThreads.length === 0 ? (
                <div className="py-12 text-center">
                  <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Messages Sent Yet</h3>
                  <p className="text-muted-foreground">Your sent messages will appear here.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-4 font-medium text-sm">Subject</th>
                        <th className="text-left p-4 font-medium text-sm">Trader</th>
                        <th className="text-left p-4 font-medium text-sm whitespace-nowrap">Last Activity</th>
                        <th className="text-left p-4 font-medium text-sm">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conversationThreads.map((thread) => (
                        <tr
                          key={thread.id}
                          className="border-t hover:bg-muted/30 transition-colors cursor-pointer"
                          data-testid={`sent-thread-${thread.id}`}
                          onClick={() => {
                            setPendingConversationId(thread.id);
                            setActiveTab('inbox');
                          }}
                        >
                          <td className="p-4">
                            <p className="font-medium text-sm">{thread.subject}</p>
                          </td>
                          <td className="p-4 text-sm whitespace-nowrap">{thread.traderName || 'Unknown'}</td>
                          <td className="p-4 text-sm text-muted-foreground whitespace-nowrap">
                            {new Date(thread.lastMessageAt).toLocaleString("en-GB")}
                          </td>
                          <td className="p-4">
                            {thread.organiserUnreadCount > 0 ? (
                              <Badge className="bg-blue-100 text-blue-700">
                                {thread.organiserUnreadCount} unread
                              </Badge>
                            ) : (
                              <Badge className="bg-green-100 text-green-700">
                                Active
                              </Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <BulkMessagingDialogs
        previewDialogOpen={previewDialogOpen}
        setPreviewDialogOpen={setPreviewDialogOpen}
        confirmDialogOpen={confirmDialogOpen}
        setConfirmDialogOpen={setConfirmDialogOpen}
        scheduleDialogOpen={scheduleDialogOpen}
        setScheduleDialogOpen={setScheduleDialogOpen}
        templateDialogOpen={templateDialogOpen}
        setTemplateDialogOpen={setTemplateDialogOpen}
        bulkSummaryConfirmOpen={bulkSummaryConfirmOpen}
        setBulkSummaryConfirmOpen={setBulkSummaryConfirmOpen}
        messageCategory={messageCategory}
        selectedCount={selectedCount}
        subject={subject}
        message={message}
        sendMessageMutationIsPending={sendMessageMutation.isPending}
        handleSendMessage={handleSendMessage}
        scheduledDate={scheduledDate}
        setScheduledDate={setScheduledDate}
        scheduledTime={scheduledTime}
        setScheduledTime={setScheduledTime}
        editingTemplate={editingTemplate}
        templateName={templateName}
        setTemplateName={setTemplateName}
        templateCategory={templateCategory}
        setTemplateCategory={setTemplateCategory}
        templateSubject={templateSubject}
        setTemplateSubject={setTemplateSubject}
        templateContent={templateContent}
        setTemplateContent={setTemplateContent}
        handleSaveTemplate={handleSaveTemplate}
        createTemplateMutationIsPending={createTemplateMutation.isPending}
        updateTemplateMutationIsPending={updateTemplateMutation.isPending}
        bulkSummaryStartDate={bulkSummaryStartDate}
        bulkSummaryEndDate={bulkSummaryEndDate}
        sendingBulkSummary={sendingBulkSummary}
        handleSendBulkSummary={handleSendBulkSummary}
      />
    </OrganiserLayout>
  );
}
