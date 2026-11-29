import { createStore } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { getCurrentUserId } from "./user";
export const NotificationType = {
  PasskeyNag: 0,
  Error: 1,
  Success: 2,
} as const;

type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export interface Notification {
  timestamp: number;
  duration?: number;
  id: number;
  data?: unknown;
  type: NotificationType;
}
interface NotificationsState {
  byUserId: {
    [userId: number]: {
      notifications: Array<Notification>;
    };
  };
  nextId: number;
  notify: (
    notification: Omit<Notification, "id" | "timestamp"> & Partial<Pick<Notification, "timestamp">>,
  ) => void;
  deleteNotification: (notificationToDelete: Notification) => void;
  getNotifications: () => Array<Notification>;
  clearExpiredNotifications: () => void;
}
export const notificationsState = createStore<NotificationsState>()(
  devtools(
    persist(
      immer((set, get) => ({
        byUserId: {},
        nextId: 0,
        notify(notification) {
          const currentUser = getCurrentUserId() ?? -1;
          set((state) => {
            state.byUserId[currentUser] ??= {
              notifications: [],
            };
            state.byUserId[currentUser].notifications.push({
              timestamp: Date.now(),
              ...notification,
              id: state.nextId++,
            });
          });
        },
        deleteNotification(notificationToDelete) {
          const currentUser = getCurrentUserId() ?? -1;
          set((state) => {
            if (!state.byUserId[currentUser]) {
              return undefined;
            }
            state.byUserId[currentUser].notifications =
              state.byUserId[currentUser].notifications?.filter(
                (notification) => notification.id !== notificationToDelete.id,
              ) ?? [];
          });
        },
        getNotifications() {
          const currentUser = getCurrentUserId() ?? -1;
          return get().byUserId[currentUser]?.notifications ?? [];
        },
        clearExpiredNotifications() {
          set((state) => {
            for (const userId in state.byUserId) {
              state.byUserId[userId] ??= {
                notifications: [],
              };
              state.byUserId[userId].notifications ??= [];
              state.byUserId[userId].notifications = state.byUserId[userId].notifications.filter(
                (notification) => {
                  if (!notification.duration) {
                    return true;
                  }
                  return Date.now() - notification.timestamp < notification.duration;
                },
              );
            }
          });
        },
      })),
      {
        name: "kitchensync-notifications",
      },
    ),
  ),
);

export function notify(
  notification: Omit<Notification, "id" | "timestamp"> & Partial<Pick<Notification, "timestamp">>,
) {
  notificationsState.getState().notify(notification);
}

setInterval(() => {
  notificationsState.getState().clearExpiredNotifications();
}, 1000);
