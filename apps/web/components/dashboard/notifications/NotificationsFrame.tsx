"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, CheckCheck } from "lucide-react";

import { AuroraBanner } from "@/components/dashboard/AuroraBanner";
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

/** Banner and card around the list. Stays in place when the tab changes. */
export function NotificationsFrame({
  filters,
  children,
}: {
  filters: NotificationFilters;
  children: ReactNode;
}) {
  const { unreadCount, pageUrl, markAllRead } = useNotifications();
  const pathname = usePathname();

  const handleMarkAllRead = async () => {
    await markAllRead();
    // The button is off now, so keyboard users continue at the top.
    document.getElementById("notifications-title")?.focus();
  };

  return (
    <div className="space-y-6">
      <AuroraBanner>
        <div className="relative flex min-h-14 flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="flex min-w-0 items-center gap-4">
            <span
              aria-hidden
              className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15"
            >
              <BellRing className="size-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="notifications-title"
                tabIndex={-1}
                className="text-xl font-bold tracking-tight outline-none"
              >
                Notifications
              </h2>
              <p className="mt-0.5 text-[13px] text-white/75">
                {unreadCount > 0 ? `${unreadCount} unread` : "Nothing unread"}
              </p>
            </div>
          </div>

          <Button
            className="h-9 bg-white px-3.5 text-[#052a2e] hover:bg-white/90 focus-visible:ring-white/60 disabled:bg-white/10 disabled:text-white/70 disabled:opacity-100 pointer-coarse:h-11"
            disabled={unreadCount === 0}
            onClick={() => void handleMarkAllRead()}
          >
            <CheckCheck />
            Mark all as read
          </Button>
        </div>
      </AuroraBanner>

      {/* Rows look at the width of this card, not of the screen. */}
      <div className="@container overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <nav
          aria-label="Filter notifications"
          className="flex gap-1 border-b border-slate-200 p-2 @2xl:px-3"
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
                  "inline-flex h-9 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary/60 motion-reduce:transition-none pointer-coarse:h-11",
                  active
                    ? "bg-primary/10 font-semibold text-primary"
                    : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {FILTER_LABELS[filter]}
                {filter === "unread" && unreadCount > 0 && (
                  <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-white tabular-nums">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {children}
      </div>
    </div>
  );
}
