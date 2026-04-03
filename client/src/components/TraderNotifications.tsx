import {
  MessageSquare,
  AlertCircle,
  Calendar,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import NotificationPopover from "@/components/NotificationPopover";
import type { NotificationPopoverConfig } from "@/components/NotificationPopover";

interface TraderNotificationsProps {
  traderId: string;
}

export default function TraderNotifications({ traderId }: TraderNotificationsProps) {
  if (!traderId) return null;

  const config: NotificationPopoverConfig = {
    endpoints: {
      list: `/api/trader-notifications/${traderId}`,
      count: `/api/trader-notifications/${traderId}/count`,
      markRead: (id) => `/api/trader-notifications/${id}/read`,
      markAllRead: `/api/trader-notifications/${traderId}/mark-all-read`,
    },
    queryKeys: {
      list: ["/api/trader-notifications", traderId],
      count: ["/api/trader-notifications", traderId, "count"],
    },
    enabled: !!traderId,
    iconMap: {
      message: <MessageSquare className="h-4 w-4 text-blue-500" />,
      document_approved: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      document_rejected: <XCircle className="h-4 w-4 text-red-500" />,
      market_accepted: <Calendar className="h-4 w-4 text-green-500" />,
      market_invitation: <Calendar className="h-4 w-4 text-blue-500" />,
      market_rejected: <Calendar className="h-4 w-4 text-red-500" />,
      system: <AlertCircle className="h-4 w-4 text-amber-500" />,
    },
    buttonClassName: "relative text-sidebar-foreground hover:bg-sidebar-accent",
    buttonTestId: "button-trader-notifications",
    stopPropagation: true,
    onClickNotification: (notification, navigate) => {
      let target = '/notifications';
      if (notification.type === 'document_approved' || notification.type === 'document_rejected') {
        target = '/documents';
      } else if (notification.type === 'market_invitation') {
        target = '/booking';
      } else if (notification.type === 'market_accepted' || notification.type === 'market_rejected') {
        target = '/schedule';
      } else if (notification.type === 'message') {
        target = '/messages';
      }
      navigate(target);
    },
  };

  return <NotificationPopover config={config} />;
}
