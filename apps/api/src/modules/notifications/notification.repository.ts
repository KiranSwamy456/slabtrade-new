import type { Prisma } from "@prisma/client";

import { prisma } from "@database/prisma";

import type { NewNotification } from "./notification.types";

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

  async findPage(recipientId: string, page: number, pageSize: number) {
    return prisma.notification.findMany({
      where: { recipientId },
      // The id keeps pages stable when two arrive in the same millisecond.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(recipientId: string) {
    return prisma.notification.count({ where: { recipientId } });
  }

  async countUnread(recipientId: string) {
    return prisma.notification.count({ where: { recipientId, readAt: null } });
  }

  async findForRecipient(id: string, recipientId: string) {
    return prisma.notification.findFirst({ where: { id, recipientId } });
  }

  /** Marks one, or all when no id is given. Already-read ones keep their time. */
  async markRead(recipientId: string, id?: string) {
    return prisma.notification.updateMany({
      where: { recipientId, readAt: null, ...(id ? { id } : {}) },
      data: { readAt: new Date() },
    });
  }
}
