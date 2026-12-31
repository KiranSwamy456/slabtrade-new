import { prisma } from "@database/prisma";

import { hasFinish } from "./slab.catalog";
import type { CreateSlabListingInput } from "./slab.schema";

export class SlabRepository {
  async createSlabListing(
    vendorId: string,
    data: CreateSlabListingInput,
    images: string[],
  ) {
    return prisma.slabListing.create({
      data: {
        vendorId,
        materialName: data.material || data.product,
        productCategory: data.productCategory,
        product: data.product,
        finish: hasFinish(data.productCategory) ? data.finish : null,
        country: data.country,
        thickness: data.thickness,
        slabsPerLot: data.slabsPerLot,
        lengthMin: data.lengthMin,
        lengthMax: data.lengthMax,
        widthMin: data.widthMin,
        widthMax: data.widthMax,
        unitPrice: data.unitPrice,
        colorCategory: data.colorCategory,
        veinPattern: data.veinPattern,
        portOfLoading: data.portOfLoading,
        images,
      },
      include: {
        vendor: { select: { firstName: true, lastName: true, fullName: true } },
      },
    });
  }

  async findActiveListings() {
    return prisma.slabListing.findMany({
      where: {
        status: 1,
        approvalStatus: "Approved",
        deletedAt: null,
      },
      include: {
        vendor: {
          select: { id: true, firstName: true, lastName: true, fullName: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findAllForAdmin() {
    return prisma.slabListing.findMany({
      where: {
        deletedAt: null,
      },
      include: {
        vendor: {
          select: { id: true, firstName: true, lastName: true, fullName: true },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findById(id: string) {
    return prisma.slabListing.findUnique({ where: { id } });
  }

  async approve(id: string, customerPrice: number) {
    return this.review(id, {
      approvalStatus: "Approved",
      customerPrice,
      approvedAt: new Date(),
    });
  }

  async reject(id: string) {
    return this.review(id, { approvalStatus: "Rejected", customerPrice: null });
  }

  /**
   * `changed` is false when the lot already had this approval status, e.g. it
   * was approved again to change the price.
   */
  private async review(
    id: string,
    data: {
      approvalStatus: "Approved" | "Rejected";
      customerPrice: number | null;
      approvedAt?: Date;
    },
  ) {
    // One statement, so two admins at once can't both count as the change.
    const { count } = await prisma.slabListing.updateMany({
      where: { id, approvalStatus: { not: data.approvalStatus } },
      data,
    });
    const listing = await prisma.slabListing.update({ where: { id }, data });

    return { listing, changed: count > 0 };
  }

  async findByVendorId(vendorId: string) {
    return prisma.slabListing.findMany({
      where: {
        vendorId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }

  async findByIdForVendor(id: string, vendorId: string) {
    return prisma.slabListing.findFirst({
      where: {
        id,
        vendorId,
        deletedAt: null,
      },
    });
  }

  async updateStatus(id: string, status: number) {
    return prisma.slabListing.update({
      where: { id },
      data: { status },
    });
  }
}
