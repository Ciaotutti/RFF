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
  ChevronRight,
  ChevronLeft
} from "lucide-react";
import type { TraderMessage, Message, Trader } from "@shared/schema";

interface TraderMessageWithDetails extends TraderMessage {
  message: Message;
}

export default function MessageNotifications() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [alertIndex, setAlertIndex] = useState(0);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [notificationDialogOpen, setNotificationDialogOpen] = useState(false);
  const [shownMessageIds, setShownMessageIds] = useState<Set<string>>(() => {
    const stored = localStorage.getItem('shownMessageNotifications');
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });

  const { data: traders = [] } = useQuery<Trader[]>({
    queryKey: ["/api/traders"],
    queryFn: async () => {
      const res = await fetch("/api/traders");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const currentTraderId = traders.find(t => t.businessName === "The Artisan Baker")?.id || traders[0]?.id;

  const { data: unacknowledgedAlerts = [] } = useQuery<TraderMessageWithDetails[]>({
    queryKey: ["/api/trader-messages", currentTraderId, "alerts"],
    queryFn: async () => {
      if (!currentTraderId) return [];
      const res = await fetch(`/api/trader-messages/${currentTraderId}/alerts`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentTraderId,
  });

  const { data: unreadMessages = [] } = useQuery<TraderMessageWithDetails[]>({
    queryKey: ["/api/trader-messages", currentTraderId, "unread"],
    queryFn: async () => {
      if (!currentTraderId) return [];
      const res = await fetch(`/api/trader-messages/${currentTraderId}/unread`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!currentTraderId,
  });

  const acknowledgeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/trader-messages/${id}/acknowledge`, { method: 'PATCH' });
      if (!res.ok) throw new Error('Failed to acknowledge');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trader-messages"] });
    },
  });

  useEffect(() => {
    if (unacknowledgedAlerts.length > 0) {
      setAlertDialogOpen(true);
      setAlertIndex(0);
    } else if (unreadMessages.length > 0) {
      const nonAlertMessages = unreadMessages.filter(m => m.message.category !== 'alert');
      const newMessages = nonAlertMessages.filter(m => !shownMessageIds.has(m.id));
      if (newMessages.length > 0) {
        setNotificationDialogOpen(true);
        const existingIds = Array.from(shownMessageIds);
        const newIds = new Set([...existingIds, ...newMessages.map(m => m.id)]);
        setShownMessageIds(newIds);
        localStorage.setItem('shownMessageNotifications', JSON.stringify(Array.from(newIds)));
      }
    }
  }, [unacknowledgedAlerts.length, unreadMessages]);

  const currentAlert = unacknowledgedAlerts[alertIndex];
  const nonAlertUnread = unreadMessages.filter(m => m.message.category !== 'alert');

  const handleAcknowledge = () => {
    if (currentAlert) {
      acknowledgeMutation.mutate(currentAlert.id);
      if (alertIndex < unacknowledgedAlerts.length - 1) {
        setAlertIndex(alertIndex + 1);
      } else {
        setAlertDialogOpen(false);
        const newMessages = nonAlertUnread.filter(m => !shownMessageIds.has(m.id));
        if (newMessages.length > 0) {
          setNotificationDialogOpen(true);
          const existingIds = Array.from(shownMessageIds);
          const newIds = new Set([...existingIds, ...newMessages.map(m => m.id)]);
          setShownMessageIds(newIds);
          localStorage.setItem('shownMessageNotifications', JSON.stringify(Array.from(newIds)));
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
                  {unacknowledgedAlerts.length > 1 && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Alert {alertIndex + 1} of {unacknowledgedAlerts.length}
                    </p>
                  )}
                </div>
                <DialogTitle className="text-xl text-center">
                  {currentAlert.message.subject}
                </DialogTitle>
                <VisuallyHidden>
                  <span>Urgent alert requiring acknowledgment</span>
                </VisuallyHidden>
              </DialogHeader>
              <div className="py-4">
                <div className="border rounded-lg p-4 bg-red-50 whitespace-pre-wrap min-h-[150px] max-h-[300px] overflow-y-auto">
                  {currentAlert.message.content}
                </div>
                <p className="text-xs text-muted-foreground text-center mt-3">
                  Sent on {new Date(currentAlert.message.sentAt).toLocaleString()}
                </p>
              </div>
              <DialogFooter className="flex-col sm:flex-row gap-2">
                {unacknowledgedAlerts.length > 1 && alertIndex > 0 && (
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
                   alertIndex < unacknowledgedAlerts.length - 1 ? 'Acknowledge & Next' : 'I Acknowledge'}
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
              You have {nonAlertUnread.length} unread message{nonAlertUnread.length !== 1 ? 's' : ''} in your inbox.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="border rounded-lg divide-y max-h-[200px] overflow-y-auto">
              {nonAlertUnread.slice(0, 3).map((tm) => (
                <div key={tm.id} className="p-3 hover:bg-muted/50">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-xs">{tm.message.category}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(tm.message.sentAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium truncate">{tm.message.subject}</p>
                </div>
              ))}
              {nonAlertUnread.length > 3 && (
                <div className="p-3 text-center text-sm text-muted-foreground">
                  +{nonAlertUnread.length - 3} more messages
                </div>
              )}
            </div>
          </div>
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
