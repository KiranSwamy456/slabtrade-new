"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { usePolling } from "@/hooks/use-polling";
import { authStorage } from "@/lib/auth/auth-storage";
import {
  notificationService,
  type AppNotification,
} from "@/services/notification.service";

const POLL_MS = 30_000;

type NotificationsValue = {
  /** The latest ten. Null while loading for the first time. */
  items: AppNotification[] | null;
  unreadCount: number;
  failed: boolean;
  /**
   * Id of the newest one. Pages put it in an effect's dependencies to reload
   * when something new happens, e.g. a country was approved.
   */
  latestId: string | null;
  /** The full notifications page for this role. */
  pageUrl: string;
  refresh: () => void;
  markRead: (notification: AppNotification) => Promise<void>;
  /** Resolves to false when it failed. */
  markAllRead: () => Promise<boolean>;
};

const NotificationsContext = createContext<NotificationsValue | null>(null);

export function NotificationsProvider({
  pageUrl,
  children,
}: {
  pageUrl: string;
  children: ReactNode;
}) {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [failed, setFailed] = useState(false);
  // Only the newest request may change the state, so a slow poll can't bring
  // back the unread mark of something that was just read.
  const requestNo = useRef(0);

  const refresh = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    const current = ++requestNo.current;

    notificationService
      .list(accessToken)
      .then((page) => {
        if (current === requestNo.current) {
          setItems(page.items);
          setUnreadCount(page.unreadCount);
          setFailed(false);
        }
      })
      .catch(() => {
        // Quiet: the next poll tries again.
        if (current === requestNo.current) {
          setFailed(true);
        }
      });
  }, []);

  usePolling(refresh, POLL_MS);

  const markRead = useCallback(
    async (notification: AppNotification) => {
      const accessToken = authStorage.getAccessToken();

      if (notification.readAt || !accessToken) {
        return;
      }

      requestNo.current++;
      setUnreadCount((count) => Math.max(0, count - 1));
      setItems(
        (previous) =>
          previous?.map((item) =>
            item.id === notification.id
              ? { ...item, readAt: new Date().toISOString() }
              : item,
          ) ?? null,
      );

      try {
        await notificationService.markRead(notification.id, accessToken);
      } catch {
        // Not worth interrupting for; the refresh shows the real state.
      }

      refresh();
    },
    [refresh],
  );

  const markAllRead = useCallback(async () => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return false;
    }

    try {
      await notificationService.markAllRead(accessToken);
      refresh();
      return true;
    } catch (error) {
      toast.error("Couldn't mark them as read", {
        description:
          error instanceof Error ? error.message : "Something went wrong.",
      });
      return false;
    }
  }, [refresh]);

  const value = useMemo(
    () => ({
      items,
      unreadCount,
      failed,
      latestId: items?.[0]?.id ?? null,
      pageUrl,
      refresh,
      markRead,
      markAllRead,
    }),
    [items, unreadCount, failed, pageUrl, refresh, markRead, markAllRead],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsValue {
  const value = useContext(NotificationsContext);

  if (!value) {
    throw new Error("useNotifications needs a NotificationsProvider");
  }

  return value;
}
