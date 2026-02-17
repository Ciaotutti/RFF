import Layout from "@/components/Layout";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Mail,
  MailOpen,
  AlertTriangle,
  Bell,
  FileText,
  Send,
  Inbox,
  CheckCircle2,
  Clock,
  Filter,
  Reply,
  MessageSquare,
  Loader2,
  Plus
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TraderMessage, Message, Trader } from "@shared/schema";

interface TraderMessageWithDetails extends TraderMessage {
  message: Message;
}

const CATEGORY_ICONS: Record<string, typeof Mail> = {
  general: Mail,
  alert: AlertTriangle,
  reminder: Bell,
  document: FileText,
  promotion: Send,
};

const CATEGORY_COLORS: Record<string, string> = {
  general: "bg-blue-100 text-blue-700",
  alert: "bg-red-100 text-red-700",
  reminder: "bg-amber-100 text-amber-700",
  document: "bg-purple-100 text-purple-700",
  promotion: "bg-green-100 text-green-700",
};

export default function Messages() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedMessage, setSelectedMessage] = useState<TraderMessageWithDetails | null>(null);
  const [messageDialogOpen, setMessageDialogOpen] = useState(false);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [composeDialogOpen, setComposeDialogOpen] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const currentTraderId = traders.find(t => t.businessName === "The Artisan Baker")?.id || traders[0]?.id;

  const { data: messages = [] } = useQuery<TraderMessageWithDetails[]>({
    queryKey: ["/api/trader-messages", currentTraderId],
    queryFn: async () => {
      if (!currentTraderId) return [];
      const res = await fetch(`/api/trader-messages/${currentTraderId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentTraderId,
  });

  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["/api/trader-messages", currentTraderId, "count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/trader-messages/${currentTraderId}/count`);
      if (!res.ok) return 0;
      const data = await res.json();
      return data.count;
    },
    enabled: !!currentTraderId,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/trader-messages/${id}/read`, { method: 'PATCH' });
      if (!res.ok) throw new Error('Failed to mark as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trader-messages"] });
    },
  });

  const currentTrader = traders.find(t => t.id === currentTraderId);

  const handleSendToOrganiser = async (subject: string, content: string, isReply: boolean) => {
    if (!currentTrader || !subject.trim() || !content.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch('/api/organiser-notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'message',
          title: subject.trim(),
          content: content.trim(),
          traderId: currentTrader.id,
          traderName: currentTrader.businessName,
        }),
      });
      
      if (!res.ok) throw new Error('Failed to send message');
      
      toast({
        title: "Message Sent",
        description: "Your message has been sent to the organiser.",
      });
      
      if (isReply) {
        setReplyDialogOpen(false);
        setReplySubject('');
        setReplyContent('');
      } else {
        setComposeDialogOpen(false);
        setComposeSubject('');
        setComposeContent('');
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/organiser-notifications"] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const openReplyDialog = () => {
    if (selectedMessage) {
      setReplySubject(`Re: ${selectedMessage.message.subject}`);
      setReplyContent('');
      setMessageDialogOpen(false);
      setReplyDialogOpen(true);
    }
  };

  const filteredMessages = messages.filter(tm => {
    const matchesSearch = tm.message.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          tm.message.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || tm.message.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || 
                          (filterStatus === 'unread' && !tm.isRead) || 
                          (filterStatus === 'read' && tm.isRead);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const openMessage = (tm: TraderMessageWithDetails) => {
    setSelectedMessage(tm);
    setMessageDialogOpen(true);
    if (!tm.isRead) {
      markAsReadMutation.mutate(tm.id);
    }
  };

  const getCategoryIcon = (category: string) => {
    const Icon = CATEGORY_ICONS[category] || Mail;
    return Icon;
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return d.toLocaleDateString([], { weekday: 'short' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const readCount = messages.filter(m => m.isRead).length;
  const alertCount = messages.filter(m => m.message.category === 'alert' && !m.isRead).length;

  return (
    <Layout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Inbox</h1>
          <p className="text-muted-foreground mt-1">Messages from organisers and announcements</p>
        </div>
        <Button onClick={() => setComposeDialogOpen(true)} data-testid="button-contact-organiser">
          <Plus className="h-4 w-4 mr-2" />
          Contact Organiser
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Inbox className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-messages">{messages.length}</p>
              <p className="text-xs text-muted-foreground">Total Messages</p>
            </div>
          </CardContent>
        </Card>
        <Card className={unreadCount > 0 ? "bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20" : ""}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-unread">{unreadCount}</p>
              <p className="text-xs text-muted-foreground">Unread</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-read">{readCount}</p>
              <p className="text-xs text-muted-foreground">Read</p>
            </div>
          </CardContent>
        </Card>
        <Card className={alertCount > 0 ? "bg-gradient-to-br from-red-50 to-red-100 border-red-200" : ""}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-alerts">{alertCount}</p>
              <p className="text-xs text-muted-foreground">Unread Alerts</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <CardTitle className="text-lg">Messages</CardTitle>
            <div className="flex gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search messages..." 
                  className="pl-10 w-[200px]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search-messages"
                />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="w-[130px]" data-testid="filter-category">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="alert">Alerts</SelectItem>
                  <SelectItem value="reminder">Reminders</SelectItem>
                  <SelectItem value="document">Documents</SelectItem>
                  <SelectItem value="promotion">Promotions</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[120px]" data-testid="filter-status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="unread">Unread</SelectItem>
                  <SelectItem value="read">Read</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredMessages.length === 0 ? (
            <div className="py-16 text-center">
              <Inbox className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium mb-2">No Messages</h3>
              <p className="text-muted-foreground">
                {messages.length === 0 
                  ? "You haven't received any messages yet." 
                  : "No messages match your filters."}
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[500px]">
              <div className="divide-y">
                {filteredMessages.map((tm) => {
                  const CategoryIcon = getCategoryIcon(tm.message.category);
                  return (
                    <button
                      key={tm.id}
                      onClick={() => openMessage(tm)}
                      className={cn(
                        "w-full p-4 text-left hover:bg-muted/50 transition-colors flex gap-4 items-start",
                        !tm.isRead && "bg-primary/5"
                      )}
                      data-testid={`message-${tm.id}`}
                    >
                      <div className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center flex-shrink-0",
                        CATEGORY_COLORS[tm.message.category] || "bg-gray-100 text-gray-700"
                      )}>
                        <CategoryIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2 min-w-0">
                            {!tm.isRead && (
                              <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                            )}
                            <h4 className={cn(
                              "text-sm truncate",
                              !tm.isRead ? "font-semibold" : "font-medium"
                            )}>
                              {tm.message.subject}
                            </h4>
                          </div>
                          <span className="text-xs text-muted-foreground flex-shrink-0">
                            {formatDate(tm.message.sentAt)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {tm.message.content}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {tm.message.category}
                          </Badge>
                          {tm.isRead ? (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <MailOpen className="h-3 w-3" /> Read
                            </span>
                          ) : (
                            <span className="text-xs text-primary flex items-center gap-1">
                              <Mail className="h-3 w-3" /> New
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <Dialog open={messageDialogOpen} onOpenChange={setMessageDialogOpen}>
        <DialogContent className="max-w-2xl">
          {selectedMessage && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <Badge className={CATEGORY_COLORS[selectedMessage.message.category]}>
                    {selectedMessage.message.category}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {new Date(selectedMessage.message.sentAt).toLocaleString()}
                  </span>
                </div>
                <DialogTitle className="text-xl">{selectedMessage.message.subject}</DialogTitle>
              </DialogHeader>
              <div className="py-4">
                <div className="border rounded-lg p-6 bg-muted/30 whitespace-pre-wrap min-h-[200px]">
                  {selectedMessage.message.content}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setMessageDialogOpen(false)}>
                  Close
                </Button>
                <Button onClick={openReplyDialog} data-testid="button-reply-message">
                  <Reply className="h-4 w-4 mr-2" />
                  Reply
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Reply to Organiser</DialogTitle>
            <DialogDescription>
              Send a reply regarding this message. The organiser will receive it in their notifications.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reply-subject">Subject</Label>
              <Input
                id="reply-subject"
                value={replySubject}
                onChange={(e) => setReplySubject(e.target.value)}
                data-testid="input-reply-subject"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reply-content">Message</Label>
              <Textarea
                id="reply-content"
                placeholder="Type your reply here..."
                rows={5}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                data-testid="input-reply-content"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyDialogOpen(false)} data-testid="button-cancel-reply">
              Cancel
            </Button>
            <Button 
              onClick={() => handleSendToOrganiser(replySubject, replyContent, true)}
              disabled={sendingMessage || !replySubject.trim() || !replyContent.trim()}
              data-testid="button-send-reply"
            >
              {sendingMessage ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Send Reply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={composeDialogOpen} onOpenChange={setComposeDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Contact Organiser</DialogTitle>
            <DialogDescription>
              Send a message to the organiser. They will receive it in their notifications.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="compose-subject">Subject</Label>
              <Input
                id="compose-subject"
                placeholder="Enter message subject..."
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                data-testid="input-compose-subject"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="compose-content">Message</Label>
              <Textarea
                id="compose-content"
                placeholder="Type your message here..."
                rows={5}
                value={composeContent}
                onChange={(e) => setComposeContent(e.target.value)}
                data-testid="input-compose-content"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setComposeDialogOpen(false)} data-testid="button-cancel-compose">
              Cancel
            </Button>
            <Button 
              onClick={() => handleSendToOrganiser(composeSubject, composeContent, false)}
              disabled={sendingMessage || !composeSubject.trim() || !composeContent.trim()}
              data-testid="button-send-compose"
            >
              {sendingMessage ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Send Message
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
