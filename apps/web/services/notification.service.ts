import { apiRequest } from "@/lib/api";

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  relatedId: string | null;
  readAt: string | null;
  createdAt: string;
};

export type NotificationPage = {
  items: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
};

export const notificationService = {
  async list(
    accessToken: string,
    page = 1,
    pageSize = 10,
  ): Promise<NotificationPage> {
    const response = await apiRequest<{ data: NotificationPage }>(
      `/notifications?page=${page}&pageSize=${pageSize}`,
      { token: accessToken },
    );

    return response.data;
  },

  async markRead(id: string, accessToken: string) {
    await apiRequest(`/notifications/${id}/read`, {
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
};
