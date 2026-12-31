"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/dashboard/LoadError";
import { PagePager } from "@/components/dashboard/PagePager";
import { authStorage } from "@/lib/auth/auth-storage";
import {
  notificationService,
  type NotificationPage,
} from "@/services/notification.service";

import { NotificationRow } from "./NotificationRow";
import { useNotifications } from "./NotificationsProvider";

const PAGE_SIZE = 20;

/** Full list, the same for every role. */
export function NotificationsPage() {
  const { latestId, unreadCount, markRead, markAllRead } = useNotifications();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<NotificationPage | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    notificationService
      .list(accessToken, page, PAGE_SIZE)
      .then((next) => {
        if (!cancelled) {
          setData(next);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  // Also when a new one arrives, or some are read from the bell.
  useEffect(() => load(), [load, latestId, unreadCount]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Notifications</h2>
          <p className="mt-1 text-slate-500">
            {unreadCount > 0
              ? `${unreadCount} unread`
              : "You're all caught up."}
          </p>
        </div>
        <Button
          variant="outline"
          className="pointer-coarse:h-11"
          disabled={unreadCount === 0}
          onClick={() => void markAllRead()}
        >
          Mark all as read
        </Button>
      </div>

      {failed && !data ? (
        <LoadError
          message="Couldn't load your notifications."
          onRetry={() => load()}
        />
      ) : !data ? (
        <Card className="gap-3 border border-slate-200 p-4 shadow-sm ring-0">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-12 w-full" />
          ))}
        </Card>
      ) : data.total === 0 ? (
        <Card className="items-center gap-2 border border-dashed border-slate-300 px-6 py-14 text-center shadow-none ring-0">
          <Bell className="size-7 text-slate-400" />
          <p className="font-semibold text-slate-900">No notifications yet</p>
          <p className="text-sm text-slate-500">
            You&apos;ll see updates here as they happen.
          </p>
        </Card>
      ) : (
        <div>
          <Card className="gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
            <ul className="divide-y divide-slate-100">
              {data.items.map((item) => (
                <li key={item.id}>
                  <NotificationRow
                    notification={item}
                    onOpen={(notification) => void markRead(notification)}
                  />
                </li>
              ))}
            </ul>
          </Card>
          <PagePager
            page={page}
            pageSize={PAGE_SIZE}
            total={data.total}
            noun="notification"
            onPage={setPage}
          />
        </div>
      )}
    </div>
  );
}
