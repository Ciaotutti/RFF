import Layout from "@/components/Layout";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { 
  Send, 
  Search, 
  MoreVertical, 
  Phone, 
  Video, 
  Paperclip,
  Image,
  Smile,
  CheckCheck,
  Clock
} from "lucide-react";

interface Message {
  id: string;
  content: string;
  sender: 'user' | 'other';
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
}

interface Conversation {
  id: string;
  name: string;
  role: string;
  lastMessage: string;
  time: string;
  unread: number;
  online: boolean;
  avatar: string;
}

const mockConversations: Conversation[] = [
  { id: '1', name: 'Sarah Thompson', role: 'Market Manager', lastMessage: 'Your stall has been confirmed for Saturday', time: '2m ago', unread: 2, online: true, avatar: 'ST' },
  { id: '2', name: 'Market Support', role: 'Support Team', lastMessage: 'Please upload your updated insurance', time: '1h ago', unread: 0, online: true, avatar: 'MS' },
  { id: '3', name: 'Events Team', role: 'Organiser', lastMessage: 'New market opportunity at Elephant Park', time: '3h ago', unread: 1, online: false, avatar: 'ET' },
  { id: '4', name: 'James Wilson', role: 'Site Coordinator', lastMessage: 'Setup time is 7am - please confirm', time: 'Yesterday', unread: 0, online: false, avatar: 'JW' },
  { id: '5', name: 'Accounts Team', role: 'Finance', lastMessage: 'Invoice #2847 has been processed', time: '2 days ago', unread: 0, online: false, avatar: 'AT' },
];

const mockMessages: Message[] = [
  { id: '1', content: "Hi! I wanted to confirm your stall allocation for this Saturday's market at King's Cross.", sender: 'other', timestamp: '10:30 AM', status: 'read' },
  { id: '2', content: "You've been assigned Stall #24, which is in the main food court area near the entrance.", sender: 'other', timestamp: '10:31 AM', status: 'read' },
  { id: '3', content: "That's great, thank you! Is there power available at that location?", sender: 'user', timestamp: '10:35 AM', status: 'read' },
  { id: '4', content: "Yes, all stalls in that section have 13A power outlets. You'll also have access to the shared water station nearby.", sender: 'other', timestamp: '10:38 AM', status: 'read' },
  { id: '5', content: "Perfect! What time should I arrive for setup?", sender: 'user', timestamp: '10:40 AM', status: 'read' },
  { id: '6', content: "Setup begins at 7:00 AM. The market opens to the public at 10:00 AM. Please make sure your vehicle is off-site by 9:30 AM.", sender: 'other', timestamp: '10:42 AM', status: 'read' },
  { id: '7', content: "Your stall has been confirmed for Saturday", sender: 'other', timestamp: '10:45 AM', status: 'delivered' },
];

export default function Messages() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation>(mockConversations[0]);
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    const message: Message = {
      id: Date.now().toString(),
      content: newMessage,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'sent'
    };
    
    setMessages([...messages, message]);
    setNewMessage('');
  };

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-3xl font-serif font-bold text-foreground">Messages</h1>
        <p className="text-muted-foreground mt-1">Communicate with organisers and support</p>
      </div>

      <Card className="h-[calc(100vh-220px)] overflow-hidden shadow-lg">
        <div className="flex h-full">
          <div className="w-80 border-r flex flex-col bg-muted/30">
            <div className="p-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search conversations..." 
                  className="pl-10 bg-background"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search-conversations"
                />
              </div>
            </div>
            
            <ScrollArea className="flex-1">
              <div className="p-2">
                {mockConversations.filter(c => 
                  c.name.toLowerCase().includes(searchQuery.toLowerCase())
                ).map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => setSelectedConversation(conversation)}
                    className={cn(
                      "w-full p-3 rounded-lg text-left transition-all duration-200 mb-1",
                      selectedConversation.id === conversation.id 
                        ? "bg-primary/10 border border-primary/20" 
                        : "hover:bg-muted"
                    )}
                    data-testid={`conversation-${conversation.id}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {conversation.avatar}
                          </AvatarFallback>
                        </Avatar>
                        {conversation.online && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-background" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-sm truncate">{conversation.name}</span>
                          <span className="text-xs text-muted-foreground">{conversation.time}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">{conversation.role}</p>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-muted-foreground truncate pr-2">{conversation.lastMessage}</p>
                          {conversation.unread > 0 && (
                            <Badge className="h-5 w-5 p-0 flex items-center justify-center rounded-full bg-primary text-xs">
                              {conversation.unread}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div className="flex-1 flex flex-col">
            <div className="h-16 border-b px-6 flex items-center justify-between bg-background">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {selectedConversation.avatar}
                    </AvatarFallback>
                  </Avatar>
                  {selectedConversation.online && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-green-500 rounded-full border-2 border-background" />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold">{selectedConversation.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.online ? 'Online' : 'Offline'} • {selectedConversation.role}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" data-testid="button-call">
                  <Phone className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" data-testid="button-video">
                  <Video className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" data-testid="button-more">
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <ScrollArea className="flex-1 p-6">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex",
                      message.sender === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[70%] rounded-2xl px-4 py-2.5 shadow-sm",
                        message.sender === 'user'
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted rounded-bl-md"
                      )}
                    >
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <div className={cn(
                        "flex items-center gap-1 mt-1",
                        message.sender === 'user' ? 'justify-end' : 'justify-start'
                      )}>
                        <span className={cn(
                          "text-xs",
                          message.sender === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                        )}>
                          {message.timestamp}
                        </span>
                        {message.sender === 'user' && (
                          message.status === 'read' ? (
                            <CheckCheck className="h-3.5 w-3.5 text-primary-foreground/70" />
                          ) : (
                            <Clock className="h-3 w-3 text-primary-foreground/70" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="border-t p-4 bg-background">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" className="text-muted-foreground" data-testid="button-attach">
                  <Paperclip className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-muted-foreground" data-testid="button-image">
                  <Image className="h-5 w-5" />
                </Button>
                <div className="flex-1 relative">
                  <Input
                    placeholder="Type a message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="pr-10"
                    data-testid="input-message"
                  />
                  <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground h-8 w-8">
                    <Smile className="h-5 w-5" />
                  </Button>
                </div>
                <Button onClick={handleSendMessage} size="icon" className="h-10 w-10 rounded-full" data-testid="button-send">
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </Layout>
  );
}