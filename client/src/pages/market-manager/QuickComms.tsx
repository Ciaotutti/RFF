import MarketManagerLayout from "@/components/MarketManagerLayout";
import { useWriteDisabled } from "@/hooks/useMarketStartGate";
import { throwIfFetchFailed } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  Send, 
  MessageSquare,
  Clock, 
  AlertTriangle,
  Cloud,
  CheckCircle2,
  Zap,
  Bell,
  Loader2,
  ChevronDown,
  Users
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { MarketBroadcast, TraderMarketInvitation, Market } from "@shared/schema";
import { format } from "date-fns";

interface EnrichedInvitation extends TraderMarketInvitation {
  traderBusinessName: string | null;
  traderContactName: string | null;
}

interface QuickMessage {
  id: string;
  label: string;
  message: string;
  icon: React.ElementType;
  color: string;
  urgency: "normal" | "urgent" | "emergency";
}

const quickMessages: QuickMessage[] = [
  { 
    id: "weather", 
    label: "Weather Alert", 
    message: "Rain starting soon - please cover your stalls and secure loose items.", 
    icon: Cloud, 
    color: "bg-blue-500",
    urgency: "urgent"
  },
  { 
    id: "closing", 
    label: "Closing Soon", 
    message: "Market closes in 30 minutes. Please start wrapping up and prepare for pack-down.", 
    icon: Clock, 
    color: "bg-amber-500",
    urgency: "normal"
  },
  { 
    id: "emergency", 
    label: "Emergency Alert", 
    message: "Please stay calm and follow staff instructions. More information coming shortly.", 
    icon: AlertTriangle, 
    color: "bg-red-500",
    urgency: "emergency"
  },
  { 
    id: "power", 
    label: "Power Update", 
    message: "Temporary power outage in Section B. Electrician on site, estimated fix: 20 mins.", 
    icon: Zap, 
    color: "bg-purple-500",
    urgency: "urgent"
  },
];

