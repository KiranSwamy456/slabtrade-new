"use client";

import { Boxes, Plus, ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  DashboardHero,
  HeroAction,
  HeroPanel,
  HeroPanelCta,
} from "@/components/dashboard/DashboardHero";
import type { VendorMetrics } from "@/components/dashboard/vendor/vendor-metrics";

interface VendorHeroProps {
  firstName: string;
  /** Null while listings are still loading. */
  metrics: VendorMetrics | null;
}

export function VendorHero({ firstName, metrics }: VendorHeroProps) {
  let subtitle = "Manage your slab listings and keep track of buyer orders.";

  if (metrics && metrics.totalListings === 0) {
    subtitle = "Upload your first slab to start selling to buyers.";
  } else if (metrics) {
    subtitle = `${metrics.activeListings} of your ${metrics.totalListings} lots are live for buyers${
      metrics.pendingListings > 0
        ? ` · ${metrics.pendingListings} waiting for approval`
        : ""
    }.`;
  }

  const approval = metrics
    ? [
        {
          label: "Approved",
          count: metrics.approvedListings,
          dot: "bg-emerald-300",
        },
        {
          label: "Pending",
          count: metrics.pendingListings,
          dot: "bg-amber-300",
        },
        {
          label: "Rejected",
          count: metrics.rejectedListings,
          dot: "bg-red-300",
        },
      ]
    : [];

  return (
    <DashboardHero
      firstName={firstName}
      subtitle={subtitle}
      actions={
        <>
          <HeroAction href="/vendor/upload-slabs" icon={Plus} variant="solid">
            Upload slabs
          </HeroAction>
          <HeroAction href="/vendor/my-slabs" icon={Boxes}>
            My slabs
          </HeroAction>
        </>
      }
      aside={
        metrics && (
          <HeroPanel
            href="/vendor/my-slabs"
            label="Approval status"
            icon={ShieldCheck}
          >
            <div className="mt-3 grid grid-cols-3 gap-2">
              {approval.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-white/10 px-2.5 py-2"
                >
                  <p className="text-xl font-bold tabular-nums">{item.count}</p>
                  <p className="flex items-center gap-1 text-[11px] text-white/70">
                    <span
                      className={cn("size-1.5 shrink-0 rounded-full", item.dot)}
                    />
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-3 flex justify-end">
              <HeroPanelCta>Manage slabs</HeroPanelCta>
            </div>
          </HeroPanel>
        )
      }
    />
  );
}
