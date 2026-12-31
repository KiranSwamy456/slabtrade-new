"use client";

/* eslint-disable @next/next/no-img-element -- photos are served from the API's /uploads path */

import { useRef, useState } from "react";
import Link from "next/link";
import { Mail, MailOpen, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification.service";
import { getSlabImageUrl } from "@/services/slab.service";

import { formatExactTime, formatRelativeTime } from "./notification-dates";
import { notificationKind } from "./notification-kinds";

/** Stretches a link or button over the whole row. */
const COVER_CLASS =
  "outline-none after:absolute after:inset-0 after:content-['']";

/** Paths in this app only, never "//other-site.com". */
const isInternal = (link: string | null): link is string =>
  !!link && /^\/(?![/\\])/.test(link);

interface NotificationRowProps {
  notification: AppNotification;
  /** The row was clicked. Its link opens by itself. */
  onOpen: (notification: AppNotification) => void;
  /** Leave both out for a compact row without buttons. */
  onSetRead?: (notification: AppNotification, read: boolean) => void;
  onDelete?: (notification: AppNotification) => void;
}

export function NotificationRow({
  notification,
  onOpen,
  onSetRead,
  onDelete,
}: NotificationRowProps) {
  const { title, message, link, createdAt } = notification;
  const unread = !notification.readAt;
  const { action, isTask } = notificationKind(notification);
  const row = useRef<HTMLElement>(null);

  return (
    <article
      ref={row}
      data-notification={notification.id}
      className={cn(
        "group relative flex gap-3 p-4 transition-colors duration-150 hover:bg-slate-50 has-[[data-cover]:focus-visible]:ring-2 has-[[data-cover]:focus-visible]:ring-primary/60 has-[[data-cover]:focus-visible]:ring-inset motion-reduce:transition-none",
        unread && "bg-teal-50/70 hover:bg-teal-50",
      )}
    >
      <NotificationPicture
        // Starts over when the photo changes.
        key={notification.image}
        notification={notification}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-x-3 max-sm:flex-col">
          <h4
            className={cn(
              "min-w-0 text-sm leading-5 break-words text-slate-900",
              unread ? "font-semibold" : "font-normal",
            )}
          >
            {unread && (
              <>
                <span
                  aria-hidden
                  className="mr-2 inline-block size-2 rounded-full bg-primary align-middle"
                />
                <span className="sr-only">Unread: </span>
              </>
            )}
            {isInternal(link) ? (
              <Link
                data-cover
                href={link}
                onClick={() => onOpen(notification)}
                className={COVER_CLASS}
              >
                {title}
              </Link>
            ) : (
              <button
                data-cover
                type="button"
                onClick={() => onOpen(notification)}
                className={cn(COVER_CLASS, "text-left")}
              >
                {title}
              </button>
            )}
          </h4>
          {/* Above the stretched link, so hovering it shows the exact date. */}
          <time
            dateTime={createdAt}
            title={formatExactTime(createdAt)}
            onClick={() =>
              row.current?.querySelector<HTMLElement>("[data-cover]")?.click()
            }
            className="relative z-10 shrink-0 cursor-pointer text-xs leading-5 text-slate-600"
          >
            {formatRelativeTime(createdAt)}
          </time>
        </div>

        <p className="mt-0.5 text-sm leading-5 break-words text-slate-600">
          {message}
        </p>

        {isTask && (
          <p
            className={cn(
              "mt-2 inline-block rounded-md px-2 py-0.5 text-xs font-medium",
              notification.needsAction
                ? "bg-amber-100 text-amber-900"
                : "bg-slate-100 text-slate-700",
            )}
          >
            {notification.needsAction ? "Needs action" : "No action needed"}
          </p>
        )}

        {onSetRead && onDelete && (
          <div className="mt-1 flex min-h-8 items-center justify-between gap-2">
            <span
              aria-hidden
              className="text-sm font-medium text-primary underline-offset-4 group-hover:underline"
            >
              {isInternal(link) && action}
            </span>
            {/* Always visible on touch screens, which can't hover. */}
            <span className="relative z-10 -mr-2 flex gap-1 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none pointer-fine:opacity-0">
              <RowButton
                label={unread ? "Mark as read" : "Mark as unread"}
                about={title}
                onClick={() => onSetRead(notification, unread)}
              >
                {unread ? <MailOpen /> : <Mail />}
              </RowButton>
              <RowButton
                label="Delete"
                about={title}
                onClick={() => onDelete(notification)}
              >
                <Trash2 />
              </RowButton>
            </span>
          </div>
        )}
      </div>
    </article>
  );
}

function RowButton({
  label,
  about,
  onClick,
  children,
}: {
  label: string;
  /** Title of the row, so screen readers can tell the buttons apart. */
  about: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={`${label}: ${about}`}
      onClick={onClick}
      className="text-slate-600 hover:bg-slate-200/70 focus-visible:ring-primary/60 pointer-coarse:size-11"
    >
      {children}
    </Button>
  );
}

/** The slab photo with a small type icon on it, or just the icon. */
function NotificationPicture({
  notification,
}: {
  notification: AppNotification;
}) {
  const [broken, setBroken] = useState(false);
  const { Icon, tint } = notificationKind(notification);

  if (!notification.image || broken) {
    return (
      <span
        aria-hidden
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          tint,
        )}
      >
        <Icon className="size-5" />
      </span>
    );
  }

  return (
    <span aria-hidden className="relative size-10 shrink-0">
      <img
        src={getSlabImageUrl(notification.image)}
        alt=""
        onError={() => setBroken(true)}
        className="size-full rounded-lg border border-slate-200 object-cover"
      />
      <span className="absolute -right-1.5 -bottom-1.5 rounded-full bg-white p-0.5">
        <span
          className={cn(
            "flex size-4 items-center justify-center rounded-full",
            tint,
          )}
        >
          <Icon className="size-3" />
        </span>
      </span>
    </span>
  );
}
