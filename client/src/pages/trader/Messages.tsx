import Layout from "@/components/Layout";
import { useState, useEffect, useRef } from "react";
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
  Mail,
  Send,
  Inbox,
  Plus,
  MessageSquare,
  Loader2,
  ArrowLeft,
  Search
} from "lucide-react";
import type { Trader, ConversationThread, ConversationMessage } from "@shared/schema";

interface ThreadWithTraderName extends ConversationThread {
  traderName: string;
}

export default function Messages() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [composeDialogOpen, setComposeDialogOpen] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const currentTraderId = traders.find(t => t.businessName === "The Artisan Baker")?.id || traders[0]?.id;
  const currentTrader = traders.find(t => t.id === currentTraderId);

  const { data: threads = [] } = useQuery<ThreadWithTraderName[]>({
    queryKey: ["/api/conversations/trader", currentTraderId],
    queryFn: async () => {
      if (!currentTraderId) return [];
      const res = await fetch(`/api/conversations/trader/${currentTraderId}`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentTraderId,
    refetchInterval: 30000,
  });

  const { data: threadMessages = [] } = useQuery<ConversationMessage[]>({
    queryKey: ["/api/conversations", selectedThreadId, "messages"],
    queryFn: async () => {
      if (!selectedThreadId) return [];
      const res = await fetch(`/api/conversations/${selectedThreadId}/messages`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedThreadId,
    refetchInterval: 10000,
  });

  const selectedThread = threads.find(t => t.id === selectedThreadId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadMessages]);

  useEffect(() => {
    if (selectedThreadId && selectedThread && selectedThread.traderUnreadCount > 0) {
      fetch(`/api/conversations/${selectedThreadId}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ side: 'trader' }),
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/conversations/trader", currentTraderId] });
      });
    }
  }, [selectedThreadId]);

  const handleNewConversation = async () => {
    if (!currentTrader || !composeSubject.trim() || !composeContent.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId: currentTrader.id,
          subject: composeSubject.trim(),
          message: composeContent.trim(),
          senderType: 'trader',
        }),
      });
      
      if (!res.ok) throw new Error('Failed to send message');
      const data = await res.json();
      
      toast({
        title: "Message Sent",
        description: "Your message has been sent to the organiser.",
      });
      
      setComposeDialogOpen(false);
      setComposeSubject('');
      setComposeContent('');
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/trader", currentTraderId] });
      setSelectedThreadId(data.thread.id);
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

  const handleSendReply = async () => {
    if (!selectedThreadId || !replyContent.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch(`/api/conversations/${selectedThreadId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderType: 'trader',
          content: replyContent.trim(),
        }),
      });
      
      if (!res.ok) throw new Error('Failed to send reply');
      
      setReplyContent('');
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedThreadId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/trader", currentTraderId] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reply. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const filteredThreads = threads.filter(t =>
    t.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

  const formatMessageTime = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) {
      return `Today at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (isYesterday) {
      return `Yesterday at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return `${d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  const unreadCount = threads.reduce((acc, t) => acc + t.traderUnreadCount, 0);

  return (
    <Layout>
      <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Messages</h1>
            <p className="text-muted-foreground mt-1">Conversations with organisers</p>
          </div>
          <Button onClick={() => setComposeDialogOpen(true)} data-testid="button-contact-organiser">
            <Plus className="h-4 w-4 mr-2" />
            New Message
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <MessageSquare className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-conversations">{threads.length}</p>
              <p className="text-xs text-muted-foreground">Conversations</p>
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
              <Inbox className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-messages">
                {threads.reduce((acc, t) => acc + (t.traderUnreadCount + t.organiserUnreadCount >= 0 ? 1 : 0), 0)}
              </p>
              <p className="text-xs text-muted-foreground">Active Threads</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden border-l-4 border-primary/20">
        <div className="grid grid-cols-1 lg:grid-cols-3 h-[calc(100dvh-16rem)] min-h-[400px] lg:h-[600px]">
          {/* Thread List */}
          <div className={cn(
            "border-r flex flex-col",
            selectedThreadId ? "hidden lg:flex" : "flex"
          )}>
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search conversations..." 
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search-messages"
                />
              </div>
            </div>
            <ScrollArea className="flex-1">
              {filteredThreads.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground">No conversations yet</p>
                  <p className="text-sm text-muted-foreground/70">Send a message to start a conversation</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredThreads.map((thread) => (
                    <button
                      key={thread.id}
                      onClick={() => setSelectedThreadId(thread.id)}
                      className={cn(
                        "w-full p-4 text-left hover:bg-muted/50 transition-colors",
                        selectedThreadId === thread.id && "bg-muted",
                        thread.traderUnreadCount > 0 && "bg-primary/5"
                      )}
                      data-testid={`thread-${thread.id}`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          {thread.traderUnreadCount > 0 && (
                            <div className="h-2 w-2 rounded-full bg-primary flex-shrink-0" />
                          )}
                          <h4 className={cn(
                            "text-sm truncate",
                            thread.traderUnreadCount > 0 ? "font-semibold" : "font-medium"
                          )}>
                            {thread.subject}
                          </h4>
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatDate(thread.lastMessageAt)}
                        </span>
                      </div>
                      {thread.traderUnreadCount > 0 && (
                        <Badge variant="default" className="text-xs mt-1">
                          {thread.traderUnreadCount} new
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Message View */}
          <div className={cn(
            "lg:col-span-2 flex flex-col",
            selectedThreadId ? "flex" : "hidden lg:flex"
          )}>
            {selectedThread ? (
              <>
                <div className="p-4 border-b flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="lg:hidden"
                    onClick={() => setSelectedThreadId(null)}
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{selectedThread.subject}</h3>
                    <p className="text-sm text-muted-foreground">Conversation with Organiser</p>
                  </div>
                </div>
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-4">
                    {threadMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex",
                          msg.senderType === 'trader' ? "justify-end" : "justify-start"
                        )}
                      >
                        <div className={cn(
                          "max-w-[75%] rounded-lg p-3",
                          msg.senderType === 'trader' 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted"
                        )}>
                          <p className="text-xs font-medium mb-1 opacity-80">
                            {msg.senderType === 'trader' ? 'You' : 'Organiser'}
                          </p>
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          <p className={cn(
                            "text-[10px] mt-1",
                            msg.senderType === 'trader' ? "opacity-70" : "text-muted-foreground"
                          )}>
                            {formatMessageTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
                <div className="p-4 border-t">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type your message..."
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
                      disabled={sendingMessage || !replyContent.trim()}
                      size="icon"
                      className="h-auto"
                      data-testid="button-send-reply"
                    >
                      {sendingMessage ? (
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
                  Choose a conversation from the list or start a new one.
                </p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* New Conversation Dialog */}
      <Dialog open={composeDialogOpen} onOpenChange={setComposeDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>New Message to Organiser</DialogTitle>
            <DialogDescription>
              Start a new conversation. The organiser will be notified.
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
              onClick={handleNewConversation}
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
