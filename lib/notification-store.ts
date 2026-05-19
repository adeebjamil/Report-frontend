"use client";

import { create } from "zustand";
import { activityApi, type ActivityLog } from "./api";
import { io, Socket } from "socket.io-client";

interface NotificationState {
  notifications: ActivityLog[];
  unreadCount: number;
  isLoading: boolean;
  socket: Socket | null;
  
  // Actions
  fetchNotifications: (limit?: number) => Promise<void>;
  markAllAsRead: () => void;
  addNotification: (log: ActivityLog) => void;
  initializeSocket: (userId: string) => void;
  disconnectSocket: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => {
  return {
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    socket: null,

    fetchNotifications: async (limit = 25) => {
      set({ isLoading: true });
      try {
        const res = await activityApi.feed(limit);
        const data = res.data || [];
        set({ notifications: data, isLoading: false });
      } catch (err) {
        console.error("Failed to fetch notifications:", err);
        set({ isLoading: false });
      }
    },

    markAllAsRead: () => {
      set({ unreadCount: 0 });
    },

    addNotification: (log: ActivityLog) => {
      set((state) => {
        // Prevent duplicate logs in case they are received from both sockets and HTTP polling
        if (state.notifications.some((n) => n.id === log.id)) return state;

        const updated = [log, ...state.notifications].slice(0, 50); // Keep max 50
        return {
          notifications: updated,
          unreadCount: state.unreadCount + 1,
        };
      });
    },

    initializeSocket: (userId: string) => {
      // Avoid recreating socket connection if it already exists
      if (get().socket) return;

      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:4000";
      console.log(`Connecting to Socket.io server at ${socketUrl}...`);
      
      const socket = io(socketUrl, {
        transports: ["websocket"],
      });

      socket.on("connect", () => {
        console.log("Socket.io connected to server successfully");
        // Join personal user room for targeted notifications
        socket.emit("join:user", userId);
      });

      socket.on("notification:new", (newLog: ActivityLog) => {
        console.log("Received live activity log notification:", newLog);
        
        // State management sync:
        // Only increase unreadCount if the notification was created by ANOTHER user!
        if (newLog.userId !== userId) {
          get().addNotification(newLog);
        } else {
          // If it was created by us, just append it silently to our local list without triggering unread rings
          set((state) => {
            if (state.notifications.some((n) => n.id === newLog.id)) return state;
            const updated = [newLog, ...state.notifications].slice(0, 50);
            return { notifications: updated };
          });
        }
      });

      socket.on("disconnect", () => {
        console.log("Socket.io disconnected");
      });

      set({ socket });
    },

    disconnectSocket: () => {
      const socket = get().socket;
      if (socket) {
        socket.disconnect();
        set({ socket: null });
      }
    },
  };
});
