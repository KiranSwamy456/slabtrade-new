"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SlabListing } from "@/services/slab.service";
import { cn } from "@/lib/utils";

interface InventorySummaryProps {
  /** The vendor's own listings; null while they load. */
  listings: SlabListing[] | null;
  failed: boolean;
  onRetry: () => void;
}

const LINK_CLASS =
  "inline-flex items-center gap-1 rounded-md text-[13px] font-semibold text-teal-200 outline-hidden transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-teal-200 pointer-coarse:min-h-12";

/** US date, e.g. "Dec 29, 2026". */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** The vendor's lots at a glance, for the top card. Real numbers only. */
export function InventorySummary({
  listings,
  failed,
  onRetry,
}: InventorySummaryProps) {
  if (failed) {
    return (
      <Shell>
        <p className="text-[13px] text-white/75">
          Couldn&apos;t load your inventory.
        </p>
        <Button
          variant="unstyled"
          type="button"
          onClick={onRetry}
          className={LINK_CLASS}
        >
          <RotateCw aria-hidden className="size-3.5" />
          Try again
        </Button>
      </Shell>
    );
  }

  if (!listings) {
    return (
      <Shell>
        <span className="sr-only">Loading your inventory</span>
        {[104, 92, 124].map((width) => (
          <span
            key={width}
            aria-hidden
            style={{ width }}
            className="h-7 animate-pulse rounded-lg bg-white/10 motion-reduce:animate-none"
          />
        ))}
      </Shell>
    );
  }

  if (listings.length === 0) {
    return (
      <Shell>
        <p className="text-[13px] text-white/75">
          No lots listed yet. This will be your first. Buyers see a lot once
          it&apos;s approved.
        </p>
      </Shell>
    );
  }

  const count = (status: SlabListing["approvalStatus"]) =>
    listings.filter((listing) => listing.approvalStatus === status).length;
  const rejected = count("Rejected");

  const stats = [
    {
      label: listings.length === 1 ? "Lot listed" : "Lots listed",
      value: listings.length,
    },
    { label: "Approved", value: count("Approved"), dot: "bg-emerald-300" },
    { label: "Pending review", value: count("Pending"), dot: "bg-amber-300" },
    // Only worth showing when there is something to fix.
    ...(rejected > 0
      ? [{ label: "Rejected", value: rejected, dot: "bg-rose-400" }]
      : []),
  ];

  const lastAdded = listings.reduce(
    (latest, listing) =>
      listing.createdAt > latest ? listing.createdAt : latest,
    "",
  );

  return (
    <Shell>
      <dl className="flex flex-wrap gap-1.5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex h-7 items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 ring-1 ring-white/10 backdrop-blur"
          >
            {stat.dot && (
              <span
                aria-hidden
                className={cn("size-1.5 shrink-0 rounded-full", stat.dot)}
              />
            )}
            <dt className="text-xs text-white/70">{stat.label}</dt>
            <dd className="order-first text-sm font-semibold tabular-nums">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {lastAdded && (
          <p className="text-xs text-white/60">
            Last added{" "}
            <time dateTime={lastAdded} className="text-white/80">
              {formatDate(lastAdded)}
            </time>
          </p>
        )}
        <Link href="/vendor/my-slabs" className={LINK_CLASS}>
          View my slabs
          <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    // One short row: label, counts, date and link.
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <h3 className="text-[11px] font-semibold tracking-wider text-teal-100/70 uppercase">
        Your inventory
      </h3>
      {children}
    </div>
  );
}
