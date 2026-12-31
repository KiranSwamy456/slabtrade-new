import type { Notification, Prisma } from "@prisma/client";

import { NotFoundError } from "@common/errors";

import { NotificationRepository } from "./notification.repository";
import type { ListNotificationsInput } from "./notification.schema";
import type { NewNotification } from "./notification.types";

export class NotificationService {
  private readonly notificationRepository: NotificationRepository;

  constructor() {
    this.notificationRepository = new NotificationRepository();
  }

  /** Pass the transaction, so the notification is saved with what caused it. */
  async notifyUser(
    recipientId: string,
    notification: NewNotification,
    tx?: Prisma.TransactionClient,
  ) {
    await this.notificationRepository.createMany(
      [recipientId],
      notification,
      tx,
    );
  }

  async notifyAdmins(
    notification: NewNotification,
    tx?: Prisma.TransactionClient,
  ) {
    const adminIds = await this.notificationRepository.findActiveAdminIds(tx);

    await this.notificationRepository.createMany(adminIds, notification, tx);
  }

  async list(recipientId: string, { page, pageSize }: ListNotificationsInput) {
    const [items, total, unreadCount] = await Promise.all([
      this.notificationRepository.findPage(recipientId, page, pageSize),
      this.notificationRepository.count(recipientId),
      this.notificationRepository.countUnread(recipientId),
    ]);

    return {
      items: items.map((item) => this.toResponse(item)),
      total,
      unreadCount,
      page,
      pageSize,
    };
  }

  async markRead(recipientId: string, id: string) {
    const existing = await this.notificationRepository.findForRecipient(
      id,
      recipientId,
    );

    if (!existing) {
      throw new NotFoundError("Notification not found");
    }

    await this.notificationRepository.markRead(recipientId, id);
  }

  async markAllRead(recipientId: string) {
    await this.notificationRepository.markRead(recipientId);
  }

  private toResponse(notification: Notification) {
    return {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      relatedId: notification.relatedId,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }
}
