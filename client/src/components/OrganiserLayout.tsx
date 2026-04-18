import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  Map,
  ClipboardList,
  ClipboardCheck,
  MessageSquare,
  Store,
  Inbox,
  UserPlus,
  User,
  Star,
  History,
  Home,
  CalendarRange,
  Activity,
  FileCog,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import OrganiserNotifications from "@/components/OrganiserNotifications";
import ActivityLogSidebar from "@/components/ActivityLogSidebar";
import { useLiveSync } from "@/hooks/useLiveSync";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import AppLayout from "@/components/AppLayout";
import type { AppLayoutConfig } from "@/components/AppLayout";

interface LayoutProps {
  children: React.ReactNode;
}

export default function OrganiserLayout({ children }: LayoutProps) {
  useLiveSync({ isOrganiser: true });
  usePushNotifications();

  const { data: pendingApplications = [] } = useQuery<{ id: string }[]>({
    queryKey: ['/api/trader-applications', 'pending'],
    queryFn: async () => {
      const res = await fetch('/api/trader-applications?status=pending');
      return res.json();
    }
  });

  const { data: unreadConvoData } = useQuery<{ count: number }>({
    queryKey: ['/api/conversations/organiser/unread-count'],
    queryFn: async () => {
      const res = await fetch('/api/conversations/organiser/unread-count');
      if (!res.ok) return { count: 0 };
      return res.json();
    },
    refetchInterval: 30000,
  });

  const unreadMessageCount = unreadConvoData?.count || 0;

  const config: AppLayoutConfig = {
    subtitle: "Organiser",
    mobileTitle: "Organiser",
    searchPlaceholder: "Search traders, documents, or events...",
    headerNotifications: <OrganiserNotifications />,
    portalSwitch: {
      label: "Market Manager",
      sublabel: "Switch portal",
      href: "/market-manager",
      testId: "link-switch-market-manager",
    },
    afterLayout: <ActivityLogSidebar />,
    isActive: (location, href) => location.startsWith(href),
    navItems: [
      { icon: LayoutDashboard, label: "Overview", href: "/organiser/dashboard" },
      { icon: Users, label: "Traders", href: "/organiser/traders" },
      { icon: Store, label: "Market Categories", href: "/organiser/markets" },
      { icon: Calendar, label: "Market Schedule", href: "/organiser/events" },
      { icon: CalendarRange, label: "Yearly Planner", href: "/organiser/planner" },
      { icon: Map, label: "Stall Map", href: "/organiser/stall-map" },
      { icon: ClipboardList, label: "Waitlist", href: "/organiser/waitlist", badge: pendingApplications.length > 0 ? pendingApplications.length : undefined },
      { icon: Inbox, label: "Interest Requests", href: "/organiser/interest-requests" },
      { icon: MessageSquare, label: "Messaging", href: "/organiser/messaging", badge: unreadMessageCount > 0 ? unreadMessageCount : undefined },
      { icon: FileText, label: "Approvals", href: "/organiser/approvals" },
      { icon: FileCog, label: "Document Types", href: "/organiser/document-types" },
      { icon: ClipboardCheck, label: "Daily Summaries", href: "/organiser/daily-summaries" },
      { icon: History, label: "Checklist History", href: "/organiser/checklist-history" },
      { icon: Activity, label: "Manager Activity", href: "/organiser/manager-activity" },
      { icon: ClipboardCheck, label: "Checklists", href: "/organiser/checklists" },
      { icon: Star, label: "Scorecards", href: "/organiser/scorecards" },
      { icon: UserPlus, label: "Staffing", href: "/organiser/staffing" },
      { icon: User, label: "My Profile", href: "/organiser/my-profile" },
    ],
    mobileNavItems: [
      { icon: Home, label: "Home", href: "/organiser/dashboard" },
      { icon: Users, label: "Traders", href: "/organiser/traders" },
      { icon: Store, label: "Schedule", href: "/organiser/events" },
      { icon: MessageSquare, label: "Messages", href: "/organiser/messaging" },
      { icon: FileText, label: "Approvals", href: "/organiser/approvals" },
    ],
  };

  return <AppLayout config={config}>{children}</AppLayout>;
}
