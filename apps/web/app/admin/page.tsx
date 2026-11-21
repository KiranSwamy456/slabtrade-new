"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/auth/auth-guard";
import { authStorage } from "@/lib/auth/auth-storage";
import { orderService, type AdminOrder } from "@/services/order.service";
import { slabService, type AdminSlabListing } from "@/services/slab.service";
import { userService, type UserListItem } from "@/services/user.service";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { OrderStatusCard } from "@/components/dashboard/OrderStatusCard";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { AdminHero } from "@/components/dashboard/admin/AdminHero";
import { AdminStatCards } from "@/components/dashboard/admin/AdminStatCards";
import { LatestSubmissionsCard } from "@/components/dashboard/admin/LatestSubmissionsCard";
import { RecentOrdersCard } from "@/components/dashboard/admin/RecentOrdersCard";
import { UsersByRoleCard } from "@/components/dashboard/admin/UsersByRoleCard";
import {
  buildRoleBreakdown,
  computeAdminMetrics,
} from "@/components/dashboard/admin/admin-metrics";
import {
  buildStatusBreakdown,
  sortNewestFirst,
} from "@/components/dashboard/dashboard-utils";

export default function AdminDashboardPage() {
  const { user } = useAuthGuard({ allowedRoles: ["admin"] });

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [listings, setListings] = useState<AdminSlabListing[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      return;
    }

    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      toast.error("Authentication required", {
        description: "Please sign in again.",
      });
      setLoading(false);
      return;
    }

    Promise.all([
      userService.listUsers(accessToken),
      slabService.getAdminListings(accessToken),
      orderService.getAllOrders(accessToken),
    ])
      .then(([usersResponse, listingsResponse, ordersResponse]) => {
        setUsers(usersResponse.data);
        setListings(sortNewestFirst(listingsResponse.data));
        setOrders(sortNewestFirst(ordersResponse.data));
      })
      .catch((error) => {
        toast.error("Failed to load dashboard", {
          description:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      })
      .finally(() => setLoading(false));
  }, [user]);

  const metrics = useMemo(
    () => computeAdminMetrics(users, listings, orders),
    [users, listings, orders],
  );
  const roleRows = useMemo(() => buildRoleBreakdown(users), [users]);
  const statusRows = useMemo(() => buildStatusBreakdown(orders), [orders]);
  const pending = useMemo(
    () => listings.filter((listing) => listing.approvalStatus === "Pending"),
    [listings],
  );

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <AdminHero
        firstName={user.firstName}
        pending={loading ? null : pending}
      />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <AdminStatCards metrics={metrics} />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RecentOrdersCard orders={orders} />
            </div>
            <div className="flex flex-col gap-4">
              <OrderStatusCard
                rows={statusRows}
                description="Orders across the whole marketplace"
              />
              <ProfileCard user={user} className="flex-1" />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <LatestSubmissionsCard listings={listings.slice(0, 4)} />
            </div>
            <UsersByRoleCard
              rows={roleRows}
              inactiveUsers={metrics.inactiveUsers}
            />
          </div>
        </>
      )}
    </div>
  );
}
