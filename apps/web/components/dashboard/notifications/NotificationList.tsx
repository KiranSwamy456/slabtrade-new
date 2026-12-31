"use client";

import { useEffect } from "react";
import { BellRing, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type {
  AppNotification,
  NotificationFilter,
} from "@/services/notification.service";

import { groupByPeriod } from "./notification-dates";
import { NotificationRow } from "./NotificationRow";
import { NotificationRowsSkeleton } from "./NotificationRowsSkeleton";
import { useNotifications } from "./NotificationsProvider";
import { useNotificationList } from "./use-notification-list";

const PAGE_SIZE = 20;

const CARD_CLASS =
  "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm";

const EMPTY: Record<NotificationFilter, { title: string; text: string }> = {
  all: {
    title: "You're all caught up",
    text: "New updates will show up here.",
  },
  unread: {
    title: "You're all caught up",
    text: "You've read everything.",
  },
  orders: {
    title: "No order updates yet",
    text: "You'll hear from us here when an order changes.",
  },
  slabs: {
    title: "No slab updates yet",
    text: "You'll hear from us here when a lot needs you or changes.",
  },
};

/** After a row disappears, keyboard users continue at the one that follows. */
function focusRowAfter(id: string) {
  const rows = [
    ...document.querySelectorAll<HTMLElement>("main [data-notification]"),
  ];
  const index = rows.findIndex((row) => row.dataset.notification === id);
  const next = (rows[index + 1] ?? rows[index - 1])?.dataset.notification;

  window.requestAnimationFrame(() => {
    const target = next
      ? document.querySelector<HTMLElement>(
          `main [data-notification="${next}"] [data-cover]`,
        )
      : document.getElementById("notifications-title");

    target?.focus({ preventScroll: true });
  });
}

export function NotificationList({ filter }: { filter: NotificationFilter }) {
  const { setRead, remove } = useNotifications();
  const { items, failed, reload, hasMore, more, loadMore } =
    useNotificationList(filter, PAGE_SIZE);
  const usedUp = items?.length === 0 && hasMore;

  // Everything loaded was read or deleted: bring in the next ones.
  useEffect(() => {
    if (usedUp && more === "idle") {
      void loadMore();
    }
  }, [usedUp, more, loadMore]);

  if ((items === null && failed) || (usedUp && more === "failed")) {
    return (
      <div role="alert" className={`${CARD_CLASS} px-6 py-12 text-center`}>
        <p className="font-semibold text-slate-900">
          Couldn&apos;t load your notifications
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Check your connection and try again.
        </p>
        <Button
          variant="outline"
          className="mt-4 h-9 px-4 pointer-coarse:h-11"
          onClick={() => (usedUp ? void loadMore() : reload())}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (items === null || usedUp) {
    return (
      <div className={CARD_CLASS}>
        <NotificationRowsSkeleton count={5} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={`${CARD_CLASS} px-6 py-12 text-center`}>
        <BellRing aria-hidden className="mx-auto size-6 text-primary" />
        <p className="mt-3 font-semibold text-slate-900">
          {EMPTY[filter].title}
        </p>
        <p className="mt-1 text-sm text-slate-600">{EMPTY[filter].text}</p>
      </div>
    );
  }

  const handleSetRead = (notification: AppNotification, read: boolean) => {
    if (filter === "unread" && read) {
      focusRowAfter(notification.id);
    }

    void setRead(notification, read);
  };

  const handleDelete = (notification: AppNotification) => {
    focusRowAfter(notification.id);
    remove(notification);
  };

  return (
    <div className="space-y-6">
      {groupByPeriod(items).map((group) => (
        <section key={group.period} aria-label={group.period}>
          <h3 className="mb-2 text-sm font-medium text-slate-600">
            {group.period}
          </h3>
          <ul className={`${CARD_CLASS} divide-y divide-slate-200`}>
            {group.items.map((item) => (
              <li key={item.id}>
                <NotificationRow
                  notification={item}
                  onOpen={(notification) =>
                    void setRead(notification, true, { quiet: true })
                  }
                  onSetRead={handleSetRead}
                  onDelete={handleDelete}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {hasMore && (
        <div className="text-center">
          {more === "failed" && (
            <p role="alert" className="mb-2 text-sm text-red-700">
              Couldn&apos;t load more. Try again.
            </p>
          )}
          <Button
            variant="outline"
            className="h-9 border-slate-300 px-4 pointer-coarse:h-11"
            disabled={more === "loading"}
            onClick={() => void loadMore()}
          >
            {more === "loading" && (
              <Loader2 className="animate-spin motion-reduce:animate-none" />
            )}
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
