/** Pieces the page row and the popup row share. */
import type { ReactNode } from "react";
import Link from "next/link";

import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification.service";
import { getSlabImageUrl } from "@/services/slab.service";

import { formatExactTime, formatRelativeTime } from "./notification-dates";
import { notificationKind } from "./notification-kinds";

/** For the row itself: shows the focus of the title around the whole row. */
export const ROW_FOCUS_CLASS =
  "has-[[data-cover]:focus-visible]:ring-2 has-[[data-cover]:focus-visible]:ring-primary/60 has-[[data-cover]:focus-visible]:ring-inset";

/** Stretches a link or button over the whole row. */
const COVER_CLASS =
  "outline-none after:absolute after:inset-0 after:content-['']";

/** Paths in this app only, never "//other-site.com". */
export const isInternal = (link: string | null): link is string =>
  !!link && /^\/(?![/\\])/.test(link);

/** The title, clickable over the whole row. */
export function NotificationTitle({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  /** The row was clicked. Its link opens by itself. */
  onOpen: (notification: AppNotification) => void;
}) {
  const { title, link, readAt } = notification;

  return (
    <h4
      className={cn(
        "min-w-0 text-sm leading-5 break-words",
        readAt ? "font-medium text-slate-800" : "font-semibold text-slate-900",
      )}
    >
      {!readAt && <span className="sr-only">Unread: </span>}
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
        <Button
          data-cover
          type="button"
          variant="ghost"
          onClick={() => onOpen(notification)}
          // Moving it while pressed would shrink the clickable area.
          className={cn(
            "h-auto justify-start border-0 p-0 text-left leading-5 font-[inherit] whitespace-normal hover:bg-transparent focus-visible:ring-0 active:not-aria-[haspopup]:translate-none",
            COVER_CLASS,
          )}
        >
          {title}
        </Button>
      )}
    </h4>
  );
}

/** Lies above the stretched title, so hovering it shows the exact date. */
export function NotificationTime({ value }: { value: string }) {
  return (
    <time
      dateTime={value}
      title={formatExactTime(value)}
      onClick={(event) =>
        event.currentTarget
          .closest("[data-notification]")
          ?.querySelector<HTMLElement>("[data-cover]")
          ?.click()
      }
      className="relative z-10 shrink-0 cursor-pointer text-xs leading-5 text-slate-500"
    >
      {formatRelativeTime(value)}
    </time>
  );
}

/** The slab photo with a small type icon on it, or just the icon. */
export function NotificationPicture({
  notification,
  className,
}: {
  notification: AppNotification;
  className?: string;
}) {
  const { Icon, tint } = notificationKind(notification);

  return (
    <Avatar
      aria-hidden
      className={cn("size-10 after:hidden", className)}
      // Starts over when the photo changes.
      key={notification.image}
    >
      {notification.image && (
        <>
          <AvatarImage
            src={getSlabImageUrl(notification.image)}
            alt=""
            className="peer rounded-[inherit] border border-slate-200"
          />
          <AvatarBadge
            className={cn(
              // Only on a photo: without one the big icon says it already.
              "-right-1.5 -bottom-1.5 size-4! ring-white not-peer-data-[slot=avatar-image]:hidden [&>svg]:size-3!",
              tint,
            )}
          >
            <Icon />
          </AvatarBadge>
        </>
      )}
      <AvatarFallback className={cn("rounded-[inherit]", tint)}>
        <Icon className="size-5" />
      </AvatarFallback>
    </Avatar>
  );
}

export function UnreadCount({ children }: { children: ReactNode }) {
  return (
    <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-white tabular-nums">
      {children}
    </span>
  );
}
