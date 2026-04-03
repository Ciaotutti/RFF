import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  Send, Mail, Plus, Inbox, MessageCircle, Loader2, ArrowLeft
} from "lucide-react";
import type { Trader, ConversationThread, ConversationMessage } from "@shared/schema";

interface ThreadWithTraderName extends ConversationThread {
  traderName: string;
}

export interface BulkMessagingInboxProps {
  traders: Trader[];
  unreadInboxCount: number;
  initialConversationId?: string | null;
}

function formatMessageDate(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return date.toLocaleDateString("en-GB", { weekday: 'short' });
  } else {
    return date.toLocaleDateString("en-GB", { month: 'short', day: 'numeric' });
  }
}

export default function BulkMessagingInbox({ traders, unreadInboxCount, initialConversationId }: BulkMessagingInboxProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(initialConversationId ?? null);
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [newConvoDialogOpen, setNewConvoDialogOpen] = useState(false);
  const [newConvoTraderId, setNewConvoTraderId] = useState('');
  const [newConvoSubject, setNewConvoSubject] = useState('');
  const [newConvoMessage, setNewConvoMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversationThreads = [] } = useQuery<ThreadWithTraderName[]>({
    queryKey: ["/api/conversations/organiser"],
    queryFn: async () => {
      const res = await fetch('/api/conversations/organiser');
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 30000,
  });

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

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConversationId(initialConversationId);
    }
  }, [initialConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversationMsgs]);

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

      await throwIfFetchFailed(res, 'Failed to send reply');

      setReplyContent("");
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", selectedConversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations/organiser"] });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send reply. Please try again.";
      toast({
        title: "Error",
        description: message,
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

      await throwIfFetchFailed(res, 'Failed to create conversation');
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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to start conversation. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <>
      <div className="flex justify-end mb-2">
        <Button onClick={() => setNewConvoDialogOpen(true)} data-testid="button-new-conversation">
          <Plus className="h-4 w-4 mr-2" />
          New Conversation
        </Button>
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-col lg:grid lg:grid-cols-3 h-[calc(100dvh-24rem)] min-h-[300px] lg:h-[600px]">
          <div className={cn(
            "border-r flex flex-col overflow-hidden",
            selectedConversationId ? "hidden lg:flex" : "flex"
          )}>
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

          <div className={cn(
            "lg:col-span-2 flex flex-col overflow-hidden",
            selectedConversationId ? "flex" : "hidden lg:flex"
          )}>
            {selectedConversation ? (
              <>
                <div className="p-4 border-b flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden shrink-0 h-8 w-8"
                    onClick={() => setSelectedConversationId(null)}
                    data-testid="button-back-to-threads"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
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
                        ? `Today at ${msgDate.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' })}`
                        : `${msgDate.toLocaleDateString("en-GB", { day: 'numeric', month: 'short', year: 'numeric' })} at ${msgDate.toLocaleTimeString("en-GB", { hour: '2-digit', minute: '2-digit' })}`;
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
                              {msg.senderType === 'organiser' ? (msg.senderName || 'Organiser') : selectedConversation.traderName}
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
                <div className="p-3 border-t shrink-0 bg-card">
                  <div className="flex gap-2">
                    <Textarea
                      placeholder={`Reply to ${selectedConversation.traderName}...`}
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
                      disabled={sendingReply || !replyContent.trim()}
                      size="icon"
                      className="h-auto shrink-0"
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
    </>
  );
}
