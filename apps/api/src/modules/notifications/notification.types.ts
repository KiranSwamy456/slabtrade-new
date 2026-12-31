/** Add a value here for a new kind of notification; nothing else depends on it. */
export type NotificationType =
  | "country_request.created"
  | "country_request.approved"
  | "country_request.rejected"
  | "country_request.cancelled"
  | "country_access.revoked";

export type NewNotification = {
  type: NotificationType;
  title: string;
  message: string;
  /** Path in the web app to open when it is clicked. */
  link?: string;
  relatedId?: string;
};
