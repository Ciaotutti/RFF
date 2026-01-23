import MarketManagerLayout from "@/components/MarketManagerLayout";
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
import { 
  Send, 
  MessageSquare, 
  Clock, 
  AlertTriangle,
  Cloud,
  CheckCircle2,
  Zap,
  Bell,
  MessageCircle,
  Loader2
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { MarketBroadcast, TraderMarketInvitation } from "@shared/schema";
import { format } from "date-fns";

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
  
  const [selectedMessage, setSelectedMessage] = useState<QuickMessage | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [customUrgency, setCustomUrgency] = useState<"normal" | "urgent" | "emergency">("normal");
  const [sendMethod, setSendMethod] = useState<"sms" | "push" | "whatsapp" | "all">("all");

  const { data: invitations = [] } = useQuery<TraderMarketInvitation[]>({
    queryKey: ["/api/invitations/market", marketId],
    queryFn: async () => {
      const res = await fetch(`/api/invitations/market/${marketId}`);
      if (!res.ok) throw new Error("Failed to fetch invitations");
      const all = await res.json();
      return all.filter((inv: TraderMarketInvitation) => inv.status === 'accepted');
    },
    enabled: !!marketId,
  });

  const { data: broadcasts = [], isLoading: broadcastsLoading } = useQuery<MarketBroadcast[]>({
    queryKey: ["/api/markets", marketId, "broadcasts"],
    queryFn: async () => {
      const res = await fetch(`/api/markets/${marketId}/broadcasts`);
      if (!res.ok) throw new Error("Failed to fetch broadcasts");
      return res.json();
    },
    enabled: !!marketId,
  });

  const sendBroadcastMutation = useMutation({
    mutationFn: async (data: { message: string; channel: string; urgency: string }) => {
      const res = await fetch(`/api/markets/${marketId}/broadcasts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: data.message,
          recipientGroup: "all",
          channel: data.channel,
          urgency: data.urgency
        }),
      });
      if (!res.ok) throw new Error("Failed to send broadcast");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets", marketId, "broadcasts"] });
      setSelectedMessage(null);
      setCustomMessage("");
      toast({
        title: "Message sent!",
        description: `Your message has been sent to ${recipientCount} traders.`,
      });
    },
    onError: () => {
      toast({
        title: "Failed to send message",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  const recipientCount = invitations.length;
  const messageToSend = selectedMessage?.message || customMessage;
  const urgency = selectedMessage?.urgency || customUrgency;

  const handleSend = () => {
    if (!messageToSend.trim()) return;
    sendBroadcastMutation.mutate({
      message: messageToSend,
      channel: sendMethod,
      urgency: urgency,
    });
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'whatsapp': return <MessageCircle className="h-3 w-3 text-green-500" />;
      case 'sms': return <MessageSquare className="h-3 w-3 text-blue-500" />;
      case 'push': return <Bell className="h-3 w-3 text-purple-500" />;
      default: return <Zap className="h-3 w-3 text-amber-500" />;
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
                  <span>SMS limit: 160 characters</span>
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
                <div className="space-y-3">
                  <Label>Delivery Channel</Label>
                  <div className="space-y-2">
                    {[
                      { value: "all", label: "All Channels (Best Reach)", icon: Zap, color: "text-amber-500" },
                      { value: "whatsapp", label: "WhatsApp Broadcast", icon: MessageCircle, color: "text-green-500" },
                      { value: "sms", label: "SMS Only", icon: MessageSquare, color: "text-blue-500" },
                      { value: "push", label: "Push Notification Only", icon: Bell, color: "text-purple-500" },
                    ].map((option) => (
                      <label 
                        key={option.value}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                          sendMethod === option.value ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                        )}
                      >
                        <input
                          type="radio"
                          name="sendMethod"
                          value={option.value}
                          checked={sendMethod === option.value}
                          onChange={(e) => setSendMethod(e.target.value as any)}
                          className="sr-only"
                        />
                        <div className={cn(
                          "w-8 h-8 rounded-full border flex items-center justify-center bg-background",
                          sendMethod === option.value ? "border-primary ring-1 ring-primary" : "border-muted"
                        )}>
                          <option.icon className={cn("h-4 w-4", option.color)} />
                        </div>
                        <div className="flex-1">
                          <span className="text-sm font-medium block">{option.label}</span>
                          {option.value === "whatsapp" && (
                            <span className="text-xs text-muted-foreground">Sent to trader's verified number</span>
                          )}
                        </div>
                        {sendMethod === option.value && (
                          <div className="w-2 h-2 rounded-full bg-primary" />
                        )}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Recipients</span>
                    <span className="font-medium">{recipientCount} traders</span>
                  </div>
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
                  disabled={!messageToSend.trim() || sendBroadcastMutation.isPending}
                  onClick={handleSend}
                  data-testid="button-send-message"
                >
                  {sendBroadcastMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send to {recipientCount} Traders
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
