import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  AlertTriangle, 
  Mail, 
  Inbox,
  X,
  ChevronLeft
} from "lucide-react";
import type { TraderNotification } from "@shared/schema";
import { useAuth } from "@/hooks/useAuth";

export default function MessageNotifications() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [alertIndex, setAlertIndex] = useState(0);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [shownNotificationIds, setShownNotificationIds] = useState<Set<string>>(() => {
    const stored = localStorage.getItem('shownMessageNotifications');
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });

  const currentTraderId = user?.entityId;

  const { data: cancellationAlerts = [] } = useQuery<TraderNotification[]>({
    queryKey: ["/api/trader-notifications", currentTraderId, "cancellation-alerts"],
    queryFn: async () => {
      if (!currentTraderId) return [];
      const res = await fetch(`/api/trader-notifications/${currentTraderId}`);
      if (!res.ok) return [];
      const notifications: TraderNotification[] = await res.json();
      return notifications.filter(n => n.type === 'cancellation_alert' && !n.isRead);
    },
    enabled: !!currentTraderId,
  });

  const { data: conversationUnreadCount = 0 } = useQuery<number>({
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

  const acknowledgeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/trader-notifications/${id}/read`, { method: 'PATCH' });
      if (!res.ok) throw new Error('Failed to acknowledge');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trader-notifications"] });
    },
  });

  useEffect(() => {
    if (cancellationAlerts.length > 0) {
      setAlertDialogOpen(true);
      setAlertIndex(0);
    } else if (conversationUnreadCount > 0) {
      const notifKey = `unread_notif_${currentTraderId}_${conversationUnreadCount}`;
      if (!shownNotificationIds.has(notifKey)) {
        setNotificationDialogOpen(true);
        const newIds = new Set([...Array.from(shownNotificationIds), notifKey]);
        setShownNotificationIds(newIds);
        localStorage.setItem('shownMessageNotifications', JSON.stringify(Array.from(newIds)));
      }
    }
  }, [cancellationAlerts.length, conversationUnreadCount]);

  const currentAlert = cancellationAlerts[alertIndex];

  const handleAcknowledge = () => {
    if (currentAlert) {
      acknowledgeMutation.mutate(currentAlert.id);
      if (alertIndex < cancellationAlerts.length - 1) {
        setAlertIndex(alertIndex + 1);
      } else {
        setAlertDialogOpen(false);
        if (conversationUnreadCount > 0) {
          setNotificationDialogOpen(true);
        }
      }
    }
  };

  const goToInbox = () => {
    setNotificationDialogOpen(false);
    setLocation("/messages");
  };

  return (
    <>
      <Dialog open={alertDialogOpen} onOpenChange={() => {}}>
        <DialogContent className="max-w-lg [&>button]:hidden">
          {currentAlert && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-center mb-4">
                  <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                    <AlertTriangle className="h-8 w-8 text-red-600" />
                  </div>
                </div>
                <div className="text-center">
                  <Badge variant="destructive" className="mb-2">
                    URGENT ALERT
                  </Badge>
                  {cancellationAlerts.length > 1 && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Alert {alertIndex + 1} of {cancellationAlerts.length}
                    </p>
                  )}
                </div>
                <DialogTitle className="text-xl text-center">
                  {currentAlert.title}
                </DialogTitle>
                <VisuallyHidden>
                  <span>Urgent alert requiring acknowledgment</span>
                </VisuallyHidden>
              </DialogHeader>
              <div className="py-4">
                <div className="border rounded-lg p-4 bg-red-50 whitespace-pre-wrap min-h-[150px] max-h-[300px] overflow-y-auto">
                  {currentAlert.content}
                </div>
                <p className="text-xs text-muted-foreground text-center mt-3">
                  {new Date(currentAlert.createdAt).toLocaleString("en-GB")}
                </p>
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                {cancellationAlerts.length > 1 && alertIndex > 0 && (
                  <Button 
                    variant="outline" 
                    onClick={() => setAlertIndex(alertIndex - 1)}
                    className="sm:mr-auto"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                )}
                <Button 
                  onClick={handleAcknowledge}
                  disabled={acknowledgeMutation.isPending}
                  className="bg-red-600 hover:bg-red-700"
                  data-testid="button-acknowledge-alert"
                >
                  {acknowledgeMutation.isPending ? 'Acknowledging...' : 
                   alertIndex < cancellationAlerts.length - 1 ? 'Acknowledge & Next' : 'I Acknowledge'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={notificationDialogOpen} onOpenChange={setNotificationDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Mail className="h-8 w-8 text-primary" />
              </div>
            </div>
            <DialogTitle className="text-xl text-center">
              You Have New Messages
            </DialogTitle>
            <DialogDescription className="text-center">
              You have {conversationUnreadCount} unread conversation{conversationUnreadCount !== 1 ? 's' : ''} in your inbox.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button 
              variant="outline" 
              onClick={() => setNotificationDialogOpen(false)}
              className="sm:flex-1"
            >
              <X className="h-4 w-4 mr-2" />
              Close
            </Button>
            <Button 
              onClick={goToInbox}
              className="sm:flex-1"
              data-testid="button-go-to-inbox"
            >
              <Inbox className="h-4 w-4 mr-2" />
              Go to Inbox
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
