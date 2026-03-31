import Layout from "@/components/Layout";
import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Mail,
  Send,
  Inbox,
  Plus,
  MessageSquare,
  MessageCircle,
  Loader2,
  ArrowLeft,
  Search
} from "lucide-react";
import type { ConversationThread, ConversationMessage } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

interface ThreadWithTraderName extends ConversationThread {
  traderName: string;
}

export default function Messages() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [composeDialogOpen, setComposeDialogOpen] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentTraderId = user?.entityId;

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
    if (!currentTraderId || !composeSubject.trim() || !composeContent.trim()) return;
    
    setSendingMessage(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          traderId: currentTraderId,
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
      return d.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return d.toLocaleDateString("en-GB", { weekday: 'short' });
    }
    return d.toLocaleDateString("en-GB", { month: 'short', day: 'numeric' });
  };

  const formatMessageTime = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) {
      return `Today at ${d.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' })}`;
    } else if (isYesterday) {
      return `Yesterday at ${d.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' })}`;
    }
    return `${d.toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' })} at ${d.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' })}`;
  };

  const unreadCount = threads.reduce((acc, t) => acc + t.traderUnreadCount, 0);

  return (
    <Layout>
      <div className="bg-primary/5 border-l-4 border-primary rounded-lg p-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground">Messages</h1>
            <p className="text-muted-foreground mt-1">Conversations with organisers</p>
          </div>
          <Button onClick={() => setComposeDialogOpen(true)} data-testid="button-contact-organiser" className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Message
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col lg:grid lg:grid-cols-3 h-[calc(100dvh-14rem)] min-h-[400px]">
          <div className={cn(
            "border-r flex flex-col overflow-hidden",
            selectedThreadId ? "hidden lg:flex" : "flex"
          )}>
            <div className="p-3 border-b">
              <CardTitle className="text-sm flex items-center gap-2 mb-2">
                <MessageCircle className="h-4 w-4" />
                Conversations
              </CardTitle>
              <p className="text-xs text-muted-foreground mb-2" data-testid="text-thread-summary">
                {threads.length} thread{threads.length !== 1 ? 's' : ''}{unreadCount > 0 ? ` • ${unreadCount} unread` : ''}
              </p>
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
                    <div
                      key={thread.id}
                      onClick={() => setSelectedThreadId(thread.id)}
                      className={cn(
                        "p-4 cursor-pointer hover:bg-muted/50 transition-colors",
                        thread.traderUnreadCount > 0 && "bg-primary/5 border-l-2 border-l-primary",
                        selectedThreadId === thread.id && "bg-muted"
                      )}
                      data-testid={`thread-${thread.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                              ORG
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className={cn("text-sm truncate", thread.traderUnreadCount > 0 && "font-semibold")}>
                              Organiser
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{thread.subject}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(thread.lastMessageAt)}
                          </span>
                          {thread.traderUnreadCount > 0 && (
                            <Badge variant="default" className="text-xs h-5 min-w-5 px-1.5">
                              {thread.traderUnreadCount}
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

          <div className={cn(
            "lg:col-span-2 flex flex-col overflow-hidden",
            selectedThreadId ? "flex" : "hidden lg:flex"
          )}>
            {selectedThread ? (
              <>
                <div className="p-4 border-b flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="lg:hidden shrink-0 h-8 w-8"
                    onClick={() => setSelectedThreadId(null)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      ORG
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{selectedThread.subject}</h3>
                    <p className="text-sm text-muted-foreground">Organiser</p>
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
                            {msg.senderType === 'trader' ? 'You' : (msg.senderName || 'Organiser')}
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
                <div className="p-3 border-t shrink-0 bg-card">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Type your message..."
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      className="min-h-[48px] max-h-[100px] resize-none"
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
                      className="h-auto shrink-0"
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
