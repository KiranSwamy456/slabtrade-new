"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { NotificationFilter } from "@/services/notification.service";

import type { NotificationFilters } from "./notification-filters";
import { useNotifications } from "./NotificationsProvider";

const FILTER_LABELS: Record<NotificationFilter, string> = {
  all: "All",
  unread: "Unread",
  orders: "Orders",
  slabs: "Slabs",
};

/** Heading and tabs around the list. Stays in place when the tab changes. */
export function NotificationsFrame({
  filters,
  children,
}: {
  filters: NotificationFilters;
  children: ReactNode;
}) {
  const { unreadCount, pageUrl, markAllRead } = useNotifications();
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div>
          <h2
            id="notifications-title"
            tabIndex={-1}
            className="text-2xl font-bold text-slate-900 outline-none"
          >
            Notifications
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {unreadCount > 0 ? `${unreadCount} unread` : "Nothing unread"}
          </p>
        </div>
        <Button
          variant="outline"
          className="h-9 border-slate-300 px-3 pointer-coarse:h-11"
          disabled={unreadCount === 0}
          onClick={() => void markAllRead()}
        >
          Mark all as read
        </Button>
      </div>

      <nav
        aria-label="Filter notifications"
        className="mt-6 flex gap-6 border-b border-slate-300"
      >
        {filters.map((filter) => {
          const href = filter === "all" ? pageUrl : `${pageUrl}/${filter}`;
          const active = pathname === href;

          return (
            <Link
              key={filter}
              href={href}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex h-11 min-w-11 items-center justify-center rounded-t border-b-2 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary/60 motion-reduce:transition-none",
                active
                  ? "border-primary font-semibold text-primary"
                  : "border-transparent font-medium text-slate-600 hover:text-slate-900",
              )}
            >
              {FILTER_LABELS[filter]}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6">{children}</div>
    </div>
  );
}
