import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, Socket } from "socket.io-client";

interface LiveSyncOptions {
  traderId?: string;
  isOrganiser?: boolean;
}

export function useLiveSync(options: LiveSyncOptions = {}) {
  const { traderId, isOrganiser = false } = options;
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
    });

    socket.on("disconnect", () => {
      console.log("[LiveSync] Disconnected from server");
    });

    socket.on("document:created", (data: { traderId: string; documentId: string }) => {
      if (traderId === data.traderId || isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/pending'] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/stats'] });
      }
    });

    socket.on("document:updated", (data: { traderId: string; documentId: string }) => {
      if (traderId === data.traderId || isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/pending'] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/stats'] });
      }
    });

    socket.on("document:reviewed", (data: { traderId: string; documentId: string; status: string }) => {
      if (traderId === data.traderId || isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/documents/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/pending'] });
        queryClient.invalidateQueries({ queryKey: ['/api/documents/stats'] });
      }
    });

    socket.on("notifications:updated", (data: { type: string; traderId?: string }) => {
      if (data.type === 'trader' && traderId === data.traderId) {
        queryClient.invalidateQueries({ queryKey: ['/api/trader-notifications', traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/trader-notifications', traderId, 'count'] });
      }
      if (data.type === 'organiser' && isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/organiser-notifications'] });
        queryClient.invalidateQueries({ queryKey: ['/api/organiser-notifications/count'] });
        queryClient.invalidateQueries({ queryKey: ['/api/organiser-notifications/message-count'] });
      }
    });

    socket.on("interest-request:updated", (data: { traderId: string; requestId: string; status: string }) => {
      if (traderId === data.traderId || isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/interest-requests'] });
        queryClient.invalidateQueries({ queryKey: ['/api/interest-requests/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/invitations/trader', data.traderId] });
      }
    });

    socket.on("message:created", (data: { traderId: string; messageId: string }) => {
      if (traderId === data.traderId) {
        queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/trader', data.traderId, 'unread-count'] });
      }
    });

    socket.on("conversation:updated", (data: { threadId: string; traderId: string }) => {
      if (traderId === data.traderId || isOrganiser) {
        queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/trader', data.traderId] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/organiser'] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations', data.threadId, 'messages'] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/organiser/unread-count'] });
        queryClient.invalidateQueries({ queryKey: ['/api/conversations/trader', data.traderId, 'unread-count'] });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [queryClient, traderId, isOrganiser]);

  return socketRef.current;
}
