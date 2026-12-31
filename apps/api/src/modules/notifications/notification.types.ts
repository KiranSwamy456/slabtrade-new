/**
 * Add a value here for a new kind of notification. The part before the dot is
 * its group, which the "Orders" and "Slabs" filters use.
 */
export type NotificationType =
  | "country_request.created"
  | "country_request.approved"
  | "country_request.rejected"
  | "country_request.cancelled"
  | "country_access.revoked"
  // Admins: a lot to approve.
  | "slab.submitted"
  | "slab.approved"
  | "slab.rejected"
  // Admins: an order to accept.
  | "order.review"
  // Vendors: an order with their slabs.
  | "order.received"
  // Customers: their own new order.
  | "order.placed"
  | "order.confirmed"
  | "order.shipped"
  | "order.delivered"
  | "order.cancelled";

export type NotificationMetadata = {
  /** Slab photo, as a path on this API. */
  image?: string;
};

export type NewNotification = {
  type: NotificationType;
  title: string;
  message: string;
  /** Path in the web app to open when it is clicked. Never another site. */
  link?: `/${string}`;
  relatedId?: string;
  metadata?: NotificationMetadata;
};
