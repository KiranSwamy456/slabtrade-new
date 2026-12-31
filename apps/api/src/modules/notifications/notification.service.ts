import type { Notification, Prisma } from "@prisma/client";

import { NotFoundError } from "@common/errors";
import { logger } from "@common/logger";

import { NotificationRepository } from "./notification.repository";
import type { ListNotificationsInput } from "./notification.schema";
import type {
  NewNotification,
  NotificationMetadata,
  NotificationType,
} from "./notification.types";

/** Admin tasks, and what their relatedId points at. */
const TASKS = {
  "slab.submitted": "slabs",
  "order.review": "orders",
  "country_request.created": "countryRequests",
} as const satisfies Partial<Record<NotificationType, string>>;

const isTask = (type: string): type is keyof typeof TASKS => type in TASKS;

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

  /**
   * For notifications sent after something already succeeded, e.g. an order
   * was placed. Each is sent on its own; a failure is logged, never thrown.
   */
  async sendQuietly(work: (() => Promise<void>)[]) {
    const results = await Promise.allSettled(work.map((send) => send()));

    for (const result of results) {
      if (result.status === "rejected") {
        logger.error({ err: result.reason }, "Couldn't send a notification");
      }
    }
  }

  async list(recipientId: string, input: ListNotificationsInput) {
    const [found, unreadCount] = await Promise.all([
      // One extra, to know whether there are more.
      this.notificationRepository.findPage(recipientId, {
        ...input,
        limit: input.limit + 1,
      }),
      this.notificationRepository.countUnread(recipientId),
    ]);
    const items = found.slice(0, input.limit);
    const last = items.at(-1);
    const pending = await this.findPending(items);

    return {
      items: items.map((item) => this.toResponse(item, pending)),
      nextCursor:
        last && found.length > input.limit
          ? `${last.createdAt.toISOString()}_${last.id}`
          : null,
      unreadCount,
    };
  }

  /** The newest id tells the web app that something new arrived. */
  async getUnreadCount(recipientId: string) {
    const [unreadCount, latestId] = await Promise.all([
      this.notificationRepository.countUnread(recipientId),
      this.notificationRepository.findLatestId(recipientId),
    ]);

    return { unreadCount, latestId };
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

  async markUnread(recipientId: string, id: string) {
    const { count } = await this.notificationRepository.markUnread(
      recipientId,
      id,
    );

    if (count === 0) {
      throw new NotFoundError("Notification not found");
    }
  }

  async markAllRead(recipientId: string) {
    await this.notificationRepository.markRead(recipientId);
  }

  async delete(recipientId: string, id: string) {
    const { count } = await this.notificationRepository.softDelete(
      recipientId,
      id,
    );

    if (count === 0) {
      throw new NotFoundError("Notification not found");
    }
  }

  /**
   * Ids still waiting for an admin. Looked up now rather than stored, so a
   * task another admin finished stops asking for action.
   */
  private async findPending(items: Notification[]) {
    const ids = {
      slabs: [] as string[],
      orders: [] as string[],
      countryRequests: [] as string[],
    };

    for (const { type, relatedId } of items) {
      if (relatedId && isTask(type)) {
        ids[TASKS[type]].push(relatedId);
      }
    }

    return this.notificationRepository.findPendingIds(ids);
  }

  private toResponse(notification: Notification, pending: Set<string>) {
    const { type, relatedId } = notification;
    const metadata = notification.metadata as NotificationMetadata | null;

    return {
      id: notification.id,
      type,
      title: notification.title,
      message: notification.message,
      link: notification.link,
      relatedId,
      image: metadata?.image ?? null,
      needsAction: isTask(type) && !!relatedId && pending.has(relatedId),
      readAt: notification.readAt,
      createdAt: notification.createdAt,
    };
  }
}
