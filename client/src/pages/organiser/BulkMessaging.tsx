import OrganiserLayout from "@/components/OrganiserLayout";
import { useState, useEffect, useRef } from "react";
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
import type { Trader, MessageTemplate, Message, OrganiserNotification, ConversationThread, ConversationMessage } from "@shared/schema";
import { Inbox, Reply, MessageCircle, Loader2, ArrowLeft } from "lucide-react";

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

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [newConvoDialogOpen, setNewConvoDialogOpen] = useState(false);
  const [newConvoTraderId, setNewConvoTraderId] = useState('');
  const [newConvoSubject, setNewConvoSubject] = useState('');
  const [newConvoMessage, setNewConvoMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversationMsgs = [] } = useQuery<ConversationMessage[]>({
    queryKey: ["/api/conversations", selectedConversationId, "messages"],
    queryFn: async () => {
      if (!selectedConversationId) return [];
      const res = await fetch(`/api/conversations/${selectedConversationId}/messages`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedConversationId,
    refetchInterval: 10000,
  });

  const selectedConversation = conversationThreads.find(t => t.id === selectedConversationId);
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
        throw new Error('Failed');
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to send booking summaries. Please try again.",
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

  const handleSelectConversation = (thread: ThreadWithTraderName) => {
    setSelectedConversationId(thread.id);
    setReplyContent("");
    if (thread.organiserUnreadCount > 0) {
      fetch(`/api/conversations/${thread.id}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ side: 'organiser' }),
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
        queryClient.invalidateQueries({ queryKey: ["/api/organiser-notifications/message-count"] });
      });
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversationMsgs]);

  const handleSendReply = async () => {
    if (!selectedConversationId || !replyContent.trim()) return;
    
    setSendingReply(true);
    try {
      const res = await fetch(`/api/conversations/${selectedConversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderType: 'organiser',
          content: replyContent.trim(),
        }),
      });
      
      if (!res.ok) throw new Error('Failed to send reply');
      
      setReplyContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedConversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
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

  const handleCreateConversation = async () => {
    if (!newConvoTraderId || !newConvoSubject.trim() || !newConvoMessage.trim()) return;
    
    setSendingReply(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId: newConvoTraderId,
          subject: newConvoSubject.trim(),
          message: newConvoMessage.trim(),
          senderType: 'organiser',
        }),
      });
      
      if (!res.ok) throw new Error('Failed to create conversation');
      const data = await res.json();
      
      toast({
        title: "Message Sent",
        description: "Conversation started with trader.",
      });
      
      setNewConvoDialogOpen(false);
      setNewConvoTraderId('');
      setNewConvoSubject('');
      setNewConvoMessage('');
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
      setSelectedConversationId(data.thread.id);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to start conversation. Please try again.",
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

  const sentToday = conversationThreads.filter(t => {
    const threadDate = new Date(t.createdAt).toDateString();
    return threadDate === new Date().toDateString();
  }).length;

  const scheduledCount = 0;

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
          <TabsTrigger value="booking-summaries" data-testid="tab-booking-summaries">
            <CalendarIcon className="h-4 w-4 mr-2" />
            Booking Summaries
          </TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">Templates</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">Sent Messages</TabsTrigger>
        </TabsList>

        <TabsContent value="inbox" className="space-y-6">
          <div className="flex justify-end mb-2">
            <Button onClick={() => setNewConvoDialogOpen(true)} data-testid="button-new-conversation">
              <Plus className="h-4 w-4 mr-2" />
              New Conversation
            </Button>
          </div>
          <Card className="overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 h-[600px]">
              <div className="border-r flex flex-col">
                <div className="p-3 border-b">
                  <CardTitle className="text-sm flex items-center gap-2 mb-2">
                    <MessageCircle className="h-4 w-4" />
                    Conversations
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {conversationThreads.length} thread{conversationThreads.length !== 1 ? 's' : ''} {unreadInboxCount > 0 ? `• ${unreadInboxCount} unread` : ''}
                  </CardDescription>
                </div>
                <ScrollArea className="flex-1">
                  {conversationThreads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                      <Inbox className="h-12 w-12 text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground">No conversations yet</p>
                      <p className="text-sm text-muted-foreground/70">Messages from traders will appear here</p>
                    </div>
                  ) : (
                    <div className="divide-y">
                      {conversationThreads.map((thread) => (
                        <div
                          key={thread.id}
                          className={cn(
                            "p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                            thread.organiserUnreadCount > 0 && "bg-primary/5 border-l-2 border-l-primary",
                            selectedConversationId === thread.id && "bg-muted"
                          )}
                          onClick={() => handleSelectConversation(thread)}
                          data-testid={`inbox-thread-${thread.id}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar className="h-8 w-8 shrink-0">
                                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                  {(thread.traderName || 'T').substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <p className={cn("text-sm truncate", thread.organiserUnreadCount > 0 && "font-semibold")}>
                                  {thread.traderName || 'Unknown Trader'}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">{thread.subject}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatMessageDate(thread.lastMessageAt.toString())}
                              </span>
                              {thread.organiserUnreadCount > 0 && (
                                <Badge variant="default" className="text-xs h-5 min-w-5 px-1.5">
                                  {thread.organiserUnreadCount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>

              <div className="lg:col-span-2 flex flex-col">
                {selectedConversation ? (
                  <>
                    <div className="p-4 border-b flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {(selectedConversation.traderName || 'T').substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{selectedConversation.subject}</h3>
                        <p className="text-sm text-muted-foreground">{selectedConversation.traderName}</p>
                      </div>
                    </div>
                    <ScrollArea className="flex-1 p-4">
                      <div className="space-y-4">
                        {conversationMsgs.map((msg) => {
                          const msgDate = new Date(msg.createdAt);
                          const isToday = msgDate.toDateString() === new Date().toDateString();
                          const timeStr = isToday
                            ? `Today at ${msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                            : `${msgDate.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })} at ${msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                          return (
                            <div
                              key={msg.id}
                              className={cn(
                                "flex",
                                msg.senderType === 'organiser' ? "justify-end" : "justify-start"
                              )}
                            >
                              <div className={cn(
                                "max-w-[75%] rounded-lg p-3",
                                msg.senderType === 'organiser'
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted"
                              )}>
                                <p className="text-xs font-medium mb-1 opacity-80">
                                  {msg.senderType === 'organiser' ? 'You (Organiser)' : selectedConversation.traderName}
                                </p>
                                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                <p className={cn(
                                  "text-[10px] mt-1",
                                  msg.senderType === 'organiser' ? "opacity-70" : "text-muted-foreground"
                                )}>
                                  {timeStr}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={messagesEndRef} />
                      </div>
                    </ScrollArea>
                    <div className="p-4 border-t">
                      <div className="flex gap-2">
                        <Textarea
                          placeholder={`Reply to ${selectedConversation.traderName}...`}
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          className="min-h-[60px] max-h-[120px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendReply();
                            }
                          }}
                          data-testid="input-reply"
                        />
                        <Button
                          onClick={handleSendReply}
                          disabled={sendingReply || !replyContent.trim()}
                          size="icon"
                          className="h-auto"
                          data-testid="button-send-reply"
                        >
                          {sendingReply ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                    <Mail className="h-16 w-16 text-muted-foreground/20 mb-4" />
                    <h3 className="font-semibold text-lg mb-2">Select a conversation</h3>
                    <p className="text-muted-foreground max-w-sm">
                      Click on a conversation from the list to view the message history and reply to the trader.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Dialog open={newConvoDialogOpen} onOpenChange={setNewConvoDialogOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Start New Conversation</DialogTitle>
                <DialogDescription>
                  Send a direct message to a trader. They will be notified.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Select Trader</Label>
                  <Select value={newConvoTraderId} onValueChange={setNewConvoTraderId}>
                    <SelectTrigger data-testid="select-convo-trader">
                      <SelectValue placeholder="Choose a trader..." />
                    </SelectTrigger>
                    <SelectContent>
                      {traders.map(t => (
                        <SelectItem key={t.id} value={t.id}>{t.businessName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input
                    placeholder="Enter message subject..."
                    value={newConvoSubject}
                    onChange={(e) => setNewConvoSubject(e.target.value)}
                    data-testid="input-new-convo-subject"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Message</Label>
                  <Textarea
                    placeholder="Type your message here..."
                    rows={5}
                    value={newConvoMessage}
                    onChange={(e) => setNewConvoMessage(e.target.value)}
                    data-testid="input-new-convo-message"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setNewConvoDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateConversation}
                  disabled={sendingReply || !newConvoTraderId || !newConvoSubject.trim() || !newConvoMessage.trim()}
                  data-testid="button-send-new-convo"
                >
                  {sendingReply ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Send Message
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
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

        <TabsContent value="booking-summaries" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <Card className="h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    Select Traders
                    <Badge variant="secondary">{selectedCount} selected</Badge>
                  </CardTitle>
                  <CardDescription>Choose which traders should receive their booking summary</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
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
                      <Input
                        id="bulkStartDate"
                        type="date"
                        value={bulkSummaryStartDate}
                        onChange={(e) => setBulkSummaryStartDate(e.target.value)}
                        data-testid="input-bulk-start-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bulkEndDate">To Date</Label>
                      <Input
                        id="bulkEndDate"
                        type="date"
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
              {conversationThreads.length === 0 ? (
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
                      <th className="text-left p-4 font-medium text-sm">Trader</th>
                      <th className="text-left p-4 font-medium text-sm">Last Activity</th>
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
                          setSelectedConversationId(thread.id);
                          const tabsEl = document.querySelector('[data-testid="tab-inbox"]') as HTMLElement;
                          tabsEl?.click();
                        }}
                      >
                        <td className="p-4">
                          <p className="font-medium text-sm">{thread.subject}</p>
                        </td>
                        <td className="p-4 text-sm">{thread.traderName || 'Unknown'}</td>
                        <td className="p-4 text-sm text-muted-foreground">
                          {new Date(thread.lastMessageAt).toLocaleString()}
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
      <Dialog open={bulkSummaryConfirmOpen} onOpenChange={setBulkSummaryConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Booking Summaries</DialogTitle>
            <DialogDescription>
              You are about to send personalised booking summaries to {selectedCount} trader{selectedCount !== 1 ? 's' : ''}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            <div className="rounded-lg border p-4 bg-muted/30">
              <p className="text-sm">
                <strong>Period:</strong>{' '}
                {bulkSummaryStartDate && new Date(bulkSummaryStartDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                {' - '}
                {bulkSummaryEndDate && new Date(bulkSummaryEndDate + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
              <p className="text-sm mt-1">
                <strong>Recipients:</strong> {selectedCount} trader{selectedCount !== 1 ? 's' : ''}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              Each trader will receive an in-app message with only their own bookings for this period. Traders with no bookings will not receive a message.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkSummaryConfirmOpen(false)} data-testid="button-cancel-bulk-summary">
              Cancel
            </Button>
            <Button onClick={handleSendBulkSummary} disabled={sendingBulkSummary} data-testid="button-confirm-bulk-summary">
              {sendingBulkSummary ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              {sendingBulkSummary ? 'Sending...' : 'Send Summaries'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </OrganiserLayout>
  );
}
