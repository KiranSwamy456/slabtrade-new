"use client";

import { Check, ChevronRight, Mail, MailOpen, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification.service";

import { notificationKind } from "./notification-kinds";
import {
  NotificationPicture,
  NotificationTime,
  NotificationTitle,
  ROW_FOCUS_CLASS,
  isInternal,
} from "./NotificationParts";

interface NotificationRowProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  onSetRead: (notification: AppNotification, read: boolean) => void;
  onDelete: (notification: AppNotification) => void;
}

/** One notification on the page, with its buttons. */
export function NotificationRow({
  notification,
  onOpen,
  onSetRead,
  onDelete,
}: NotificationRowProps) {
  const { title, message, link, createdAt } = notification;
  const unread = !notification.readAt;
  const { action, isTask } = notificationKind(notification);

  return (
    <article
      data-notification={notification.id}
      className={cn(
        "group relative flex gap-3 p-4 transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none @2xl:gap-4 @2xl:px-5",
        ROW_FOCUS_CLASS,
        unread &&
          "bg-teal-50/60 before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary hover:bg-teal-50",
      )}
    >
      <NotificationPicture
        notification={notification}
        className="rounded-lg @2xl:size-11"
      />

      {/* Side by side in a wide card, below each other in a narrow one. */}
      <div className="min-w-0 flex-1 @2xl:flex @2xl:items-center @2xl:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <NotificationTitle notification={notification} onOpen={onOpen} />
            <NotificationTime value={createdAt} />
            {isTask && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-xs leading-5",
                  notification.needsAction
                    ? "rounded-md bg-amber-100 px-2 font-medium text-amber-900"
                    : "text-slate-500",
                )}
              >
                {!notification.needsAction && (
                  <Check aria-hidden className="size-3.5" />
                )}
                {notification.needsAction ? "Needs action" : "No action needed"}
              </span>
            )}
          </div>

          <p className="mt-0.5 text-sm leading-5 break-words text-slate-600">
            {message}
          </p>
        </div>

        <div className="mt-2 flex min-h-8 shrink-0 items-center justify-between gap-2 @2xl:mt-0 @2xl:flex-row-reverse">
          {/* As wide as the longest one, so the buttons line up. */}
          <span aria-hidden className="flex @2xl:w-40 @2xl:justify-end">
            {isInternal(link) && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[13px] font-semibold",
                  notification.needsAction
                    ? "h-8 rounded-lg bg-primary pr-2 pl-3 text-white group-hover:bg-primary/90"
                    : "text-primary underline-offset-4 group-hover:underline",
                )}
              >
                {action}
                <ChevronRight className="size-4" />
              </span>
            )}
          </span>
          {/* Always visible on touch screens, which can't hover. */}
          <span className="relative z-10 -mr-2 flex gap-1 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none @2xl:mr-0 pointer-fine:opacity-0">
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
