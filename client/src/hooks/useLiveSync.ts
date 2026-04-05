import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, Socket } from "socket.io-client";

interface LiveSyncOptions {
  traderId?: string;
  isOrganiser?: boolean;
  marketId?: string;
}

export function useLiveSync(options: LiveSyncOptions = {}) {
  const { traderId, isOrganiser = false, marketId } = options;
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io({
      transports: ["websocket", "polling"],
      withCredentials: true,
    });
    
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[LiveSync] Connected to server");
      if (marketId) {
        socket.emit("join:market", marketId);
      }
    });

    socket.on("disconnect", () => {
      console.log("[LiveSync] Disconnected from server");
    });

    const invalidate = (...keys: (string | string[])[]) => {
      for (const key of keys) {
        if (Array.isArray(key)) {
          queryClient.invalidateQueries({ queryKey: key });
        } else {
          queryClient.invalidateQueries({ queryKey: [key] });
        }
      }
    };

    const handleAlsoInvalidate = (data: { alsoInvalidate?: string[]; traderId?: string }) => {
      if (!data.alsoInvalidate) return;
      for (const tag of data.alsoInvalidate) {
        if (tag === 'notifications:organiser' && isOrganiser) {
          invalidate(
            ['/api/organiser-notifications'],
            ['/api/organiser-notifications/count'],
            ['/api/organiser-notifications/message-count']
          );
        }
        if (tag === 'notifications:trader' && traderId && traderId === data.traderId) {
          invalidate(
            ['/api/trader-notifications', traderId],
            ['/api/trader-notifications', traderId, 'count']
          );
        }
        if (tag === 'conversation') {
          invalidate(
            ['/api/conversations'],
            ...(data.traderId ? [
              ['/api/conversations/trader', data.traderId],
              ['/api/conversations/trader', data.traderId, 'unread-count'],
            ] : []),
            ...(isOrganiser ? [
              ['/api/conversations/organiser'],
              ['/api/conversations/organiser/unread-count'],
            ] : [])
          );
        }
      }
    };

    socket.on("document:created", (data: { traderId: string; documentId: string; alsoInvalidate?: string[] }) => {
      if (traderId === data.traderId || isOrganiser) {
        invalidate(
          ['/api/documents/trader', data.traderId],
          ['/api/documents/pending'],
          ['/api/documents/stats']
        );
      }
      handleAlsoInvalidate(data);
    });

    socket.on("document:updated", (data: { traderId: string; documentId: string; alsoInvalidate?: string[] }) => {
      if (traderId === data.traderId || isOrganiser) {
        invalidate(
          ['/api/documents/trader', data.traderId],
          ['/api/documents/pending'],
          ['/api/documents/stats']
        );
      }
      handleAlsoInvalidate(data);
    });

    socket.on("document:reviewed", (data: { traderId: string; documentId: string; status: string; alsoInvalidate?: string[] }) => {
      if (traderId === data.traderId || isOrganiser) {
        invalidate(
          ['/api/documents/trader', data.traderId],
          ['/api/documents/pending'],
          ['/api/documents/stats']
        );
      }
      handleAlsoInvalidate(data);
    });

    socket.on("notifications:updated", (data: { type: string; traderId?: string }) => {
      if (data.type === 'trader' && traderId && traderId === data.traderId) {
        invalidate(
          ['/api/trader-notifications', traderId],
          ['/api/trader-notifications', traderId, 'count']
        );
      }
      if (data.type === 'organiser' && isOrganiser) {
        invalidate(
          ['/api/organiser-notifications'],
          ['/api/organiser-notifications/count'],
          ['/api/organiser-notifications/message-count']
        );
      }
    });

    socket.on("conversation:updated", (data: { threadId: string; traderId: string; alsoInvalidate?: string[] }) => {
      if (traderId === data.traderId || isOrganiser) {
        invalidate(
          ['/api/conversations'],
          ['/api/conversations/trader', data.traderId],
          ['/api/conversations/organiser'],
          ['/api/conversations', data.threadId, 'messages'],
          ['/api/conversations/organiser/unread-count'],
          ['/api/conversations/trader', data.traderId, 'unread-count']
        );
      }
      handleAlsoInvalidate(data);
    });

    if (!isOrganiser && traderId) {
      socket.on("interest-request:updated", (data: { traderId: string; requestId: string; status: string; alsoInvalidate?: string[] }) => {
        if (traderId === data.traderId) {
          invalidate(
            ['/api/interest-requests'],
            ['/api/interest-requests/trader', data.traderId],
            ['/api/invitations/trader', data.traderId]
          );
        }
        handleAlsoInvalidate(data);
      });

      socket.on("message:created", (data: { traderId: string; messageId: string }) => {
        if (traderId === data.traderId) {
          invalidate(
            ['/api/conversations'],
            ['/api/conversations/trader', data.traderId],
            ['/api/conversations/trader', data.traderId, 'unread-count']
          );
        }
      });

      socket.on("invitation:created", (data: { marketId: string; traderId: string; alsoInvalidate?: string[] }) => {
        if (traderId === data.traderId) {
          invalidate(
            ['/api/invitations/market', data.marketId],
            `/api/invitations/market/${data.marketId}`,
            ['/api/invitations/trader', data.traderId],
            `/api/invitations/trader/${data.traderId}`
          );
        }
        handleAlsoInvalidate(data);
      });

      socket.on("invitation:updated", (data: { marketId: string; traderId: string }) => {
        if (traderId === data.traderId) {
          invalidate(
            ['/api/invitations/market', data.marketId],
            `/api/invitations/market/${data.marketId}`,
            ['/api/invitations/trader', data.traderId],
            `/api/invitations/trader/${data.traderId}`
          );
        }
      });

      socket.on("invitation:deleted", (data: { marketId: string; traderId: string }) => {
        if (traderId === data.traderId) {
          invalidate(
            ['/api/invitations/market', data.marketId],
            `/api/invitations/market/${data.marketId}`,
            ['/api/invitations/trader', data.traderId],
            `/api/invitations/trader/${data.traderId}`
          );
        }
      });
    }

    if (isOrganiser) {
      socket.on("interest-request:updated", (data: { traderId: string; requestId: string; status: string; alsoInvalidate?: string[] }) => {
        invalidate(
          ['/api/interest-requests'],
          ['/api/interest-requests/trader', data.traderId],
          ['/api/invitations/trader', data.traderId]
        );
        handleAlsoInvalidate(data);
      });

      socket.on("message:created", (data: { traderId: string; messageId: string }) => {
        invalidate(
          ['/api/conversations'],
          ['/api/conversations/trader', data.traderId],
          ['/api/conversations/trader', data.traderId, 'unread-count']
        );
      });

      socket.on("checkin:created", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'check-ins'],
          `/api/markets/${data.marketId}/check-ins`,
          `/api/check-ins/all`,
          `/api/markets/${data.marketId}/summary-data`,
          `/api/markets/${data.marketId}/checklist-summary`
        );
      });

      socket.on("checkin:updated", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'check-ins'],
          `/api/markets/${data.marketId}/check-ins`,
          `/api/check-ins/all`,
          `/api/markets/${data.marketId}/summary-data`,
          `/api/markets/${data.marketId}/checklist-summary`
        );
      });

      socket.on("diary:created", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'diary'],
          `/api/markets/${data.marketId}/diary`,
          `/api/markets/${data.marketId}/summary-data`,
          `/api/markets/${data.marketId}/checklist-summary`
        );
      });

      socket.on("diary:updated", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'diary'],
          `/api/markets/${data.marketId}/diary`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("diary:deleted", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'diary'],
          `/api/markets/${data.marketId}/diary`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("checklist:created", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'checklists'],
          `/api/markets/${data.marketId}/checklists`,
          `/api/checklists`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("checklist:updated", (data: { marketId: string }) => {
        invalidate(
          ['/api/markets', data.marketId, 'checklists'],
          `/api/markets/${data.marketId}/checklists`,
          `/api/checklists`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("daily-summary:created", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/daily-summary`,
          `/api/daily-summaries`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("daily-summary:updated", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/daily-summary`,
          `/api/daily-summaries`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("bomb-check:created", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/bomb-checks`,
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("equipment:created", (data: { categoryId: string }) => {
        invalidate(["/api/categories", data.categoryId, "equipment"]);
      });

      socket.on("equipment:updated", (data: { equipmentId: string; categoryId?: string }) => {
        if (data.categoryId) {
          invalidate(["/api/categories", data.categoryId, "equipment"]);
        }
      });

      socket.on("equipment:deleted", (data: { equipmentId: string; categoryId?: string }) => {
        if (data.categoryId) {
          invalidate(["/api/categories", data.categoryId, "equipment"]);
        }
      });

      socket.on("gear-request:created", (data: { categoryId: string }) => {
        invalidate(["/api/categories", data.categoryId, "gear-requests"]);
      });

      socket.on("gear-request:updated", (data: { categoryId: string }) => {
        invalidate(["/api/categories", data.categoryId, "gear-requests"]);
      });

      socket.on("gear-request:deleted", (data: { categoryId: string }) => {
        invalidate(["/api/categories", data.categoryId, "gear-requests"]);
      });

      socket.on("trader-check:updated", (data: { marketId: string; traderId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/trader-checks`,
          `/api/markets/${data.marketId}/trader-checks/${data.traderId}`,
          ['/api/markets', data.marketId, 'trader-checks'],
          ['/api/markets', data.marketId, 'trader-checks', data.traderId],
          `/api/markets/${data.marketId}/issues`,
          ['/api/markets', data.marketId, 'issues'],
          `/api/markets/${data.marketId}/issues/summary`,
          ['/api/markets', data.marketId, 'issues-summary']
        );
      });

      socket.on("issue:updated", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/issues`,
          ['/api/markets', data.marketId, 'issues'],
          `/api/markets/${data.marketId}/issues/summary`,
          ['/api/markets', data.marketId, 'issues-summary']
        );
      });

      socket.on("shift:created", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/shift-sign-ins`,
          ['/api/markets', data.marketId, 'shift-sign-ins'],
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("shift:updated", (data: { marketId: string }) => {
        invalidate(
          `/api/markets/${data.marketId}/shift-sign-ins`,
          ['/api/markets', data.marketId, 'shift-sign-ins'],
          `/api/markets/${data.marketId}/summary-data`
        );
      });

      socket.on("market:created", () => {
        invalidate('/api/markets');
      });

      socket.on("market:updated", (data: { marketId: string }) => {
        invalidate(
          '/api/markets',
          `/api/markets/${data.marketId}`
        );
      });

      socket.on("market:deleted", () => {
        invalidate('/api/markets');
      });

      socket.on("market-category:created", () => {
        invalidate('/api/market-categories', '/api/categories');
      });

      socket.on("market-category:updated", (data: { categoryId: string }) => {
        invalidate(
          '/api/market-categories',
          '/api/categories',
          `/api/market-categories/${data.categoryId}`,
          `/api/categories/${data.categoryId}`
        );
      });

      socket.on("invitation:created", (data: { marketId: string; traderId: string }) => {
        invalidate(
          ['/api/invitations/market', data.marketId],
          `/api/invitations/market/${data.marketId}`,
          ['/api/invitations/trader', data.traderId],
          `/api/invitations/trader/${data.traderId}`
        );
      });

      socket.on("invitation:updated", (data: { marketId: string; traderId: string }) => {
        invalidate(
          ['/api/invitations/market', data.marketId],
          `/api/invitations/market/${data.marketId}`,
          ['/api/invitations/trader', data.traderId],
          `/api/invitations/trader/${data.traderId}`
        );
      });

      socket.on("invitation:deleted", (data: { marketId: string; traderId: string }) => {
        invalidate(
          ['/api/invitations/market', data.marketId],
          `/api/invitations/market/${data.marketId}`,
          ['/api/invitations/trader', data.traderId],
          `/api/invitations/trader/${data.traderId}`
        );
      });

      socket.on("application:updated", () => {
        invalidate('/api/trader-applications');
      });

      socket.on("staff-member:created", () => {
        invalidate('/api/staff-members');
      });

      socket.on("staff-member:updated", (data: { staffId: string }) => {
        invalidate(
          '/api/staff-members',
          `/api/staff-members/${data.staffId}`,
          ['/api/staff-members', data.staffId]
        );
      });

      socket.on("staff-member:deleted", () => {
        invalidate('/api/staff-members');
      });

      socket.on("checklist-template:updated", () => {
        invalidate('/api/hs-checklist-template');
      });

      socket.on("calendar-event:created", () => {
        invalidate('/api/calendar-events');
      });

      socket.on("calendar-event:updated", () => {
        invalidate('/api/calendar-events');
      });

      socket.on("calendar-event:deleted", () => {
        invalidate('/api/calendar-events');
      });

      socket.on("stall:created", (data: { categoryId?: string }) => {
        if (data.categoryId) {
          invalidate(['stalls', data.categoryId]);
        }
      });

      socket.on("stall:updated", (data: { stallId: string; categoryId?: string }) => {
        if (data.categoryId) {
          invalidate(['stalls', data.categoryId]);
        }
      });

      socket.on("stall:deleted", (data: { stallId: string; categoryId?: string }) => {
        if (data.categoryId) {
          invalidate(['stalls', data.categoryId]);
        }
      });
    }

    return () => {
      if (marketId) {
        socket.emit("leave:market", marketId);
      }
      socket.disconnect();
    };
  }, [queryClient, traderId, isOrganiser, marketId]);

  return socketRef.current;
}
