"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Popover } from "radix-ui";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { NotificationRow } from "./NotificationRow";
import { useNotifications } from "./NotificationsProvider";

export function NotificationBell() {
  const {
    items,
    unreadCount,
    failed,
    pageUrl,
    refresh,
    markRead,
    markAllRead,
  } = useNotifications();
  const [open, setOpen] = useState(false);
  const countLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);

    if (next) {
      refresh();
    }
  };

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative pointer-coarse:size-11"
          aria-label={
            unreadCount > 0
              ? `Notifications, ${countLabel} unread`
              : "Notifications"
          }
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-semibold text-white">
              {countLabel}
            </span>
          )}
        </Button>
      </Popover.Trigger>

      {/* Tells screen readers when a new one arrives. */}
      <span aria-live="polite" className="sr-only">
        {unreadCount > 0 ? `${countLabel} unread notifications` : ""}
      </span>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-label="Notifications"
          className="z-50 flex max-h-(--radix-popover-content-available-height) w-[calc(100vw-1.5rem)] max-w-96 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-primary pointer-coarse:h-11"
                onClick={() => void markAllRead()}
              >
                Mark all as read
              </Button>
            )}
          </div>

          <div className="max-h-96 flex-1 overflow-y-auto">
            {items === null ? (
              failed ? (
                <div className="px-4 py-8 text-center text-sm text-slate-600">
                  <p>Couldn&apos;t load notifications.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={refresh}
                  >
                    Try again
                  </Button>
                </div>
              ) : (
                <div className="space-y-3 p-4" aria-label="Loading">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              )
            ) : items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-500">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item.id}>
                    <NotificationRow
                      notification={item}
                      onOpen={(notification) => {
                        void markRead(notification);
                        setOpen(false);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href={pageUrl}
            onClick={() => setOpen(false)}
            className="border-t border-slate-200 px-4 py-3 text-center text-sm font-semibold text-primary outline-none hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:underline"
          >
            See all notifications
          </Link>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
