import Link from "next/link";
import { ArrowRight, Layers, Store } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AdminSlabListing } from "@/services/slab.service";
import { SlabTile } from "@/components/dashboard/SlabTile";
import { APPROVAL_CHIP_STYLES } from "@/components/dashboard/admin/admin-metrics";

interface LatestSubmissionsCardProps {
  /** Newest first. */
  listings: AdminSlabListing[];
}

export function LatestSubmissionsCard({
  listings,
}: LatestSubmissionsCardProps) {
  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-violet-50/60 to-white px-5 py-4">
        <div>
          <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
            <Layers className="size-4 text-violet-500" />
            Latest submissions
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Slabs vendors uploaded most recently, at the vendor&apos;s price
          </p>
        </div>

        <Link
          href="/admin/slabs"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Review slabs
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {listings.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-slate-400">
          No slabs have been uploaded yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          {listings.map((listing) => (
            <SlabTile
              key={listing.id}
              href="/admin/slabs"
              image={listing.images[0]}
              title={listing.materialName}
              subtitle={listing.vendorName}
              subtitleIcon={Store}
              price={listing.unitPrice}
              topLeft={
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold shadow-sm",
                    APPROVAL_CHIP_STYLES[listing.approvalStatus],
                  )}
                >
                  {listing.approvalStatus}
                </span>
              }
            />
          ))}
        </div>
      )}
    </Card>
  );
}
