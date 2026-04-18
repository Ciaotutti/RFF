import {
  MessageSquare,
  FileText,
  AlertCircle,
  Users,
  Bell,
} from "lucide-react";
import NotificationPopover from "@/components/NotificationPopover";
import type { NotificationPopoverConfig } from "@/components/NotificationPopover";

export default function OrganiserNotifications() {
  const config: NotificationPopoverConfig = {
    endpoints: {
      list: "/api/organiser-notifications",
      count: "/api/organiser-notifications/count",
      markRead: (id) => `/api/organiser-notifications/${id}/read`,
      markAllRead: "/api/organiser-notifications/mark-all-read",
    },
    queryKeys: {
      list: ["/api/organiser-notifications"],
      count: ["/api/organiser-notifications/count"],
    },
    iconMap: {
      message: <MessageSquare className="h-4 w-4 text-blue-500" />,
      application: <Users className="h-4 w-4 text-green-500" />,
      document: <FileText className="h-4 w-4 text-amber-500" />,
      system: <AlertCircle className="h-4 w-4 text-red-500" />,
    },
    showTraderName: true,
    buttonTestId: "button-notifications",
    onClickNotification: (notification, navigate) => {
      if (notification.type === 'system' && notification.relatedId) {
        const isDiary = notification.title.startsWith('Site Diary:') || notification.title.startsWith('Incident:');
        if (isDiary) {
          navigate(`/market-manager/${notification.relatedId}/diary`);
        } else {
          navigate(`/market-manager/${notification.relatedId}/issues`);
        }
      } else if (notification.type === 'application') {
        if (notification.traderId) {
          navigate(`/organiser/interest-requests`);
        } else {
          navigate(`/organiser/waitlist`);
        }
      } else if (notification.traderId) {
        navigate(`/organiser/traders/${notification.traderId}`);
      }
    },
  };

  return <NotificationPopover config={config} />;
}
