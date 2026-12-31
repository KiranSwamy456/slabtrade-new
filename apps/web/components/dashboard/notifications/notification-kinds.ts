import {
  Bell,
  ClipboardList,
  Globe,
  Layers,
  PackageCheck,
  ThumbsUp,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";

import type { AppNotification } from "@/services/notification.service";

/** Green: good news. Red: rejected or cancelled. Amber: needs action. */
const TINTS = {
  green: "bg-emerald-100 text-emerald-800",
  red: "bg-red-100 text-red-700",
  teal: "bg-primary/10 text-primary",
  amber: "bg-amber-100 text-amber-800",
} as const;

type Kind = {
  icon: LucideIcon;
  tint: keyof typeof TINTS;
  /** Says where the row leads. */
  action: string;
};

const KINDS: Record<string, Kind> = {
  "slab.submitted": { icon: Layers, tint: "teal", action: "View slabs" },
  "slab.approved": { icon: ThumbsUp, tint: "green", action: "View my slabs" },
  "slab.rejected": { icon: X, tint: "red", action: "View my slabs" },
  "order.review": { icon: ClipboardList, tint: "teal", action: "View orders" },
  "order.received": { icon: ClipboardList, tint: "teal", action: "View order" },
  "order.placed": { icon: ClipboardList, tint: "teal", action: "View order" },
  "order.confirmed": { icon: ThumbsUp, tint: "teal", action: "View order" },
  "order.shipped": { icon: Truck, tint: "teal", action: "View order" },
  "order.delivered": {
    icon: PackageCheck,
    tint: "green",
    action: "View order",
  },
  "order.cancelled": { icon: X, tint: "red", action: "View order" },
  "country_request.created": {
    icon: Globe,
    tint: "teal",
    action: "View request",
  },
  "country_request.approved": {
    icon: Globe,
    tint: "green",
    action: "View my countries",
  },
  "country_request.rejected": {
    icon: Globe,
    tint: "red",
    action: "View my countries",
  },
  "country_request.cancelled": {
    icon: Globe,
    tint: "red",
    action: "View request",
  },
  "country_access.revoked": {
    icon: Globe,
    tint: "red",
    action: "View my countries",
  },
};

/** What the action is called while an admin still has to do it. */
const TASK_ACTIONS: Record<string, string> = {
  "slab.submitted": "Review lot",
  "order.review": "Review order",
  "country_request.created": "Review request",
};

export function notificationKind({ type, needsAction }: AppNotification) {
  const kind = KINDS[type] ?? { icon: Bell, tint: "teal", action: "View" };

  return {
    Icon: kind.icon,
    tint: TINTS[needsAction ? "amber" : kind.tint],
    action: (needsAction && TASK_ACTIONS[type]) || kind.action,
    /** Something for an admin to do, or already done. */
    isTask: type in TASK_ACTIONS,
  };
}
