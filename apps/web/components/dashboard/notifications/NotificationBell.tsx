"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";

import { UnreadCount } from "./NotificationParts";
import { NotificationPopupRow } from "./NotificationPopupRow";
import { NotificationRowsSkeleton } from "./NotificationRowsSkeleton";
import { useNotifications } from "./NotificationsProvider";
import { useNotificationList } from "./use-notification-list";

const POPUP_SIZE = 6;

const POPUP_TABS = [
  { filter: "all", label: "All", empty: "New updates will show up here." },
  { filter: "unread", label: "Unread", empty: "You've read everything." },
] as const;

const TAB_CLASS =
  "flex-none px-1 data-active:text-primary after:bg-primary group-data-horizontal/tabs:after:-bottom-px focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:outline-none focus-visible:ring-inset";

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
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button {...button}>{content}</Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            collisionPadding={12}
            aria-label="Notifications"
            className="max-h-(--radix-popover-content-available-height) w-[448px] gap-0 overflow-hidden rounded-xl p-0 shadow-xl motion-reduce:animate-none"
          >
            {/* Mounted while open, so it always shows the latest. */}
            <Popup onClose={() => setOpen(false)} />
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

function Popup({ onClose }: { onClose: () => void }) {
  const { unreadCount, pageUrl, markAllRead } = useNotifications();
  const tabs = useRef<HTMLDivElement>(null);

  const handleMarkAllRead = async () => {
    await markAllRead();
    // The button is off now, so keyboard users continue at the tabs.
    tabs.current?.querySelector<HTMLElement>("[data-state=active]")?.focus();
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-3 pr-3 pl-5">
        <h2 className="text-base font-semibold text-slate-900">
          Notifications
        </h2>
        <Button
          variant="link"
          className="px-2 pointer-coarse:h-11"
          disabled={unreadCount === 0}
          onClick={() => void handleMarkAllRead()}
        >
          Mark all as read
        </Button>
      </div>

      <Tabs defaultValue="all" className="min-h-0 flex-1 gap-0">
        <TabsList
          ref={tabs}
          variant="line"
          aria-label="Filter notifications"
          className="w-full shrink-0 justify-start gap-5 border-b border-slate-200 px-4 py-0 group-data-horizontal/tabs:h-10 pointer-coarse:group-data-horizontal/tabs:h-11"
        >
          {POPUP_TABS.map(({ filter, label }) => (
            <TabsTrigger key={filter} value={filter} className={TAB_CLASS}>
              {label}
              {filter === "unread" && unreadCount > 0 && (
                <UnreadCount>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </UnreadCount>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {POPUP_TABS.map(({ filter, empty }) => (
          <TabsContent
            key={filter}
            value={filter}
            className="max-h-[360px] min-h-0 overflow-y-auto overscroll-contain focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-inset"
          >
            <PopupList filter={filter} empty={empty} onClose={onClose} />
          </TabsContent>
        ))}
      </Tabs>

      <Link
        href={pageUrl}
        onClick={onClose}
        className="relative border-t border-slate-200 px-5 py-3.5 text-center text-sm font-medium text-primary shadow-[0_-4px_12px_-4px_rgba(15,23,42,0.1)] outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-inset"
      >
        View all notifications
      </Link>
    </>
  );
}

function PopupList({
  filter,
  empty,
  onClose,
}: {
  filter: (typeof POPUP_TABS)[number]["filter"];
  empty: string;
  onClose: () => void;
}) {
  const { setRead } = useNotifications();
  const { items, failed, reload } = useNotificationList(filter, POPUP_SIZE);

  if (items === null && failed) {
    return (
      <div role="alert" className="px-5 py-10 text-center">
        <p className="text-sm text-slate-700">
          Couldn&apos;t load your notifications.
        </p>
        <Button variant="outline" className="mt-4" onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }

  if (items === null) {
    return <NotificationRowsSkeleton count={3} />;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-5 py-10 text-center">
        <span
          aria-hidden
          className="flex size-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary"
        >
          <CheckCheck className="size-5" />
        </span>
        <p className="mt-3 font-semibold text-slate-900">
          You&apos;re all caught up
        </p>
        <p className="mt-0.5 text-slate-600">{empty}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-slate-200">
      {items.slice(0, POPUP_SIZE).map((item) => (
        <li key={item.id}>
          <NotificationPopupRow
            notification={item}
            onOpen={(notification) => {
              void setRead(notification, true, { quiet: true });
              onClose();
            }}
          />
        </li>
      ))}
    </ul>
  );
}
