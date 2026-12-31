import type { Prisma } from "@prisma/client";

import { prisma } from "@database/prisma";

type Db = Prisma.TransactionClient;

const vendorSelect = {
  id: true,
  firstName: true,
  lastName: true,
  fullName: true,
  email: true,
  country: true,
} satisfies Prisma.UserSelect;

export class CountryAccessRepository {
  async transaction<T>(work: (tx: Db) => Promise<T>) {
    return prisma.$transaction(work);
  }

  async findVendor(id: string, db: Db = prisma) {
    return db.user.findFirst({
      where: { id, deletedAt: null, role: { name: "Vendor" } },
      select: { ...vendorSelect, countryAccess: { select: { country: true } } },
    });
  }

  async findRequest(id: string, db: Db = prisma) {
    return db.countryAccessRequest.findUnique({
      where: { id },
      include: { vendor: { select: vendorSelect } },
    });
  }

  async findRequestsByVendor(vendorId: string) {
    return prisma.countryAccessRequest.findMany({
      where: { vendorId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findRequests(
    where: Prisma.CountryAccessRequestWhereInput,
    page: number,
    pageSize: number,
  ) {
    return prisma.countryAccessRequest.findMany({
      where,
      include: { vendor: { select: vendorSelect } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async countRequests(where: Prisma.CountryAccessRequestWhereInput) {
    return prisma.countryAccessRequest.count({ where });
  }

  async findAccessForVendors(vendorIds: string[]) {
    return prisma.vendorCountryAccess.findMany({
      where: { vendorId: { in: vendorIds } },
      select: { vendorId: true, country: true },
    });
  }

  async createRequest(
    db: Db,
    data: { vendorId: string; country: string; reason: string },
  ) {
    return db.countryAccessRequest.create({ data });
  }

  /**
   * Moves a request out of Pending. The status is part of the WHERE, so when
   * two people act together only one of them changes the row.
   */
  async closePending(
    db: Db,
    where: { id: string; vendorId?: string },
    data: { status: string; reviewedById?: string; adminNote?: string },
  ): Promise<boolean> {
    const { count } = await db.countryAccessRequest.updateMany({
      where: { ...where, status: "Pending" },
      data: { ...data, ...(data.reviewedById && { reviewedAt: new Date() }) },
    });

    return count === 1;
  }

  async grant(
    db: Db,
    data: { vendorId: string; country: string; grantedById: string },
  ) {
    return db.vendorCountryAccess.createMany({
      data: [data],
      skipDuplicates: true,
    });
  }

  async revoke(db: Db, vendorId: string, country: string): Promise<boolean> {
    const { count } = await db.vendorCountryAccess.deleteMany({
      where: { vendorId, country },
    });

    return count > 0;
  }

  async setRegisteredCountry(db: Db, vendorId: string, country: string) {
    await db.user.update({ where: { id: vendorId }, data: { country } });
  }

  async cancelPendingFor(
    db: Db,
    vendorId: string,
    country: string,
    data: { reviewedById: string; adminNote: string },
  ) {
    return db.countryAccessRequest.updateMany({
      where: { vendorId, country, status: "Pending" },
      data: { ...data, status: "Cancelled", reviewedAt: new Date() },
    });
  }
}
