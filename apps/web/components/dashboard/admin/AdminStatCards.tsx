import { Hourglass, Layers, Users, Wallet } from "lucide-react";

import { StatCard } from "@/components/dashboard/StatCard";
import { formatCurrency } from "@/components/dashboard/dashboard-utils";
import type { AdminMetrics } from "@/components/dashboard/admin/admin-metrics";

interface AdminStatCardsProps {
  metrics: AdminMetrics;
}

export function AdminStatCards({ metrics }: AdminStatCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Users"
        value={metrics.totalUsers.toLocaleString()}
        hint={`${metrics.customers} customers · ${metrics.vendors} vendors`}
        icon={Users}
        accent="teal"
      />
      <StatCard
        label="Slab listings"
        value={metrics.totalListings.toLocaleString()}
        hint={`${metrics.approvedListings} approved · ${metrics.rejectedListings} rejected`}
        icon={Layers}
        accent="violet"
      />
      <StatCard
        label="Awaiting approval"
        value={metrics.pendingListings.toLocaleString()}
        hint={
          metrics.pendingListings === 0
            ? "All caught up"
            : "Slabs waiting for your review"
        }
        icon={Hourglass}
        accent="amber"
      />
      <StatCard
        label="Order value"
        value={formatCurrency(metrics.orderValue)}
        hint={`${metrics.totalOrders} orders · ${metrics.activeOrders} in progress`}
        icon={Wallet}
        accent="emerald"
      />
    </div>
  );
}
