"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification.service";
import { formatShortDate } from "@/components/dashboard/dashboard-utils";

const relative = new Intl.RelativeTimeFormat("en-US", {
  numeric: "auto",
  style: "short",
});

/** "Just now", "5 min. ago", "yesterday", then the date after a week. */
export function formatRelativeTime(value: string): string {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const minutes = Math.trunc(seconds / 60);
  const hours = Math.trunc(minutes / 60);
  const days = Math.trunc(hours / 24);

  if (minutes > -1) return "Just now";
  if (hours > -1) return relative.format(minutes, "minute");
  if (days > -1) return relative.format(hours, "hour");
  if (days > -7) return relative.format(days, "day");

  return formatShortDate(value);
}

interface NotificationRowProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}

export function NotificationRow({
  notification,
  onOpen,
}: NotificationRowProps) {
  const unread = !notification.readAt;
  const className = cn(
    "flex w-full gap-3 px-4 py-3 text-left transition-colors outline-none hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset",
    unread && "bg-primary/[0.04]",
  );
  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "mt-1.5 size-2 shrink-0 rounded-full",
          unread ? "bg-primary" : "bg-transparent",
        )}
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span
            className={cn(
              "text-sm text-slate-900",
              unread ? "font-semibold" : "font-medium",
            )}
          >
            {unread && <span className="sr-only">Unread: </span>}
            {notification.title}
          </span>
          <time
            dateTime={notification.createdAt}
            title={new Date(notification.createdAt).toLocaleString("en-US")}
            className="shrink-0 text-xs text-slate-500"
          >
            {formatRelativeTime(notification.createdAt)}
          </time>
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug break-words text-slate-600">
          {notification.message}
        </span>
      </span>
    </>
  );

  return notification.link ? (
    <Link
      href={notification.link}
      onClick={() => onOpen(notification)}
      className={className}
    >
      {content}
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={className}
    >
      {content}
    </button>
  );
}
