import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  PackageCheck,
  PackageSearch,
  Truck,
  XCircle,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Order } from "@/services/order.service";
import {
  ORDER_STATUS_BADGE_STYLES,
  ORDER_STEPS,
  formatShortDate,
  type OrderStep,
} from "@/components/dashboard/dashboard-utils";

const STEP_DETAILS: Record<OrderStep, { label: string; icon: LucideIcon }> = {
  Pending: { label: "Placed", icon: ClipboardCheck },
  Confirmed: { label: "Confirmed", icon: BadgeCheck },
  Shipped: { label: "Shipped", icon: Truck },
  Delivered: { label: "Delivered", icon: PackageCheck },
};

interface LatestOrderCardProps {
  /** Newest first. */
  orders: Order[];
}

export function LatestOrderCard({ orders }: LatestOrderCardProps) {
  const [latest, ...earlier] = orders;

  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-teal-50/70 to-white px-5 py-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Track your latest order
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {latest
              ? `${latest.orderNumber} · placed ${formatShortDate(latest.createdAt)}`
              : "Follow each order from placed to delivered"}
          </p>
        </div>

        {latest && (
          <Badge
            variant="outline"
            className={ORDER_STATUS_BADGE_STYLES[latest.status]}
          >
            {latest.status}
          </Badge>
        )}
      </div>

      {!latest ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-teal-50 ring-8 ring-teal-50/40">
            <PackageSearch className="size-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              No orders yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Place your first order and track it right here.
            </p>
          </div>
          <Link
            href="/customer/browse"
            className="mt-1 inline-flex h-8 items-center gap-1 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Start browsing
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-5 px-5 py-5">
          {latest.status === "Cancelled" ? (
            <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3">
              <XCircle className="size-5 shrink-0 text-red-500" />
              <div>
                <p className="text-sm font-semibold text-red-700">
                  This order was cancelled
                </p>
                <p className="text-xs text-red-600/80">
                  Nothing will be shipped or charged for it.
                </p>
              </div>
            </div>
          ) : (
            <OrderStepper status={latest.status} />
          )}

          <div className="rounded-xl border border-slate-100 bg-slate-50/60">
            <div className="divide-y divide-slate-100">
              {latest.items.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                >
                  <span className="truncate text-slate-700">
                    {item.materialName}
                    <span className="ml-1.5 text-xs text-slate-400">
                      × {item.quantity}
                    </span>
                  </span>
                  <span className="shrink-0 font-medium text-slate-900 tabular-nums">
                    ${item.lineTotal.toFixed(2)}
                  </span>
                </div>
              ))}
              {latest.items.length > 3 && (
                <p className="px-3.5 py-2 text-xs text-slate-500">
                  +{latest.items.length - 3} more{" "}
                  {latest.items.length - 3 === 1 ? "item" : "items"}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 px-3.5 py-2.5 text-sm">
              <span className="text-slate-500">
                {latest.paymentMethod === "COD" ? "Cash on Delivery" : "UPI"} ·
                ships to {latest.shippingCity}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                ${latest.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {earlier.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Earlier orders
              </p>
              <div className="divide-y divide-slate-100">
                {earlier.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatShortDate(order.createdAt)} ·{" "}
                        {order.items.length}{" "}
                        {order.items.length === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-medium text-slate-900 tabular-nums">
                        ${order.totalAmount.toFixed(2)}
                      </span>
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

          <Link
            href="/customer/orders"
            className="mt-auto inline-flex items-center gap-1 self-end text-xs font-semibold text-primary hover:underline"
          >
            View all orders
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}
    </Card>
  );
}

function OrderStepper({ status }: { status: OrderStep }) {
  const currentIndex = ORDER_STEPS.indexOf(status);
  const finished = status === "Delivered";
  // The track runs between the first and last step centres (12.5% → 87.5%).
  const progress = (currentIndex / (ORDER_STEPS.length - 1)) * 75;

  return (
    <div className="relative">
      <div className="absolute top-4 right-[12.5%] left-[12.5%] h-1 rounded-full bg-slate-100" />
      <div
        className="absolute top-4 left-[12.5%] h-1 rounded-full bg-gradient-to-r from-teal-500 to-primary transition-[width] duration-700"
        style={{ width: `${progress}%` }}
      />

      <ol className="relative grid grid-cols-4">
        {ORDER_STEPS.map((step, index) => {
          const { label, icon: Icon } = STEP_DETAILS[step];
          const done = index < currentIndex || finished;
          const current = index === currentIndex && !finished;

          return (
            <li
              key={step}
              className="relative flex flex-col items-center gap-2 text-center"
            >
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-full border-2 transition-colors",
                  done && "border-primary bg-primary text-white",
                  current &&
                    "border-primary bg-white text-primary ring-4 ring-primary/15",
                  !done &&
                    !current &&
                    "border-slate-200 bg-white text-slate-300",
                )}
              >
                <Icon className="size-4" />
              </span>
              <span
                className={cn(
                  "text-xs font-medium",
                  done || current ? "text-slate-900" : "text-slate-400",
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
