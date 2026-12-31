"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { Popover } from "radix-ui";

import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

import { NotificationRow } from "./NotificationRow";
import { NotificationRowsSkeleton } from "./NotificationRowsSkeleton";
import { useNotifications } from "./NotificationsProvider";
import { useNotificationList } from "./use-notification-list";

const PANEL_SIZE = 6;

export function NotificationBell() {
  const { unreadCount, pageUrl } = useNotifications();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);

  const button = {
    variant: "ghost",
    size: "icon",
    className: "relative pointer-coarse:size-11",
    "aria-label":
      unreadCount > 0
        ? `Notifications, ${unreadCount} unread`
        : "Notifications",
  } as const;
  const content = (
    <>
      <Bell className="size-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-semibold text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </>
  );

  return (
    <>
      {/* Tells screen readers when a new one arrives. */}
      <span aria-live="polite" className="sr-only">
        {unreadCount > 0 ? `${unreadCount} unread notifications` : ""}
      </span>

      {isMobile ? (
        <Button {...button} asChild>
          <Link href={pageUrl}>{content}</Link>
        </Button>
      ) : (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>
            <Button {...button}>{content}</Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={8}
              collisionPadding={12}
              aria-label="Notifications"
              className="z-50 flex max-h-(--radix-popover-content-available-height) w-[380px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg outline-none"
            >
              {/* Mounted while open, so it always shows the latest. */}
              <BellPanel onClose={() => setOpen(false)} />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
    </>
  );
}

function BellPanel({ onClose }: { onClose: () => void }) {
  const { unreadCount, pageUrl, setRead, markAllRead } = useNotifications();
  const { items, failed, reload } = useNotificationList("all", PANEL_SIZE);

  return (
    <>
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-slate-200 py-2 pr-2 pl-4">
        <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
        {unreadCount > 0 && (
          <Button
            variant="ghost"
            className="text-primary pointer-coarse:h-11"
            onClick={() => void markAllRead()}
          >
            Mark all as read
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {items === null ? (
          failed ? (
            <div role="alert" className="px-4 py-8 text-center">
              <p className="text-sm text-slate-700">
                Couldn&apos;t load your notifications.
              </p>
              <Button variant="outline" className="mt-4" onClick={reload}>
                Retry
              </Button>
            </div>
          ) : (
            <NotificationRowsSkeleton count={3} />
          )
        ) : items.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-600">
            You&apos;re all caught up.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {items.slice(0, PANEL_SIZE).map((item) => (
              <li key={item.id}>
                <NotificationRow
                  notification={item}
                  onOpen={(notification) => {
                    void setRead(notification, true, { quiet: true });
                    onClose();
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link
        href={pageUrl}
        onClick={onClose}
        className="border-t border-slate-200 px-4 py-3 text-center text-sm font-medium text-primary outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-inset"
      >
        View all notifications
      </Link>
    </>
  );
}
