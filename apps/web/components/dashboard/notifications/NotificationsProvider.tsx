"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

const POLL_MS = 60_000;
const UNDO_MS = 5_000;

type ListChange = (items: AppNotification[]) => AppNotification[];

type NotificationsValue = {
  unreadCount: number;
  /**
   * Id of the newest one. Pages put it in an effect's dependencies to reload
   * when something new happens, e.g. a country was approved.
   */
  latestId: string | null;
  /** The full notifications page for this role. */
  pageUrl: string;
  /** Deleted, but still able to come back with Undo. */
  hiddenIds: ReadonlySet<string>;
  /** `quiet`: don't report a failure, for when a row is just opened. */
  setRead: (
    notification: AppNotification,
    read: boolean,
    options?: { quiet?: boolean },
  ) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (notification: AppNotification) => void;
  /** Keeps a list in step with what is read or deleted elsewhere. */
  trackList: (apply: (change: ListChange) => void) => () => void;
};

const NotificationsContext = createContext<NotificationsValue | null>(null);

function reportFailure(title: string, error: unknown) {
  toast.error(title, {
    description:
      error instanceof Error ? error.message : "Something went wrong.",
  });
}

const withReadAt =
  (id: string, readAt: string | null): ListChange =>
  (items) =>
    items.map((item) => (item.id === id ? { ...item, readAt } : item));

export function NotificationsProvider({
  pageUrl,
  children,
}: {
  pageUrl: string;
  children: ReactNode;
}) {
  /** Unread according to the API, so including the hidden ones. */
  const [apiUnread, setApiUnread] = useState(0);
  const [latestId, setLatestId] = useState<string | null>(null);
  const [hidden, setHidden] = useState<AppNotification[]>([]);
  const lists = useRef(new Set<(change: ListChange) => void>());
  /** Deletes waiting for Undo to run out, by notification id. */
  const waiting = useRef(new Map<string, () => void>());
  // Only the newest request may change the count, so a slow poll can't bring
  // back the unread mark of something that was just read.
  const requestNo = useRef(0);

  const refreshCount = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    const current = ++requestNo.current;

    notificationService
      .getUnreadCount(accessToken)
      .then((data) => {
        if (current === requestNo.current) {
          setApiUnread(data.unreadCount);
          setLatestId(data.latestId);
        }
      })
      .catch(() => {
        // Quiet: the next poll tries again.
      });
  }, []);

  usePolling(refreshCount, POLL_MS);

  const changeLists = useCallback((change: ListChange) => {
    lists.current.forEach((apply) => apply(change));
    setHidden(change);
  }, []);

  const changeCount = useCallback((by: number) => {
    requestNo.current++;
    setApiUnread((count) => Math.max(0, count + by));
  }, []);

  const trackList = useCallback((apply: (change: ListChange) => void) => {
    lists.current.add(apply);

    return () => {
      lists.current.delete(apply);
    };
  }, []);

  const setRead = useCallback<NotificationsValue["setRead"]>(
    async (notification, read, { quiet = false } = {}) => {
      const accessToken = authStorage.getAccessToken();

      if (!accessToken || !!notification.readAt === read) {
        return;
      }

      const change = withReadAt(
        notification.id,
        read ? new Date().toISOString() : null,
      );

      changeLists(change);
      changeCount(read ? -1 : 1);

      try {
        await notificationService.setRead(notification.id, read, accessToken);
        // Again, for a list that loaded just before this was saved.
        changeLists(change);
      } catch (error) {
        changeLists(withReadAt(notification.id, notification.readAt));

        if (!quiet) {
          reportFailure("Couldn't update the notification", error);
        }
      }

      refreshCount();
    },
    [changeCount, changeLists, refreshCount],
  );

  const markAllRead = useCallback(async () => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    try {
      await notificationService.markAllRead(accessToken);

      const readAt = new Date().toISOString();

      changeLists((items) =>
        items.map((item) => (item.readAt ? item : { ...item, readAt })),
      );
      setApiUnread(0);
    } catch (error) {
      reportFailure("Couldn't mark them as read", error);
    }

    refreshCount();
  }, [changeLists, refreshCount]);

  const remove = useCallback(
    (notification: AppNotification) => {
      const { id } = notification;
      const accessToken = authStorage.getAccessToken();

      if (!accessToken || waiting.current.has(id)) {
        return;
      }

      const show = () =>
        setHidden((items) => items.filter((item) => item.id !== id));

      const finish = () => {
        if (!waiting.current.delete(id)) {
          return;
        }

        notificationService
          .remove(id, accessToken)
          .then(() => {
            lists.current.forEach((apply) =>
              apply((items) => items.filter((item) => item.id !== id)),
            );
            refreshCount();
          })
          .catch((error) =>
            reportFailure("Couldn't delete the notification", error),
          )
          .finally(show);
      };

      waiting.current.set(id, finish);
      setHidden((items) => [...items, notification]);

      toast("Notification deleted", {
        id: `deleted-${id}`,
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => {
            waiting.current.delete(id);
            show();
          },
        },
        onAutoClose: finish,
        onDismiss: finish,
      });
    },
    [refreshCount],
  );

  // Leaving is not undoing: finish the deletes that are still waiting.
  useEffect(() => {
    const deletes = waiting.current;

    const finishAll = () => {
      for (const [id, finish] of [...deletes]) {
        finish();
        toast.dismiss(`deleted-${id}`);
      }
    };

    window.addEventListener("pagehide", finishAll);

    return () => {
      window.removeEventListener("pagehide", finishAll);
      finishAll();
    };
  }, []);

  const value = useMemo(
    () => ({
      unreadCount: Math.max(
        0,
        apiUnread - hidden.filter((item) => !item.readAt).length,
      ),
      latestId,
      pageUrl,
      hiddenIds: new Set(hidden.map((item) => item.id)),
      setRead,
      markAllRead,
      remove,
      trackList,
    }),
    [
      apiUnread,
      hidden,
      latestId,
      pageUrl,
      setRead,
      markAllRead,
      remove,
      trackList,
    ],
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
