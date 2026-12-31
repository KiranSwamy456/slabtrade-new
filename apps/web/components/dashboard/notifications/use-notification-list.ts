import { useCallback, useEffect, useRef, useState } from "react";

import { authStorage } from "@/lib/auth/auth-storage";
import {
  notificationService,
  type AppNotification,
  type NotificationFilter,
  type NotificationPage,
} from "@/services/notification.service";

import { useNotifications } from "./NotificationsProvider";

type Loaded = Pick<NotificationPage, "items" | "nextCursor">;

/** Puts a fresh first page on top of what "Load more" already added. */
function mergeFirstPage(previous: Loaded | null, fresh: Loaded): Loaded {
  const last = fresh.items.at(-1);
  const seam = previous?.items.findIndex((item) => item.id === last?.id) ?? -1;

  // No overlap: start again from the fresh page, so nothing is skipped.
  return !previous || !fresh.nextCursor || seam === -1
    ? fresh
    : {
        items: [...fresh.items, ...previous.items.slice(seam + 1)],
        nextCursor: previous.nextCursor,
      };
}

/** One list of notifications. Reloads by itself when a new one arrives. */
export function useNotificationList(filter: NotificationFilter, limit: number) {
  const { latestId, hiddenIds, trackList } = useNotifications();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState<"idle" | "loading" | "failed">("idle");
  /** Goes up with every change made here, to spot answers from before it. */
  const changeNo = useRef(0);

  useEffect(
    () =>
      trackList((change) => {
        changeNo.current++;
        setLoaded(
          (previous) =>
            previous && { ...previous, items: change(previous.items) },
        );
      }),
    [trackList],
  );

  const fetchPage = useCallback(
    async (cursor?: string): Promise<Loaded> => {
      const accessToken = authStorage.getAccessToken();

      if (!accessToken) {
        throw new Error("Please sign in again.");
      }

      for (;;) {
        const startedAt = changeNo.current;
        const page = await notificationService.list(accessToken, {
          filter,
          limit,
          cursor,
        });

        if (startedAt === changeNo.current) {
          return page;
        }
      }
    },
    [filter, limit],
  );

  const reload = useCallback(() => {
    let cancelled = false;

    fetchPage()
      .then((fresh) => {
        if (!cancelled) {
          setLoaded((previous) => mergeFirstPage(previous, fresh));
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchPage]);

  useEffect(() => reload(), [reload, latestId]);

  const nextCursor = loaded?.nextCursor;

  const loadMore = useCallback(async () => {
    if (!nextCursor) {
      return;
    }

    setMore("loading");

    try {
      const page = await fetchPage(nextCursor);

      // Unless the list was replaced in the meantime.
      setLoaded((previous) =>
        previous?.nextCursor === nextCursor
          ? {
              items: [...previous.items, ...page.items],
              nextCursor: page.nextCursor,
            }
          : previous,
      );
      setMore("idle");
    } catch {
      setMore("failed");
    }
  }, [fetchPage, nextCursor]);

  const items: AppNotification[] | null =
    loaded?.items.filter(
      (item) =>
        !hiddenIds.has(item.id) && (filter !== "unread" || !item.readAt),
    ) ?? null;

  return {
    /** Null while loading for the first time. */
    items,
    /** Only matters while there is nothing to show. */
    failed,
    reload,
    hasMore: !!nextCursor,
    more,
    loadMore,
  };
}
