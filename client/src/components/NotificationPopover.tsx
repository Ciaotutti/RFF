import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, CheckCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string | Date;
  traderName?: string | null;
  traderId?: string | null;
  relatedId?: string | null;
}

export interface NotificationPopoverConfig {
  endpoints: {
    list: string;
    count: string;
    markRead: (id: string) => string;
    markAllRead: string;
  };
  queryKeys: {
    list: string[];
    count: string[];
  };
  enabled?: boolean;
  iconMap: Record<string, React.ReactNode>;
  onClickNotification: (notification: NotificationItem, navigate: (path: string) => void) => void;
  showTraderName?: boolean;
  buttonClassName?: string;
  buttonTestId?: string;
  stopPropagation?: boolean;
}

function formatTime(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-GB");
}

export default function NotificationPopover({ config }: { config: NotificationPopoverConfig }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: notifications = [] } = useQuery<NotificationItem[]>({
    queryKey: config.queryKeys.list,
    queryFn: async () => {
      const res = await fetch(config.endpoints.list);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: config.enabled ?? true,
    refetchInterval: 30000,
  });

  const { data: countData } = useQuery<{ count: number }>({
    queryKey: config.queryKeys.count,
    queryFn: async () => {
      const res = await fetch(config.endpoints.count);
      if (!res.ok) return { count: 0 };
      return res.json();
    },
    enabled: config.enabled ?? true,
    refetchInterval: 30000,
  });

  const unreadCount = countData?.count || 0;

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(config.endpoints.markRead(id), { method: 'PATCH' });
      if (!res.ok) throw new Error('Failed to mark as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKeys.list });
      queryClient.invalidateQueries({ queryKey: config.queryKeys.count });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(config.endpoints.markAllRead, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to mark all as read');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKeys.list });
      queryClient.invalidateQueries({ queryKey: config.queryKeys.count });
    },
  });

  const getIcon = (type: string) => {
    return config.iconMap[type] || <Bell className="h-4 w-4 text-muted-foreground" />;
  };

  const handleNotificationClick = (e: React.MouseEvent, notification: NotificationItem) => {
    if (config.stopPropagation) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
    setOpen(false);
    config.onClickNotification(notification, (path) => {
      if (config.stopPropagation) {
        setTimeout(() => setLocation(path), 100);
      } else {
        setLocation(path);
      }
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          className={config.buttonClassName || "relative"}
          data-testid={config.buttonTestId || "button-notifications"}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span
              className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-medium text-white"
              data-testid={config.buttonTestId ? `badge-${config.buttonTestId.replace('button-', '')}-count` : "badge-notification-count"}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h4 className="font-semibold">Notifications</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              data-testid="button-mark-all-read"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Bell className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No notifications yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => (
                <button
                  key={notification.id}
                  className={`w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors ${
                    !notification.isRead ? 'bg-primary/5' : ''
                  }`}
                  onClick={(e) => handleNotificationClick(e, notification)}
                  data-testid={`notification-item-${notification.id}`}
                >
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {getIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-sm font-medium truncate ${
                          !notification.isRead ? 'text-foreground' : 'text-muted-foreground'
                        }`}>
                          {notification.title}
                        </p>
                        {!notification.isRead && (
                          <span className="flex-shrink-0 h-2 w-2 rounded-full bg-primary mt-1.5" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                        {notification.content}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {config.showTraderName && notification.traderName && (
                          <span className="text-xs text-muted-foreground">
                            From: {notification.traderName}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatTime(notification.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
