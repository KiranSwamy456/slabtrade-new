"use client";

import { useEffect, type ReactNode } from "react";
import { CheckCheck, CloudOff, Loader2 } from "lucide-react";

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
      <div role="alert">
        <Message
          icon={<CloudOff className="size-6" />}
          title="Couldn't load your notifications"
          text="Check your connection and try again."
        >
          <Button
            variant="outline"
            className="mt-5 h-9 border-slate-300 px-4 pointer-coarse:h-11"
            onClick={() => (usedUp ? void loadMore() : reload())}
          >
            Retry
          </Button>
        </Message>
      </div>
    );
  }

  if (items === null || usedUp) {
    return <NotificationRowsSkeleton count={5} />;
  }

  if (items.length === 0) {
    return (
      <Message
        icon={<CheckCheck className="size-6" />}
        title={EMPTY[filter].title}
        text={EMPTY[filter].text}
      />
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
    <div className="divide-y divide-slate-200">
      {groupByPeriod(items).map((group) => (
        <section key={group.period} aria-label={group.period}>
          <h3 className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 @2xl:px-5">
            {group.period}
          </h3>
          <ul className="divide-y divide-slate-200">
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

      {hasMore ? (
        <div className="px-4 py-3 text-center">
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
      ) : (
        <p className="px-4 py-3.5 text-center text-xs text-slate-500">
          No older notifications
        </p>
      )}
    </div>
  );
}

/** Shown in the card when there are no rows. */
function Message({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-2xl bg-primary/[0.08] text-primary"
      >
        {icon}
      </span>
      <p className="mt-4 text-base font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm text-slate-600">{text}</p>
      {children}
    </div>
  );
}
