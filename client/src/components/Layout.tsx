import {
  LayoutDashboard,
  Calendar,
  FileText,
  User,
  MessageSquare,
  CalendarCheck,
  Bell,
  Home,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import MessageNotifications from "@/components/MessageNotifications";
import TraderNotifications from "@/components/TraderNotifications";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import AppLayout from "@/components/AppLayout";
import type { AppLayoutConfig } from "@/components/AppLayout";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user } = useAuth();
  const currentTraderId = user?.entityId;

  useLiveSync({ traderId: currentTraderId });
  usePushNotifications();

  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["/api/conversations/trader", currentTraderId, "unread-count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/conversations/trader/${currentTraderId}/unread-count`);
      if (!res.ok) return 0;
      const data = await res.json();
      return data.count;
    },
    enabled: !!currentTraderId,
  });

  const { data: pendingInviteCount = 0 } = useQuery<number>({
    queryKey: ["/api/invitations/trader", currentTraderId, "pending-count"],
    queryFn: async () => {
      if (!currentTraderId) return 0;
      const res = await fetch(`/api/invitations/trader/${currentTraderId}`);
      if (!res.ok) return 0;
      const invitations = await res.json();
      return Array.isArray(invitations) ? invitations.filter((i: any) => i.status === 'pending').length : 0;
    },
    enabled: !!currentTraderId,
  });

  const traderNotifications = currentTraderId ? <TraderNotifications traderId={currentTraderId} /> : undefined;

  const config: AppLayoutConfig = {
    subtitle: "Trader Portal",
    mobileTitle: "Real Food Portal",
    headerVariant: 'split',
    headerNotifications: traderNotifications,
    sidebarHeaderExtra: traderNotifications,
    beforeContent: <MessageNotifications />,
    contentMaxWidth: "max-w-6xl",
    badgeClassName: "ml-auto bg-primary text-primary-foreground text-xs h-5 w-5 p-0 flex items-center justify-center rounded-full",
    avatarClassName: "h-8 w-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary font-bold",
    isActive: (location, href) => location === href,
    navItems: [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      { icon: Calendar, label: "Schedule", href: "/schedule" },
      { icon: CalendarCheck, label: "Stall Booking", href: "/booking", badge: pendingInviteCount > 0 ? pendingInviteCount : undefined },
      { icon: MessageSquare, label: "Messages", href: "/messages", badge: unreadCount > 0 ? unreadCount : undefined },
      { icon: Bell, label: "Notifications", href: "/notifications" },
      { icon: FileText, label: "Documents", href: "/documents" },
      { icon: User, label: "Profile", href: "/profile" },
    ],
    mobileNavItems: [
      { icon: Home, label: "Home", href: "/dashboard" },
      { icon: Calendar, label: "Schedule", href: "/schedule" },
      { icon: MessageSquare, label: "Messages", href: "/messages" },
      { icon: FileText, label: "Docs", href: "/documents" },
      { icon: User, label: "Profile", href: "/profile" },
    ],
  };

  return <AppLayout config={config}>{children}</AppLayout>;
}
