import Link from "next/link";
import { ArrowRight, Gem, MapPin } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { MarketplaceSlabListing } from "@/services/slab.service";
import { SlabTile } from "@/components/dashboard/SlabTile";
import { getListingCountry } from "@/components/dashboard/customer/customer-metrics";

interface NewArrivalsCardProps {
  /** Newest first. */
  listings: MarketplaceSlabListing[];
}

export function NewArrivalsCard({ listings }: NewArrivalsCardProps) {
  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-amber-50/60 to-white px-5 py-4">
        <div>
          <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
            <Gem className="size-4 text-amber-500" />
            New arrivals
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            The latest lots approved for the marketplace
          </p>
        </div>

        <Link
          href="/customer/browse"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          View all
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {listings.length === 0 ? (
        <p className="px-5 py-14 text-center text-sm text-slate-400">
          No slabs are live right now. Check back soon.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
          {listings.map((listing) => (
            <SlabTile
              key={listing.id}
              href="/customer/browse"
              image={listing.images[0]}
              title={listing.materialName}
              subtitle={[listing.portOfLoading, getListingCountry(listing)]
                .filter(Boolean)
                .join(", ")}
              subtitleIcon={MapPin}
              price={listing.unitPrice}
              topRight={
                listing.finish && (
                  <span className="rounded-full bg-black/40 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                    {listing.finish}
                  </span>
                )
              }
            />
          ))}
        </div>
      )}
    </Card>
  );
}
