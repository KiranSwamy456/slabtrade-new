"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/auth/auth-guard";
import { authStorage } from "@/lib/auth/auth-storage";
import { slabService, type SlabListing } from "@/services/slab.service";
import { orderService, type VendorOrderItem } from "@/services/order.service";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { VendorHero } from "@/components/dashboard/vendor/VendorHero";
import { VendorStatCards } from "@/components/dashboard/vendor/VendorStatCards";
import { ListingsTrendChart } from "@/components/dashboard/vendor/ListingsTrendChart";
import { InventoryBreakdownChart } from "@/components/dashboard/vendor/InventoryBreakdownChart";
import { VendorOrdersCard } from "@/components/dashboard/vendor/VendorOrdersCard";
import {
  buildColorBreakdown,
  buildMonthlyTrend,
  buildThicknessBreakdown,
  computeVendorMetrics,
} from "@/components/dashboard/vendor/vendor-metrics";

export default function VendorPage() {
  const { user } = useAuthGuard({ allowedRoles: ["vendor"] });

  const [listings, setListings] = useState<SlabListing[]>([]);
  const [orderItems, setOrderItems] = useState<VendorOrderItem[]>([]);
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
      slabService.getMySlabListings(accessToken),
      orderService.getVendorOrderItems(accessToken),
    ])
      .then(([listingsResponse, ordersResponse]) => {
        setListings(listingsResponse.data);
        setOrderItems(ordersResponse.data);
      })
      .catch((error) => {
        toast.error("Failed to load dashboard", {
          description:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      })
      .finally(() => setLoading(false));
  }, [user]);

  const metrics = useMemo(() => computeVendorMetrics(listings), [listings]);
  const trend = useMemo(() => buildMonthlyTrend(listings), [listings]);
  const colorRows = useMemo(() => buildColorBreakdown(listings), [listings]);
  const thicknessRows = useMemo(
    () => buildThicknessBreakdown(listings),
    [listings],
  );

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <VendorHero
        firstName={user.firstName}
        metrics={loading ? null : metrics}
      />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <VendorStatCards metrics={metrics} />

          <div className="grid gap-4 lg:grid-cols-2">
            <ListingsTrendChart data={trend} />
            <InventoryBreakdownChart
              colorRows={colorRows}
              thicknessRows={thicknessRows}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <VendorOrdersCard items={orderItems} />
            </div>
            <ProfileCard
              user={user}
              helpTitle="Need help with a listing?"
              className="h-full"
            />
          </div>
        </>
      )}
    </div>
  );
}
