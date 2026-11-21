import { Boxes, CheckCircle2, DollarSign, PauseCircle } from "lucide-react";

import { StatCard } from "@/components/dashboard/StatCard";
import { formatCurrency } from "@/components/dashboard/dashboard-utils";
import type { VendorMetrics } from "@/components/dashboard/vendor/vendor-metrics";

interface VendorStatCardsProps {
  metrics: VendorMetrics;
}

export function VendorStatCards({ metrics }: VendorStatCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Total Slabs"
        value={metrics.totalListings.toLocaleString()}
        hint={`${metrics.totalSlabs.toLocaleString()} slabs across all lots`}
        icon={Boxes}
        accent="violet"
      />
      <StatCard
        label="Active Slabs"
        value={metrics.activeListings.toLocaleString()}
        hint={`${metrics.activeRate}% of your listings are live`}
        icon={CheckCircle2}
        accent="emerald"
      />
      <StatCard
        label="Inactive Slabs"
        value={metrics.inactiveListings.toLocaleString()}
        hint={
          metrics.inactiveListings === 0
            ? "Everything is currently listed"
            : "Not visible to buyers"
        }
        icon={PauseCircle}
        accent="slate"
      />
      <StatCard
        label="Inventory Value"
        value={formatCurrency(metrics.inventoryValue)}
        hint={`Avg ${formatCurrency(metrics.avgUnitPrice)} / slab`}
        icon={DollarSign}
        accent="amber"
      />
    </div>
  );
}
