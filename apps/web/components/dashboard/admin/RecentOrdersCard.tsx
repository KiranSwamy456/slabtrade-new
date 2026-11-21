import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AdminOrder } from "@/services/order.service";
import {
  ORDER_STATUS_BADGE_STYLES,
  formatShortDate,
} from "@/components/dashboard/dashboard-utils";

interface RecentOrdersCardProps {
  /** Newest first. */
  orders: AdminOrder[];
}

export function RecentOrdersCard({ orders }: RecentOrdersCardProps) {
  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-teal-50/70 to-white px-5 py-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Recent orders
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            The latest purchases across the marketplace
          </p>
        </div>

        <Link
          href="/admin/orders"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          View all
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-teal-50 ring-8 ring-teal-50/40">
            <Package className="size-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              No orders yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Orders customers place will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="px-5 py-3">
          <div className="grid grid-cols-[1.3fr_1.2fr_5.5rem_6rem] gap-3 border-b border-slate-100 pb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase max-sm:hidden">
            <span>Order</span>
            <span>Customer</span>
            <span className="text-right">Amount</span>
            <span className="text-right">Status</span>
          </div>

          <div className="divide-y divide-slate-100">
            {orders.slice(0, 6).map((order) => (
              <div
                key={order.id}
                className="grid grid-cols-[1.3fr_1.2fr_5.5rem_6rem] items-center gap-3 py-3 text-sm max-sm:grid-cols-[1fr_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatShortDate(order.createdAt)} · {order.items.length}{" "}
                    {order.items.length === 1 ? "item" : "items"}
                  </p>
                </div>
                <div className="min-w-0 max-sm:hidden">
                  <p className="truncate text-slate-700">
                    {order.customer.firstName} {order.customer.lastName ?? ""}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {order.customer.email}
                  </p>
                </div>
                <span className="text-right font-medium text-slate-900 tabular-nums max-sm:hidden">
                  ${order.totalAmount.toFixed(2)}
                </span>
                <div className="flex justify-end">
                  <Badge
                    variant="outline"
                    className={ORDER_STATUS_BADGE_STYLES[order.status]}
                  >
                    {order.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
