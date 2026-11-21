import { COUNTRY_PORTS } from "@/lib/catalog/slab-catalog";
import type { Order } from "@/services/order.service";
import type { SlabListing } from "@/services/slab.service";
import { IN_PROGRESS_STATUSES } from "@/components/dashboard/dashboard-utils";

export type CustomerMetrics = {
  totalOrders: number;
  totalSpent: number;
  avgOrderValue: number;
  activeOrders: number;
  deliveredOrders: number;
  deliveredRate: number;
  slabsOrdered: number;
};

export type OriginRow = {
  country: string;
  lots: number;
};

type ListingOrigin = Pick<SlabListing, "country" | "portOfLoading">;

export function computeCustomerMetrics(orders: Order[]): CustomerMetrics {
  // Cancelled orders don't count towards spend or slabs ordered.
  const billable = orders.filter((order) => order.status !== "Cancelled");

  const totalSpent = billable.reduce(
    (sum, order) => sum + Number(order.totalAmount),
    0,
  );

  const slabsOrdered = billable.reduce(
    (sum, order) =>
      sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );

  const activeOrders = orders.filter((order) =>
    IN_PROGRESS_STATUSES.includes(order.status),
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "Delivered",
  ).length;

  return {
    totalOrders: orders.length,
    totalSpent,
    avgOrderValue: billable.length === 0 ? 0 : totalSpent / billable.length,
    activeOrders,
    deliveredOrders,
    deliveredRate:
      orders.length === 0
        ? 0
        : Math.round((deliveredOrders / orders.length) * 100),
    slabsOrdered,
  };
}

const COUNTRY_BY_PORT = new Map<string, string>(
  Object.entries(COUNTRY_PORTS).flatMap(([country, ports]) =>
    ports.map((port): [string, string] => [port, country]),
  ),
);

/** Listings created before the catalog existed have no country, so fall back to their port's. */
export function getListingCountry(listing: ListingOrigin): string | null {
  return listing.country ?? COUNTRY_BY_PORT.get(listing.portOfLoading) ?? null;
}

export function countCountries(listings: ListingOrigin[]): number {
  return new Set(
    listings.flatMap((listing) => getListingCountry(listing) ?? []),
  ).size;
}

export function buildOriginBreakdown(listings: ListingOrigin[]): OriginRow[] {
  const lotsByCountry = new Map<string, number>();

  for (const listing of listings) {
    const country = getListingCountry(listing);

    if (country) {
      lotsByCountry.set(country, (lotsByCountry.get(country) ?? 0) + 1);
    }
  }

  return Array.from(lotsByCountry, ([country, lots]) => ({ country, lots }))
    .sort((a, b) => b.lots - a.lots)
    .slice(0, 6);
}

export function findTopPort(
  listings: ListingOrigin[],
): { port: string; lots: number } | null {
  const lotsByPort = new Map<string, number>();

  for (const listing of listings) {
    lotsByPort.set(
      listing.portOfLoading,
      (lotsByPort.get(listing.portOfLoading) ?? 0) + 1,
    );
  }

  let top: { port: string; lots: number } | null = null;

  for (const [port, lots] of lotsByPort) {
    if (!top || lots > top.lots) {
      top = { port, lots };
    }
  }

  return top;
}
