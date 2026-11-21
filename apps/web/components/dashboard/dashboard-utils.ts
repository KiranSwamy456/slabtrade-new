import type { OrderStatus } from "@/services/order.service";

export type OrderStep = Exclude<OrderStatus, "Cancelled">;

/** The happy path an order moves through; Cancelled sits outside it. */
export const ORDER_STEPS: OrderStep[] = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
];

export const IN_PROGRESS_STATUSES: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Shipped",
];

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "#f59e0b",
  Confirmed: "#3b82f6",
  Shipped: "#8b5cf6",
  Delivered: "#10b981",
  Cancelled: "#ef4444",
};

export const ORDER_STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  Pending: "bg-amber-50 text-amber-700",
  Confirmed: "bg-blue-50 text-blue-700",
  Shipped: "bg-violet-50 text-violet-700",
  Delivered: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-red-50 text-red-700",
};

export type StatusRow = {
  status: OrderStatus;
  count: number;
};

export function buildStatusBreakdown(
  orders: { status: OrderStatus }[],
): StatusRow[] {
  return [...ORDER_STEPS, "Cancelled" as const].map((status) => ({
    status,
    count: orders.filter((order) => order.status === status).length,
  }));
}

export function sortNewestFirst<T extends { createdAt: string }>(
  rows: T[],
): T[] {
  return [...rows].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function formatShortDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();

  if (hour < 12) {
    return "Good morning";
  }

  return hour < 17 ? "Good afternoon" : "Good evening";
}
