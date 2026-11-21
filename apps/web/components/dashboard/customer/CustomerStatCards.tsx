import { ClipboardList, PackageCheck, Truck, Wallet } from "lucide-react";

import { StatCard } from "@/components/dashboard/StatCard";
import { formatCurrency } from "@/components/dashboard/dashboard-utils";
import type { CustomerMetrics } from "@/components/dashboard/customer/customer-metrics";

interface CustomerStatCardsProps {
  metrics: CustomerMetrics;
}

export function CustomerStatCards({ metrics }: CustomerStatCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Orders placed"
        value={metrics.totalOrders.toLocaleString()}
        hint={`${metrics.slabsOrdered.toLocaleString()} slabs ordered in total`}
        icon={ClipboardList}
        accent="teal"
      />
      <StatCard
        label="Total spent"
        value={formatCurrency(metrics.totalSpent)}
        hint={
          metrics.totalOrders === 0
            ? "No purchases yet"
            : `Avg ${formatCurrency(metrics.avgOrderValue)} per order`
        }
        icon={Wallet}
        accent="amber"
      />
      <StatCard
        label="In progress"
        value={metrics.activeOrders.toLocaleString()}
        hint={
          metrics.activeOrders === 0
            ? "Nothing on the way right now"
            : "Pending, confirmed or shipped"
        }
        icon={Truck}
        accent="violet"
      />
      <StatCard
        label="Delivered"
        value={metrics.deliveredOrders.toLocaleString()}
        hint={
          metrics.totalOrders === 0
            ? "Your deliveries will show here"
            : `${metrics.deliveredRate}% of your orders`
        }
        icon={PackageCheck}
        accent="emerald"
      />
    </div>
  );
}
