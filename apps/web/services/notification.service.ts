import { apiRequest } from "@/lib/api";

export type NotificationFilter = "all" | "unread" | "orders" | "slabs";

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  relatedId: string | null;
  /** Slab photo, as a path on the API. */
  image: string | null;
  /** An admin task nobody has handled yet. */
  needsAction: boolean;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  items: AppNotification[];
  /** Pass it to get the next page. Null on the last one. */
  nextCursor: string | null;
  unreadCount: number;
};

type ListOptions = {
  filter: NotificationFilter;
  limit: number;
  cursor?: string;
};

export const notificationService = {
  async list(accessToken: string, { filter, limit, cursor }: ListOptions) {
    const query = new URLSearchParams({
      filter,
      limit: String(limit),
      ...(cursor && { cursor }),
    });
    const response = await apiRequest<{ data: NotificationPage }>(
      `/notifications?${query}`,
      { token: accessToken },
    );

    return response.data;
  },

  async getUnreadCount(accessToken: string) {
    const response = await apiRequest<{
      data: { unreadCount: number; latestId: string | null };
    }>("/notifications/unread-count", { token: accessToken });

    return response.data;
  },

  async setRead(id: string, read: boolean, accessToken: string) {
    await apiRequest(`/notifications/${id}/${read ? "read" : "unread"}`, {
      method: "PATCH",
      token: accessToken,
    });
  },

  async markAllRead(accessToken: string) {
    await apiRequest("/notifications/read-all", {
      method: "PATCH",
      token: accessToken,
    });
  },

  async remove(id: string, accessToken: string) {
    await apiRequest(`/notifications/${id}`, {
      method: "DELETE",
      token: accessToken,
      // Also finishes when the page is being closed.
      keepalive: true,
    });
  },
};
