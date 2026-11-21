"use client";

import { Hourglass, ShieldCheck, ShoppingCart, Users } from "lucide-react";

import type { AdminSlabListing } from "@/services/slab.service";
import {
  DashboardHero,
  HeroAction,
  HeroPanel,
  HeroPanelCta,
  HeroThumbs,
} from "@/components/dashboard/DashboardHero";

interface AdminHeroProps {
  firstName: string;
  /** Pending listings, newest first; null while loading. */
  pending: AdminSlabListing[] | null;
}

export function AdminHero({ firstName, pending }: AdminHeroProps) {
  let subtitle = "Here's how Slab Trade is doing today.";

  if (pending && pending.length > 0) {
    subtitle = `${pending.length} slab ${
      pending.length === 1 ? "listing is" : "listings are"
    } waiting for your approval.`;
  } else if (pending) {
    subtitle =
      "Every slab listing has been reviewed. Here's how Slab Trade is doing today.";
  }

  return (
    <DashboardHero
      firstName={firstName}
      subtitle={subtitle}
      actions={
        <>
          <HeroAction href="/admin/slabs" icon={ShieldCheck} variant="solid">
            Review slabs
          </HeroAction>
          <HeroAction href="/admin/users" icon={Users}>
            Users
          </HeroAction>
          <HeroAction href="/admin/orders" icon={ShoppingCart}>
            Orders
          </HeroAction>
        </>
      }
      aside={
        pending && (
          <HeroPanel
            href="/admin/slabs"
            label="Approval queue"
            icon={Hourglass}
          >
            {pending.length === 0 ? (
              <>
                <p className="mt-2 text-lg font-semibold">All caught up</p>
                <p className="text-xs text-white/70">
                  No slabs are waiting for review.
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  {pending.length}
                </p>
                <p className="text-xs text-white/70">
                  {pending.length === 1 ? "slab" : "slabs"} to review
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <HeroThumbs
                    items={pending.map((listing) => ({
                      key: listing.id,
                      image: listing.images[0],
                      label: listing.materialName,
                    }))}
                  />
                  <HeroPanelCta>Review</HeroPanelCta>
                </div>
              </>
            )}
          </HeroPanel>
        )
      }
    />
  );
}
