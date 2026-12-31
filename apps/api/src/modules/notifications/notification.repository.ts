import type { Prisma } from "@prisma/client";

import { prisma } from "@database/prisma";

import type { ListNotificationsInput } from "./notification.schema";
import type { NewNotification } from "./notification.types";

const FILTERS: Record<
  ListNotificationsInput["filter"],
  Prisma.NotificationWhereInput
> = {
  all: {},
  unread: { readAt: null },
  orders: { type: { startsWith: "order." } },
  slabs: { type: { startsWith: "slab." } },
};

export class NotificationRepository {
  async createMany(
    recipientIds: string[],
    notification: NewNotification,
    tx: Prisma.TransactionClient = prisma,
  ) {
    return tx.notification.createMany({
      data: recipientIds.map((recipientId) => ({
        ...notification,
        recipientId,
      })),
    });
  }

  async findActiveAdminIds(tx: Prisma.TransactionClient = prisma) {
    const admins = await tx.user.findMany({
      where: { isActive: true, deletedAt: null, role: { name: "Admin" } },
      select: { id: true },
    });

    return admins.map((admin) => admin.id);
  }

  /**
   * Newest first. Continues after a time and id rather than after a row, so
   * "Load more" still works when that row was just deleted.
   */
  async findPage(
    recipientId: string,
    { filter, cursor, limit }: ListNotificationsInput,
  ) {
    return prisma.notification.findMany({
      where: {
        recipientId,
        deletedAt: null,
        ...FILTERS[filter],
        ...(cursor && {
          OR: [
            { createdAt: { lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { lt: cursor.id } },
          ],
        }),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
    });
  }

  async findLatestId(recipientId: string) {
    const latest = await prisma.notification.findFirst({
      where: { recipientId, deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true },
    });

    return latest?.id ?? null;
  }

  async countUnread(recipientId: string) {
    return prisma.notification.count({
      where: { recipientId, readAt: null, deletedAt: null },
    });
  }

  async findForRecipient(id: string, recipientId: string) {
    return prisma.notification.findFirst({
      where: { id, recipientId, deletedAt: null },
    });
  }

  /** Marks one, or all when no id is given. Already-read ones keep their time. */
  async markRead(recipientId: string, id?: string) {
    return prisma.notification.updateMany({
      where: {
        recipientId,
        readAt: null,
        deletedAt: null,
        ...(id ? { id } : {}),
      },
      data: { readAt: new Date() },
    });
  }

  async markUnread(recipientId: string, id: string) {
    return prisma.notification.updateMany({
      where: { recipientId, id, deletedAt: null },
      data: { readAt: null },
    });
  }

  /** Hides it from its owner. The row stays in the database. */
  async softDelete(recipientId: string, id: string) {
    return prisma.notification.updateMany({
      where: { recipientId, id, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  }

  /** Of these lots, orders and country requests, the ones still waiting. */
  async findPendingIds(ids: {
    slabs: string[];
    orders: string[];
    countryRequests: string[];
  }) {
    const select = { id: true } as const;
    const found = await Promise.all([
      ids.slabs.length > 0
        ? prisma.slabListing.findMany({
            where: {
              id: { in: ids.slabs },
              approvalStatus: "Pending",
              deletedAt: null,
            },
            select,
          })
        : [],
      ids.orders.length > 0
        ? prisma.order.findMany({
            where: { id: { in: ids.orders }, status: "Pending" },
            select,
          })
        : [],
      ids.countryRequests.length > 0
        ? prisma.countryAccessRequest.findMany({
            where: { id: { in: ids.countryRequests }, status: "Pending" },
            select,
          })
        : [],
    ]);

    return new Set(found.flat().map(({ id }) => id));
  }
}
