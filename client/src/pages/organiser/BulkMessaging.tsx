import OrganiserLayout from "@/components/OrganiserLayout";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { 
  Send,
  Users,
  Mail,
  Clock,
  CheckCircle2,
  Search,
  Paperclip,
  Eye,
  Copy,
  Trash2,
  MoreVertical,
  Plus,
  Edit,
  AlertTriangle,
  Bell,
  FileText,
  Calendar as CalendarIcon
} from "lucide-react";
import type { Trader, MessageTemplate, Message, OrganiserNotification } from "@shared/schema";
import { Inbox, Reply, MessageCircle } from "lucide-react";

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
  const [filterCategory, setFilterCategory] = useState('all');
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

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
  });

  const { data: marketCategories = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["/api/market-categories"],
  });

  const { data: templates = [] } = useQuery<MessageTemplate[]>({
    queryKey: ["/api/message-templates"],
  });

  const { data: sentMessages = [] } = useQuery<Message[]>({
    queryKey: ["/api/messages"],
  });

  const { data: receivedMessages = [] } = useQuery<OrganiserNotification[]>({
    queryKey: ["/api/organiser-notifications"],
    queryFn: async () => {
      const res = await fetch('/api/organiser-notifications');
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 30000,
  });

  const [selectedInboxMessage, setSelectedInboxMessage] = useState<OrganiserNotification | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);

  const inboxMessages = receivedMessages.filter(n => n.type === 'message');
  const unreadInboxCount = inboxMessages.filter(m => !m.isRead).length;

  useEffect(() => {
    if (traders.length > 0) {
      setTradersWithSelection(traders.map(t => ({ ...t, selected: false })));
    }
  }, [traders]);

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { subject: string; content: string; category: string; traderIds: string[]; scheduledFor?: string }) => {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to send message');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages"] });
      toast({
        title: "Message Sent",
        description: `Message sent to ${selectedCount} traders successfully.`,
      });
      setConfirmDialogOpen(false);
      setScheduleDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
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
      if (!res.ok) throw new Error('Failed to create template');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Created", description: "Template saved successfully." });
      setTemplateDialogOpen(false);
      resetTemplateForm();
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name: string; subject: string; content: string; category: string } }) => {
      const res = await fetch(`/api/message-templates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update template');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Updated", description: "Template updated successfully." });
      setTemplateDialogOpen(false);
      resetTemplateForm();
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/message-templates/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete template');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/message-templates"] });
      toast({ title: "Template Deleted", description: "Template deleted successfully." });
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
  const uniqueCategories = Array.from(new Set(traders.map(t => t.category))).filter(Boolean);

  const filteredTraders = tradersWithSelection.filter(t => {
    const matchesSearch = t.businessName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMarket = filterMarket === 'all' || (t.markets || []).includes(filterMarket);
    const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
    return matchesSearch && matchesMarket && matchesCategory;
  });

  const toggleTrader = (traderId: string) => {
    setTradersWithSelection(prev => prev.map(t => t.id === traderId ? { ...t, selected: !t.selected } : t));
  };

  const toggleAll = () => {
    const allSelected = filteredTraders.every(t => t.selected);
    const filteredIds = new Set(filteredTraders.map(t => t.id));
    setTradersWithSelection(prev => prev.map(t => filteredIds.has(t.id) ? { ...t, selected: !allSelected } : t));
  };

  const selectByMarket = (marketName: string) => {
    setTradersWithSelection(prev => prev.map(t => ({
      ...t,
      selected: (t.markets || []).includes(marketName) ? true : t.selected
    })));
    toast({
      title: "Traders Selected",
      description: `All traders in ${marketName} have been selected.`,
    });
  };

  const applyTemplate = (template: MessageTemplate) => {
    setSubject(template.subject);
    setMessage(template.content);
    setMessageCategory(template.category);
    setActiveTab('compose');
    toast({ title: "Template Applied", description: `"${template.name}" template loaded.` });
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

  const handleMarkAsRead = async (messageId: string) => {
    try {
      await fetch(`/api/organiser-notifications/${messageId}/read`, {
        method: 'PATCH',
      });
      queryClient.invalidateQueries({ queryKey: ["/api/organiser-notifications"] });
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleSelectInboxMessage = (message: OrganiserNotification) => {
    setSelectedInboxMessage(message);
    setReplyContent("");
    if (!message.isRead) {
      handleMarkAsRead(message.id);
    }
  };

  const handleSendReply = async () => {
    if (!selectedInboxMessage || !replyContent.trim() || !selectedInboxMessage.traderId) return;
    
    setSendingReply(true);
    try {
      await fetch('/api/trader-notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId: selectedInboxMessage.traderId,
          type: 'message',
          title: `Re: ${selectedInboxMessage.title}`,
          content: replyContent.trim(),
        }),
      });
      
      toast({
        title: "Reply Sent",
        description: "Your reply has been sent to the trader.",
      });
      setReplyContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/trader-notifications"] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reply. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSendingReply(false);
    }
  };

  const formatMessageDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const sentToday = sentMessages.filter(m => {
    const sentDate = new Date(m.sentAt).toDateString();
    return sentDate === new Date().toDateString();
  }).length;

  const scheduledCount = sentMessages.filter(m => m.status === 'scheduled').length;

  return (
    <OrganiserLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Messaging</h1>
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
              <p className="text-2xl font-bold" data-testid="text-sent-today">{sentToday}</p>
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
              <p className="text-2xl font-bold" data-testid="text-scheduled">{scheduledCount}</p>
              <p className="text-xs text-muted-foreground">Scheduled</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-muted/50">
          <TabsTrigger value="inbox" data-testid="tab-inbox" className="relative">
            <Inbox className="h-4 w-4 mr-2" />
            Inbox
            {unreadInboxCount > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 min-w-5 px-1.5 text-xs">
                {unreadInboxCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="compose" data-testid="tab-compose">Compose</TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">Sent Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-[600px] flex flex-col">
                <CardHeader className="pb-2 border-b">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageCircle className="h-5 w-5" />
                    Messages from Traders
                  </CardTitle>
                  <CardDescription>
                    {inboxMessages.length} message{inboxMessages.length !== 1 ? 's' : ''} • {unreadInboxCount} unread
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 p-0 overflow-hidden">
                  <ScrollArea className="h-full">
                    {inboxMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                        <Inbox className="h-12 w-12 text-muted-foreground/30 mb-3" />
                        <p className="text-muted-foreground">No messages yet</p>
                        <p className="text-sm text-muted-foreground/70">Messages from traders will appear here</p>
                      </div>
                    ) : (
                      <div className="divide-y">
                        {inboxMessages.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((msg) => (
                          <div
                            key={msg.id}
                            className={cn(
                              "p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                              !msg.isRead && "bg-primary/5 border-l-2 border-l-primary",
                              selectedInboxMessage?.id === msg.id && "bg-muted"
                            )}
                            onClick={() => handleSelectInboxMessage(msg)}
                            data-testid={`inbox-message-${msg.id}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar className="h-8 w-8 shrink-0">
                                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                    {(msg.traderName || 'T').substring(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className={cn("text-sm truncate", !msg.isRead && "font-semibold")}>
                                    {msg.traderName || 'Unknown Trader'}
                                  </p>
                                  <p className="text-xs text-muted-foreground truncate">{msg.title}</p>
                                </div>
                              </div>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatMessageDate(msg.createdAt.toString())}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{msg.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-2">
              <Card className="h-[600px] flex flex-col">
                {selectedInboxMessage ? (
                  <>
                    <CardHeader className="pb-3 border-b">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                              {(selectedInboxMessage.traderName || 'T').substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <CardTitle className="text-lg">{selectedInboxMessage.traderName || 'Unknown Trader'}</CardTitle>
                            <CardDescription>{selectedInboxMessage.title}</CardDescription>
                          </div>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {new Date(selectedInboxMessage.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-auto p-6">
                      <div className="bg-muted/30 rounded-lg p-4 mb-6">
                        <p className="whitespace-pre-wrap">{selectedInboxMessage.content}</p>
                      </div>
                    </CardContent>
                    <CardFooter className="border-t p-4">
                      <div className="w-full space-y-3">
                        <Label htmlFor="reply">Reply to {selectedInboxMessage.traderName}</Label>
                        <Textarea
                          id="reply"
                          placeholder="Type your reply..."
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          className="min-h-[100px]"
                          data-testid="input-reply"
                        />
                        <div className="flex justify-end">
                          <Button 
                            onClick={handleSendReply} 
                            disabled={sendingReply || !replyContent.trim()}
                            data-testid="button-send-reply"
                          >
                            {sendingReply ? (
                              <><Clock className="mr-2 h-4 w-4 animate-spin" /> Sending...</>
                            ) : (
                              <><Reply className="mr-2 h-4 w-4" /> Send Reply</>
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardFooter>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                    <Mail className="h-16 w-16 text-muted-foreground/20 mb-4" />
                    <h3 className="font-semibold text-lg mb-2">Select a message</h3>
                    <p className="text-muted-foreground max-w-sm">
                      Click on a message from the list to view its contents and reply to the trader.
                    </p>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </TabsContent>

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
                        {uniqueMarkets.map(market => (
                          <SelectItem key={market} value={market}>{market}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={filterCategory} onValueChange={setFilterCategory}>
                      <SelectTrigger className="flex-1" data-testid="filter-category">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {uniqueCategories.map(cat => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {uniqueMarkets.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Quick Select by Market:</Label>
                      <div className="flex flex-wrap gap-1">
                        {uniqueMarkets.slice(0, 4).map(market => (
                          <Button
                            key={market}
                            variant="outline"
                            size="sm"
                            className="text-xs h-7"
                            onClick={() => selectByMarket(market)}
                            data-testid={`quick-select-${market}`}
                          >
                            {market}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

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
                <CardFooter className="border-t pt-4 flex justify-between">
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setPreviewDialogOpen(true)} data-testid="button-preview">
                      <Eye className="h-4 w-4 mr-2" />
                      Preview
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setScheduleDialogOpen(true)} disabled={selectedCount === 0 || !subject || !message} data-testid="button-schedule">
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
          <div className="flex justify-end mb-4">
            <Button onClick={() => { resetTemplateForm(); setTemplateDialogOpen(true); }} data-testid="button-new-template">
              <Plus className="h-4 w-4 mr-2" />
              New Template
            </Button>
          </div>
          {templates.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Templates Yet</h3>
                <p className="text-muted-foreground mb-4">Create your first message template to speed up your communications.</p>
                <Button onClick={() => { resetTemplateForm(); setTemplateDialogOpen(true); }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((template) => (
                <Card key={template.id} className="hover:shadow-md transition-shadow" data-testid={`template-${template.id}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="mb-2">{template.category}</Badge>
                        <CardTitle className="text-lg">{template.name}</CardTitle>
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEditTemplate(template)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteTemplateMutation.mutate(template.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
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
          )}
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent className="p-0">
              {sentMessages.length === 0 ? (
                <div className="py-12 text-center">
                  <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Messages Sent Yet</h3>
                  <p className="text-muted-foreground">Your sent messages will appear here.</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-4 font-medium text-sm">Subject</th>
                      <th className="text-left p-4 font-medium text-sm">Category</th>
                      <th className="text-left p-4 font-medium text-sm">Recipients</th>
                      <th className="text-left p-4 font-medium text-sm">Sent</th>
                      <th className="text-left p-4 font-medium text-sm">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sentMessages.map((msg) => (
                      <tr key={msg.id} className="border-t hover:bg-muted/30 transition-colors" data-testid={`sent-message-${msg.id}`}>
                        <td className="p-4">
                          <p className="font-medium text-sm">{msg.subject}</p>
                        </td>
                        <td className="p-4">
                          <Badge variant={msg.category === 'alert' ? 'destructive' : 'secondary'}>
                            {msg.category}
                          </Badge>
                        </td>
                        <td className="p-4 text-sm">{msg.recipientCount} traders</td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {new Date(msg.sentAt).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <Badge className={cn(
                            msg.status === 'sent' && "bg-green-100 text-green-700",
                            msg.status === 'scheduled' && "bg-amber-100 text-amber-700",
                          )}>
                            {msg.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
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
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={messageCategory === 'alert' ? 'destructive' : 'secondary'}>
                  {MESSAGE_CATEGORIES.find(c => c.value === messageCategory)?.label}
                </Badge>
              </div>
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
            {messageCategory === 'alert' && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 text-red-700 mb-4">
                <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <p className="text-sm">
                  This is an <strong>Alert</strong> message. It will appear as a popup that traders must acknowledge when they log in.
                </p>
              </div>
            )}
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">
                This action cannot be undone. Please verify that the message content and recipient list are correct before sending.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => handleSendMessage(false)} disabled={sendMessageMutation.isPending} data-testid="button-confirm-send">
              <Send className="h-4 w-4 mr-2" />
              {sendMessageMutation.isPending ? 'Sending...' : 'Send Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Message</DialogTitle>
            <DialogDescription>
              Choose when to send this message to {selectedCount} traders.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label>Date</Label>
              <Input 
                type="date" 
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Time</Label>
              <Input 
                type="time" 
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => handleSendMessage(true)} disabled={!scheduledDate || !scheduledTime || sendMessageMutation.isPending}>
              <CalendarIcon className="h-4 w-4 mr-2" />
              {sendMessageMutation.isPending ? 'Scheduling...' : 'Schedule Message'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create New Template'}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <Label>Template Name</Label>
              <Input 
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="e.g., Market Reminder"
                className="mt-1"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={templateCategory} onValueChange={setTemplateCategory}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MESSAGE_CATEGORIES.map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Subject</Label>
              <Input 
                value={templateSubject}
                onChange={(e) => setTemplateSubject(e.target.value)}
                placeholder="Email subject line..."
                className="mt-1"
              />
            </div>
            <div>
              <Label>Content</Label>
              <Textarea 
                value={templateContent}
                onChange={(e) => setTemplateContent(e.target.value)}
                placeholder="Message content..."
                className="mt-1 min-h-[150px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTemplateDialogOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleSaveTemplate}
              disabled={!templateName || !templateSubject || !templateContent || createTemplateMutation.isPending || updateTemplateMutation.isPending}
            >
              {(createTemplateMutation.isPending || updateTemplateMutation.isPending) ? 'Saving...' : 'Save Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
