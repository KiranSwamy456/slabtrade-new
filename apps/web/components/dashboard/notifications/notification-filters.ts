import type { NotificationFilter } from "@/services/notification.service";

/** The tabs each portal has. Customers have no slabs of their own. */
export const CUSTOMER_FILTERS = ["all", "unread", "orders"] as const;
export const SELLER_FILTERS = ["all", "unread", "orders", "slabs"] as const;

export type NotificationFilters = readonly NotificationFilter[];

/**
 * The tab a path asks for: nothing means "all", ["unread"] means "unread".
 * Undefined when this portal has no such tab.
 */
export function filterFromPath(
  segments: string[] | undefined,
  filters: NotificationFilters,
): NotificationFilter | undefined {
  if (!segments) {
    return "all";
  }

  return segments.length === 1
    ? filters.find((filter) => filter !== "all" && filter === segments[0])
    : undefined;
}
