import { redirect } from "next/navigation";

import { NotificationList } from "@/components/dashboard/notifications/NotificationList";
import {
  SELLER_FILTERS,
  filterFromPath,
} from "@/components/dashboard/notifications/notification-filters";

export default async function Page({
  params,
}: {
  params: Promise<{ filter?: string[] }>;
}) {
  const filter = filterFromPath((await params).filter, SELLER_FILTERS);

  if (!filter) {
    redirect("/vendor/notifications");
  }

  return <NotificationList filter={filter} />;
}
