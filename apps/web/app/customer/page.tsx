"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/auth/auth-guard";
import { authStorage } from "@/lib/auth/auth-storage";
import { orderService, type Order } from "@/services/order.service";
import {
  slabService,
  type MarketplaceSlabListing,
} from "@/services/slab.service";
import { CustomerHero } from "@/components/dashboard/customer/CustomerHero";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { CustomerStatCards } from "@/components/dashboard/customer/CustomerStatCards";
import { LatestOrderCard } from "@/components/dashboard/customer/LatestOrderCard";
import { OrderStatusCard } from "@/components/dashboard/OrderStatusCard";
import { NewArrivalsCard } from "@/components/dashboard/customer/NewArrivalsCard";
import { SourcingOriginsCard } from "@/components/dashboard/customer/SourcingOriginsCard";
import {
  buildOriginBreakdown,
  computeCustomerMetrics,
  countCountries,
  findTopPort,
} from "@/components/dashboard/customer/customer-metrics";
import {
  buildStatusBreakdown,
  sortNewestFirst,
} from "@/components/dashboard/dashboard-utils";

export default function CustomerPage() {
  const { user } = useAuthGuard({ allowedRoles: ["customer"] });

  const [orders, setOrders] = useState<Order[]>([]);
  const [listings, setListings] = useState<MarketplaceSlabListing[]>([]);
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
      orderService.getMyOrders(accessToken),
      slabService.getMarketplaceListings(accessToken),
    ])
      .then(([ordersResponse, listingsResponse]) => {
        setOrders(sortNewestFirst(ordersResponse.data));
        setListings(sortNewestFirst(listingsResponse.data));
      })
      .catch((error) => {
        toast.error("Failed to load dashboard", {
          description:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      })
      .finally(() => setLoading(false));
  }, [user]);

  const metrics = useMemo(() => computeCustomerMetrics(orders), [orders]);
  const statusRows = useMemo(() => buildStatusBreakdown(orders), [orders]);
  const originRows = useMemo(() => buildOriginBreakdown(listings), [listings]);
  const topPort = useMemo(() => findTopPort(listings), [listings]);
  const countryCount = useMemo(() => countCountries(listings), [listings]);

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <CustomerHero
        firstName={user.firstName}
        liveLots={loading ? null : listings.length}
        countries={loading ? null : countryCount}
      />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <CustomerStatCards metrics={metrics} />

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <LatestOrderCard orders={orders} />
            </div>
            <div className="flex flex-col gap-4">
              <OrderStatusCard rows={statusRows} />
              <ProfileCard
                user={user}
                helpTitle="Need help with an order?"
                className="flex-1"
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <NewArrivalsCard listings={listings.slice(0, 4)} />
            </div>
            <SourcingOriginsCard rows={originRows} topPort={topPort} />
          </div>
        </>
      )}
    </div>
  );
}
