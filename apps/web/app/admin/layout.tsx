"use client";

import type { ReactNode } from "react";
import {
  Globe,
  Layers,
  LayoutDashboard,
  ShoppingCart,
  Users,
} from "lucide-react";

import { usePendingRequestCount } from "@/components/dashboard/countries/pending-requests";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";

const NAV_ITEMS = [
  { title: "Dashboard", url: "/admin", icon: LayoutDashboard },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Slabs", url: "/admin/slabs", icon: Layers },
  { title: "Orders", url: "/admin/orders", icon: ShoppingCart },
];

const COUNTRY_REQUESTS = {
  title: "Country Requests",
  url: "/admin/country-requests",
  icon: Globe,
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pendingRequests = usePendingRequestCount();

  return (
    <DashboardLayout
      allowedRoles={["admin"]}
      navItems={[...NAV_ITEMS, { ...COUNTRY_REQUESTS, badge: pendingRequests }]}
      title="Admin Panel"
      notificationsUrl="/admin/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
