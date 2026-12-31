import type { ReactNode } from "react";

import { NotificationsFrame } from "@/components/dashboard/notifications/NotificationsFrame";
import { CUSTOMER_FILTERS } from "@/components/dashboard/notifications/notification-filters";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <NotificationsFrame filters={CUSTOMER_FILTERS}>
      {children}
    </NotificationsFrame>
  );
}
