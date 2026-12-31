import { cn } from "@/lib/utils";
import type { AppNotification } from "@/services/notification.service";

import {
  NotificationPicture,
  NotificationTime,
  NotificationTitle,
  ROW_FOCUS_CLASS,
} from "./NotificationParts";

/** One notification in the popup under the bell. */
export function NotificationPopupRow({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
}) {
  const unread = !notification.readAt;

  return (
    <article
      data-notification={notification.id}
      className={cn(
        "relative flex gap-3 px-5 py-4 transition-colors duration-150 hover:bg-slate-50 motion-reduce:transition-none",
        ROW_FOCUS_CLASS,
        unread && "bg-teal-50/60 hover:bg-teal-50",
      )}
    >
      <NotificationPicture notification={notification} />

      <div className="min-w-0 flex-1">
        <NotificationTitle notification={notification} onOpen={onOpen} />
        <p className="mt-0.5 text-sm leading-5 break-words text-slate-600">
          {notification.message}
        </p>
        <div className="mt-1.5 flex items-center gap-2.5">
          <NotificationTime value={notification.createdAt} />
          {notification.needsAction && (
            <span className="rounded-md bg-amber-100 px-2 text-xs leading-5 font-medium text-amber-900">
              Needs action
            </span>
          )}
        </div>
      </div>

      {unread && (
        <span
          aria-hidden
          className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
        />
      )}
    </article>
  );
}
