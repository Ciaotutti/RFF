import Layout from "@/components/Layout";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { 
  Bell, 
  Calendar, 
  FileText, 
  MessageSquare, 
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
  Settings,
  BellOff
} from "lucide-react";

interface Notification {
  id: string;
  type: 'booking' | 'document' | 'message' | 'announcement' | 'reminder';
  title: string;
  description: string;
  time: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high';
  actionUrl?: string;
}

const getIcon = (type: Notification['type']) => {
  switch (type) {
    case 'booking': return Calendar;
    case 'document': return FileText;
    case 'message': return MessageSquare;
    case 'announcement': return Bell;
    case 'reminder': return Clock;
    default: return Bell;
  }
};

const getIconColor = (type: Notification['type']) => {
  switch (type) {
    case 'booking': return 'bg-blue-100 text-blue-600';
    case 'document': return 'bg-amber-100 text-amber-600';
    case 'message': return 'bg-green-100 text-green-600';
    case 'announcement': return 'bg-purple-100 text-purple-600';
    case 'reminder': return 'bg-orange-100 text-orange-600';
    default: return 'bg-gray-100 text-gray-600';
  }
};

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState('all');

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'all') return true;
    if (activeTab === 'unread') return !n.read;
    return n.type === activeTab;
  });

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground flex items-center gap-3">
            Notifications
            {unreadCount > 0 && (
              <Badge className="bg-primary text-primary-foreground">{unreadCount} new</Badge>
            )}
          </h1>
          <p className="text-muted-foreground mt-1">Stay updated with alerts and announcements</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={markAllAsRead} disabled={unreadCount === 0} data-testid="button-mark-all-read">
            <Check className="h-4 w-4 mr-2" />
            Mark all read
          </Button>
          <Button variant="ghost" size="icon" aria-label="Settings" data-testid="button-settings">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Bell className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-total-notifications">{notifications.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-unread-notifications">{unreadCount}</p>
              <p className="text-xs text-muted-foreground">Unread</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-high-priority">{notifications.filter(n => n.priority === 'high' && !n.read).length}</p>
              <p className="text-xs text-muted-foreground">High Priority</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold" data-testid="text-read-notifications">{notifications.filter(n => n.read).length}</p>
              <p className="text-xs text-muted-foreground">Read</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/50 flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="all" className="relative" data-testid="tab-all">
            All
          </TabsTrigger>
          <TabsTrigger value="unread" className="relative" data-testid="tab-unread">
            Unread
            {unreadCount > 0 && (
              <span className="ml-1.5 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="announcement" data-testid="tab-announcements">Announcements</TabsTrigger>
          <TabsTrigger value="booking" data-testid="tab-bookings">Bookings</TabsTrigger>
          <TabsTrigger value="document" data-testid="tab-documents">Documents</TabsTrigger>
          <TabsTrigger value="message" data-testid="tab-messages">Messages</TabsTrigger>
        </TabsList>

        <Card>
          <CardContent className="p-0">
            <div className="p-12 text-center">
              <BellOff className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="font-medium text-muted-foreground">No notifications</p>
              <p className="text-sm text-muted-foreground">You're all caught up!</p>
            </div>
          </CardContent>
        </Card>
      </Tabs>
    </Layout>
  );
}
