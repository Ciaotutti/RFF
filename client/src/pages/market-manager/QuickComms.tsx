import MarketManagerLayout from "@/components/MarketManagerLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Send, 
  MessageSquare, 
  Users, 
  Clock, 
  AlertTriangle,
  Cloud,
  CheckCircle2,
  Zap,
  Bell,
  ChevronRight,
  MessageCircle
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface QuickMessage {
  id: string;
  label: string;
  message: string;
  icon: React.ElementType;
  color: string;
}

interface SentMessage {
  id: string;
  message: string;
  recipients: string;
  time: string;
  status: "sent" | "delivered" | "failed";
  channel?: "sms" | "push" | "whatsapp";
}

const quickMessages: QuickMessage[] = [
  { 
    id: "weather", 
    label: "Weather Alert", 
    message: "Rain starting soon - please cover your stalls and secure loose items.", 
    icon: Cloud, 
    color: "bg-blue-500" 
  },
  { 
    id: "closing", 
    label: "Closing Soon", 
    message: "Market closes in 30 minutes. Please start wrapping up and prepare for pack-down.", 
    icon: Clock, 
    color: "bg-amber-500" 
  },
  { 
    id: "emergency", 
    label: "Emergency Alert", 
    message: "Please stay calm and follow staff instructions. More information coming shortly.", 
    icon: AlertTriangle, 
    color: "bg-red-500" 
  },
  { 
    id: "power", 
    label: "Power Update", 
    message: "Temporary power outage in Section B. Electrician on site, estimated fix: 20 mins.", 
    icon: Zap, 
    color: "bg-purple-500" 
  },
];

const traderGroups = [
  { id: "all", label: "All Traders", count: 32 },
  { id: "checked-in", label: "Checked-In Only", count: 24 },
  { id: "food", label: "Food & Drink", count: 12 },
  { id: "retail", label: "Retail & Crafts", count: 14 },
  { id: "section-a", label: "Section A", count: 8 },
  { id: "section-b", label: "Section B", count: 8 },
  { id: "section-c", label: "Section C", count: 8 },
];

export default function QuickComms() {
  const [selectedMessage, setSelectedMessage] = useState<QuickMessage | null>(null);
  const [customMessage, setCustomMessage] = useState("");
  const [selectedGroups, setSelectedGroups] = useState<string[]>(["all"]);
  const [sendMethod, setSendMethod] = useState<"sms" | "push" | "whatsapp" | "all">("all");

  const sentMessages: SentMessage[] = [
    { id: "1", message: "Rain starting soon - please cover your stalls and secure loose items.", recipients: "All Traders (32)", time: "10:30 AM", status: "delivered", channel: "whatsapp" },
    { id: "2", message: "Welcome to today's market! Please check in at the manager station.", recipients: "All Traders (32)", time: "08:00 AM", status: "delivered", channel: "push" },
    { id: "3", message: "Reminder: Food traders - health inspector visiting today at 11am.", recipients: "Food & Drink (12)", time: "Yesterday", status: "delivered", channel: "sms" },
  ];

  const toggleGroup = (groupId: string) => {
    if (groupId === "all") {
      setSelectedGroups(["all"]);
    } else {
      const newGroups = selectedGroups.includes(groupId)
        ? selectedGroups.filter(g => g !== groupId)
        : [...selectedGroups.filter(g => g !== "all"), groupId];
      setSelectedGroups(newGroups.length ? newGroups : ["all"]);
    }
  };

  const messageToSend = selectedMessage?.message || customMessage;
  const recipientCount = selectedGroups.includes("all") 
    ? 32 
    : traderGroups.filter(g => selectedGroups.includes(g.id)).reduce((sum, g) => sum + g.count, 0);

  return (
    <MarketManagerLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground" data-testid="text-page-title">
            Quick Communications
          </h1>
          <p className="text-muted-foreground mt-1">Send instant notifications to traders via SMS or push notification</p>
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Select Recipients
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {traderGroups.map((group) => (
                    <button
                      key={group.id}
                      onClick={() => toggleGroup(group.id)}
                      className={cn(
                        "px-4 py-2 rounded-full text-sm font-medium transition-all border",
                        selectedGroups.includes(group.id)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted text-muted-foreground border-transparent hover:border-primary/50"
                      )}
                      data-testid={`group-${group.id}`}
                    >
                      {group.label}
                      <span className="ml-2 opacity-70">({group.count})</span>
                    </button>
                  ))}
                </div>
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
                </div>

                <Button 
                  className="w-full gap-2" 
                  size="lg"
                  disabled={!messageToSend.trim()}
                  data-testid="button-send-message"
                >
                  <Send className="h-4 w-4" />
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
                <div className="space-y-3">
                  {sentMessages.map((msg) => (
                    <div key={msg.id} className="p-3 rounded-lg bg-muted/50 space-y-2">
                      <p className="text-sm line-clamp-2">{msg.message}</p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          {msg.channel === 'whatsapp' && <MessageCircle className="h-3 w-3 text-green-500" />}
                          {msg.channel === 'sms' && <MessageSquare className="h-3 w-3 text-blue-500" />}
                          {msg.channel === 'push' && <Bell className="h-3 w-3 text-purple-500" />}
                          {msg.recipients}
                        </span>
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-green-500" />
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MarketManagerLayout>
  );
}
