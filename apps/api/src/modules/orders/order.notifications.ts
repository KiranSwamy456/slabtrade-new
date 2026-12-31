import type { NotificationService } from "@modules/notifications/notification.service";
import type { NewNotification } from "@modules/notifications/notification.types";

/** What the messages need. Prices are left out on purpose. */
type NotifiableOrder = {
  id: string;
  orderNumber: string;
  customerId: string;
  status: string;
  items: { vendorId: string; materialName: string; quantity: number }[];
};

type Items = NotifiableOrder["items"];

const CUSTOMER_LINK = "/customer/orders";
/** Vendors have no orders page; their dashboard lists the orders. */
const VENDOR_LINK = "/vendor";
const ADMIN_LINK = "/admin/orders";

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

const totalQuantity = (items: Items) =>
  items.reduce((sum, item) => sum + item.quantity, 0);

/** "Calacatta Rocky", or "Calacatta Rocky and 2 more". */
function materialNames(items: Items): string {
  const [first = "", ...rest] = new Set(items.map((item) => item.materialName));

  return rest.length > 0 ? `${first} and ${rest.length} more` : first;
}

function itemsByVendor(items: Items): Map<string, Items> {
  const groups = new Map<string, Items>();

  for (const item of items) {
    groups.set(item.vendorId, [...(groups.get(item.vendorId) ?? []), item]);
  }

  return groups;
}

/** The customer, each vendor once, and the admins. */
export async function notifyOrderPlaced(
  notifications: NotificationService,
  order: NotifiableOrder,
  customerName: string,
) {
  const count = totalQuantity(order.items);

  await notifications.sendQuietly([
    () =>
      notifications.notifyUser(order.customerId, {
        type: "order.placed",
        title: `Order ${order.orderNumber} was placed`,
        message: `${plural(count, "item")}. We'll let you know when it's confirmed.`,
        link: CUSTOMER_LINK,
        relatedId: order.id,
      }),
    () =>
      notifications.notifyAdmins({
        type: "order.review",
        title: `New order ${order.orderNumber}`,
        message: `${customerName} ordered ${plural(count, "item")}.`,
        link: ADMIN_LINK,
        relatedId: order.id,
      }),
    ...[...itemsByVendor(order.items)].map(
      ([vendorId, items]) =>
        () =>
          notifications.notifyUser(vendorId, {
            type: "order.received",
            title: `New order for ${materialNames(items)}`,
            message: `${plural(totalQuantity(items), "slab")} in order ${order.orderNumber}.`,
            link: VENDOR_LINK,
            relatedId: order.id,
          }),
    ),
  ]);
}

const STATUS_NOTICES: Record<
  string,
  {
    type: NewNotification["type"];
    title: (orderNumber: string) => string;
    /** For the customer. */
    message: (count: number) => string;
  }
> = {
  Confirmed: {
    type: "order.confirmed",
    title: (order) => `Order ${order} is confirmed`,
    message: (count) =>
      `${plural(count, "item")}. We'll let you know when it ships.`,
  },
  Shipped: {
    type: "order.shipped",
    title: (order) => `Order ${order} has shipped`,
    message: (count) =>
      `${plural(count, "item")} ${count === 1 ? "is" : "are"} on the way.`,
  },
  Delivered: {
    type: "order.delivered",
    title: (order) => `Order ${order} was delivered`,
    message: (count) =>
      `${plural(count, "item")} ${count === 1 ? "has" : "have"} arrived.`,
  },
  Cancelled: {
    type: "order.cancelled",
    title: (order) => `Order ${order} was cancelled`,
    message: (count) => `${plural(count, "item")} won't be shipped.`,
  },
};

/** The customer, and each vendor about their own slabs only. */
export async function notifyOrderStatus(
  notifications: NotificationService,
  order: NotifiableOrder,
) {
  // Going back to Pending is not news to anyone.
  const notice = STATUS_NOTICES[order.status];

  if (!notice) {
    return;
  }

  const shared = {
    type: notice.type,
    title: notice.title(order.orderNumber),
    relatedId: order.id,
  };

  await notifications.sendQuietly([
    () =>
      notifications.notifyUser(order.customerId, {
        ...shared,
        message: notice.message(totalQuantity(order.items)),
        link: CUSTOMER_LINK,
      }),
    ...[...itemsByVendor(order.items)].map(
      ([vendorId, items]) =>
        () =>
          notifications.notifyUser(vendorId, {
            ...shared,
            message: `${plural(totalQuantity(items), "slab")} of ${materialNames(items)}.`,
            link: VENDOR_LINK,
          }),
    ),
  ]);
}
