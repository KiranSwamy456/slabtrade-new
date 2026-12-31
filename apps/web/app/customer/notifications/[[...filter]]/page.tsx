import { redirect } from "next/navigation";

import { NotificationList } from "@/components/dashboard/notifications/NotificationList";
import {
  CUSTOMER_FILTERS,
  filterFromPath,
} from "@/components/dashboard/notifications/notification-filters";

export default async function Page({
  params,
}: {
  params: Promise<{ filter?: string[] }>;
}) {
  const filter = filterFromPath((await params).filter, CUSTOMER_FILTERS);

  if (!filter) {
    redirect("/customer/notifications");
  }

  return <NotificationList filter={filter} />;
}