export default function QuickComms() {
  const { marketId } = useParams<{ marketId: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const writeDisabled = useWriteDisabled();
  
  const [selectedMessage, setSelectedMessage] = useState<QuickMessage | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [customUrgency, setCustomUrgency] = useState<"normal" | "urgent" | "emergency">("normal");
  const [selectedTraderIds, setSelectedTraderIds] = useState<Set<string>>(new Set());
  const [recipientListOpen, setRecipientListOpen] = useState(false);
  const sendMethod = "push";

  const { data: market } = useQuery<Market>({
    queryKey: ["/api/markets", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch market");
      return res.json();
    },
    enabled: !!marketId,
  });

  const { data: invitations = [] } = useQuery<EnrichedInvitation[]>({
    queryKey: ["/api/invitations/market", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/market/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch invitations");
      const all: EnrichedInvitation[] = await res.json();
      return all.filter((inv) => inv.status === 'accepted');
    },
    enabled: !!marketId,
  });

  const acceptedTraderIds = invitations.map(inv => inv.traderId).sort().join(",");
  useEffect(() => {
    if (invitations.length > 0) {
      setSelectedTraderIds(new Set(invitations.map(inv => inv.traderId)));
    } else {
      setSelectedTraderIds(new Set());
    }
  }, [acceptedTraderIds]);

  const { data: broadcasts = [], isLoading: broadcastsLoading } = useQuery<MarketBroadcast[]>({
    queryKey: ["/api/markets", marketId, "broadcasts"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/broadcasts`);
      if (!res.ok) throw new Error("Failed to fetch broadcasts");
      return res.json();
    },
    enabled: !!marketId,
  });

  const selectedCount = selectedTraderIds.size;
  const allSelected = invitations.length > 0 && selectedCount === invitations.length;
  const noneSelected = selectedCount === 0;

  const toggleTrader = (traderId: string) => {
    setSelectedTraderIds(prev => {
      const next = new Set(prev);
      if (next.has(traderId)) {
        next.delete(traderId);
      } else {
        next.add(traderId);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedTraderIds(new Set());
    } else {
      setSelectedTraderIds(new Set(invitations.map(inv => inv.traderId)));
    }
  };

  const sendBroadcastMutation = useMutation({
    mutationFn: async (data: { message: string; channel: string; urgency: string; traderIds?: string[] }) => {
      const res = await fetch(`/api/markets/${marketId}/broadcasts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: data.message,
          recipientGroup: data.traderIds ? "selected" : "all",
          channel: data.channel,
          urgency: data.urgency,
          traderIds: data.traderIds,
        }),
      });
      await throwIfFetchFailed(res, "Failed to send broadcast");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "broadcasts"] });
      setSelectedMessage(null);
      setCustomMessage("");
      toast({
        title: "Message sent!",
        description: `Your message has been sent to ${selectedCount} traders.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const messageToSend = selectedMessage?.message || customMessage;
  const urgency = selectedMessage?.urgency || customUrgency;

  const handleSend = () => {
    if (!messageToSend.trim() || noneSelected) return;
    const traderIds = allSelected ? undefined : Array.from(selectedTraderIds);
    sendBroadcastMutation.mutate({
      message: messageToSend,
      channel: sendMethod,
      urgency: urgency,
      traderIds,
    });
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'push': return <Bell className="h-3 w-3 text-purple-500" />;
      default: return <Bell className="h-3 w-3 text-purple-500" />;
    }
  };

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
            Quick Communications
          </h1>
          <p className="text-muted-foreground mt-1">Send instant notifications to traders attending this market</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  Quick Messages
                </CardTitle>
                <CardDescription>Select a pre-written message for common situations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-3">
                  {quickMessages.map((msg) => (
                    <button
                      key={msg.id}
                      onClick={() => {
                        setSelectedMessage(selectedMessage?.id === msg.id ? null : msg);
                        setCustomMessage("");
                      }}
                      className={cn(
                        "p-4 rounded-lg border text-left transition-all hover:shadow-md",
                        selectedMessage?.id === msg.id 
                          ? "border-primary bg-primary/5 ring-2 ring-primary" 
                          : "border-border hover:border-primary/50"
                      )}
                      data-testid={`quick-msg-${msg.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", msg.color)}>
                          <msg.icon className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <p className="font-medium">{msg.label}</p>
                          <p className="text-sm text-muted-foreground line-clamp-1">{msg.message}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Custom Message
                </CardTitle>
                <CardDescription>Write your own message to send to traders</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea 
                  placeholder="Type your message here..."
                  className="min-h-[120px] resize-none"
                  value={selectedMessage ? selectedMessage.message : customMessage}
                  onChange={(e) => {
                    setCustomMessage(e.target.value);
                    setSelectedMessage(null);
                  }}
                  data-testid="textarea-custom-message"
                />
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{messageToSend.length} characters</span>
                </div>
                
                {!selectedMessage && (
                  <div className="space-y-2">
                    <Label>Message Urgency</Label>
                    <Select value={customUrgency} onValueChange={(v) => setCustomUrgency(v as any)}>
                      <SelectTrigger data-testid="select-urgency">
                        <SelectValue placeholder="Select urgency level" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal - Regular update</SelectItem>
                        <SelectItem value="urgent">Urgent - Time sensitive</SelectItem>
                        <SelectItem value="emergency">Emergency - Immediate action needed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Send Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-lg border border-primary bg-primary/5" data-testid="channel-push-notification">
                  <div className="w-8 h-8 rounded-full border border-primary ring-1 ring-primary flex items-center justify-center bg-background">
                    <Bell className="h-4 w-4 text-purple-500" />
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-medium block">Push Notification</span>
                    <span className="text-xs text-muted-foreground">
                      {allSelected ? "Sent to all traders via app notification" : `Sent to ${selectedCount} selected trader${selectedCount !== 1 ? "s" : ""} via app notification`}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50" data-testid="text-recipient-summary">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      Sending to {selectedCount} of {invitations.length} accepted trader{invitations.length !== 1 ? "s" : ""}
                      {market?.name ? ` for ${market.name}` : ""}
                    </div>
                  </div>

                  <Collapsible open={recipientListOpen} onOpenChange={setRecipientListOpen}>
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="sm" className="w-full justify-between px-3" data-testid="button-toggle-recipients">
                        <span className="text-sm">
                          {recipientListOpen ? "Hide" : "Show"} recipients
                        </span>
                        <ChevronDown className={cn("h-4 w-4 transition-transform", recipientListOpen && "rotate-180")} />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center justify-between px-1">
                          <button
                            onClick={toggleAll}
                            className="text-xs text-primary hover:underline font-medium"
                            data-testid="button-toggle-all"
                          >
                            {allSelected ? "Deselect All" : "Select All"}
                          </button>
                          <span className="text-xs text-muted-foreground">{selectedCount} selected</span>
                        </div>
                        <div className="max-h-[200px] overflow-y-auto space-y-1 border rounded-md p-2" data-testid="list-recipients">
                          {invitations.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-2">No accepted traders</p>
                          ) : (
                            invitations.map((inv) => (
                              <label
                                key={inv.id}
                                className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer"
                                data-testid={`recipient-trader-${inv.traderId}`}
                              >
                                <Checkbox
                                  checked={selectedTraderIds.has(inv.traderId)}
                                  onCheckedChange={() => toggleTrader(inv.traderId)}
                                  data-testid={`checkbox-trader-${inv.traderId}`}
                                />
                                <div className="flex-1 min-w-0">
                                  <span className="text-sm font-medium block truncate">
                                    {inv.traderBusinessName || "Unknown Business"}
                                  </span>
                                  {inv.traderContactName && (
                                    <span className="text-xs text-muted-foreground truncate block">
                                      {inv.traderContactName}
                                    </span>
                                  )}
                                </div>
                              </label>
                            ))
                          )}
                        </div>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Message length</span>
                    <span className="font-medium">{messageToSend.length} chars</span>
                  </div>
                  {urgency !== "normal" && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Urgency</span>
                      <Badge variant={urgency === "emergency" ? "destructive" : "secondary"}>
                        {urgency.charAt(0).toUpperCase() + urgency.slice(1)}
                      </Badge>
                    </div>
                  )}
                </div>

                <Button 
                  className="w-full gap-2" 
                  size="lg"
                  disabled={!messageToSend.trim() || noneSelected || sendBroadcastMutation.isPending || writeDisabled}
                  title={writeDisabled ? "Start the market to send messages" : undefined}
                  onClick={handleSend}
                  data-testid="button-send-message"
                >
                  {sendBroadcastMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send to {selectedCount} Trader{selectedCount !== 1 ? "s" : ""}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Recent Messages
                </CardTitle>
              </CardHeader>
              <CardContent>
                {broadcastsLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : broadcasts.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No messages sent yet today
                  </p>
                ) : (
                  <div className="space-y-3">
                    {broadcasts.slice(0, 5).map((broadcast) => (
                      <div key={broadcast.id} className="p-3 rounded-lg bg-muted/50 space-y-2">
                        <p className="text-sm line-clamp-2">{broadcast.message}</p>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            {getChannelIcon(broadcast.channel)}
                            {broadcast.recipientCount} traders
                          </span>
                          <span className="flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3 text-green-500" />
                            {format(new Date(broadcast.sentAt), "h:mm a")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
