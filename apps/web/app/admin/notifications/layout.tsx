import type { ReactNode } from "react";

import { NotificationsFrame } from "@/components/dashboard/notifications/NotificationsFrame";
import { SELLER_FILTERS } from "@/components/dashboard/notifications/notification-filters";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <NotificationsFrame filters={SELLER_FILTERS}>{children}</NotificationsFrame>
  );
}
