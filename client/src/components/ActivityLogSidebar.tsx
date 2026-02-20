import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  Calendar,
  XCircle,
  Mail,
  UserCheck,
  UserX,
  FileCheck,
  FileX,
  Upload,
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Clock,
  Loader2,
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface ActivityLog {
  id: string;
  actionType: string;
  description: string;
  actorType: string;
  actorName: string | null;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  metadata: string | null;
  createdAt: string;
}

const ACTION_CONFIG: Record<string, { icon: typeof Activity; color: string; label: string }> = {
  market_created: { icon: Calendar, color: "text-blue-500", label: "Market Created" },
  market_cancelled: { icon: XCircle, color: "text-red-500", label: "Market Cancelled" },
  invitation_sent: { icon: Mail, color: "text-indigo-500", label: "Invitation Sent" },
  interest_accepted: { icon: UserCheck, color: "text-emerald-500", label: "Interest Accepted" },
  interest_rejected: { icon: UserX, color: "text-red-400", label: "Interest Rejected" },
  document_approved: { icon: FileCheck, color: "text-emerald-500", label: "Document Approved" },
  document_rejected: { icon: FileX, color: "text-red-400", label: "Document Rejected" },
  document_uploaded: { icon: Upload, color: "text-blue-400", label: "Document Uploaded" },
  application_approved: { icon: CheckCircle, color: "text-emerald-500", label: "Application Approved" },
  message_sent: { icon: Mail, color: "text-purple-500", label: "Message Sent" },
};

function getActionConfig(actionType: string) {
  return ACTION_CONFIG[actionType] || { icon: Activity, color: "text-muted-foreground", label: actionType };
}

export default function ActivityLogSidebar() {
  const [isOpen, setIsOpen] = useState(false);

  const { data, isLoading } = useQuery<{ logs: ActivityLog[]; total: number }>({
    queryKey: ["/api/activity-logs"],
    queryFn: async () => {
      const res = await fetch("/api/activity-logs?limit=100");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    refetchInterval: 15000,
  });

  const logs = data?.logs || [];

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "fixed right-0 top-1/2 -translate-y-1/2 z-40 h-auto py-3 px-1.5 rounded-l-lg rounded-r-none bg-sidebar text-sidebar-foreground hover:bg-sidebar-accent border border-r-0 border-sidebar-border shadow-lg transition-all",
          isOpen && "right-[320px]"
        )}
        data-testid="button-toggle-activity-log"
      >
        <div className="flex flex-col items-center gap-1">
          {isOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          <Activity className="h-4 w-4" />
          <span className="text-[10px] font-medium writing-mode-vertical" style={{ writingMode: "vertical-rl" }}>
            Activity
          </span>
        </div>
      </Button>

      <div
        className={cn(
          "fixed right-0 top-0 h-full w-[320px] bg-background border-l shadow-2xl z-30 transition-transform duration-300 flex flex-col",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-lg">Activity Log</h2>
          </div>
          {data?.total !== undefined && (
            <Badge variant="secondary" className="text-xs">
              {data.total} events
            </Badge>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-3 space-y-1">
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : logs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No activity yet</p>
                <p className="text-xs mt-1">Actions will appear here as they happen</p>
              </div>
            ) : (
              logs.map((log) => {
                const config = getActionConfig(log.actionType);
                const Icon = config.icon;
                const timeAgo = formatDistanceToNow(new Date(log.createdAt), { addSuffix: true });
                const fullDate = format(new Date(log.createdAt), "dd MMM yyyy, HH:mm");

                return (
                  <div
                    key={log.id}
                    className="group flex gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                    data-testid={`activity-log-${log.id}`}
                  >
                    <div className={cn("mt-0.5 shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-muted/60", config.color)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm leading-snug text-foreground">{log.description}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground" title={fullDate}>
                          {timeAgo}
                        </span>
                        {log.actorType === "trader" && log.actorName && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5 ml-1">
                            Trader
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}
