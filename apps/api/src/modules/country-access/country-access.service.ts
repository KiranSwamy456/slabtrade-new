import { Prisma, type CountryAccessRequest } from "@prisma/client";

import {
  COUNTRY_CODES,
  SELLING_COUNTRIES,
  SELLING_COUNTRY_CODES,
  countryName,
  isSellingCountry,
  type SellingCountryCode,
} from "@common/countries";
import { ConflictError, ForbiddenError, NotFoundError } from "@common/errors";
import { NotificationService } from "@modules/notifications/notification.service";
import { COUNTRY_PORTS } from "@modules/slabs/slab.catalog";

import { CountryAccessRepository } from "./country-access.repository";
import type {
  CreateCountryRequestInput,
  ListCountryRequestsInput,
} from "./country-access.schema";

type VendorSummary = {
  id: string;
  firstName: string;
  lastName: string | null;
  fullName: string | null;
  email: string;
  country: string | null;
};

export const NO_COUNTRY_MESSAGE =
  "Your country isn't set. Please contact support.";

const VENDOR_LINK = "/vendor/countries";

function vendorName(vendor: VendorSummary): string {
  return (
    vendor.fullName || `${vendor.firstName} ${vendor.lastName ?? ""}`.trim()
  );
}

/** The registered country, then the approved ones. Empty without a registered one. */
function allowedCodes(vendor: {
  country: string | null;
  countryAccess: { country: string }[];
}): SellingCountryCode[] {
  if (!isSellingCountry(vendor.country)) {
    return [];
  }

  const codes = new Set([
    vendor.country,
    ...vendor.countryAccess.map((access) => access.country),
  ]);

  return [...codes].filter(isSellingCountry);
}

/** Code for a listing; the oldest ones have no country, only a port. */
function listingCountryCode(listing: {
  country: string | null;
  portOfLoading: string;
}): SellingCountryCode | undefined {
  return SELLING_COUNTRY_CODES.find((code) => {
    const name = SELLING_COUNTRIES[code];

    return listing.country
      ? name === listing.country
      : (COUNTRY_PORTS[name] as readonly string[]).includes(
          listing.portOfLoading,
        );
  });
}

export class CountryAccessService {
  private readonly repository: CountryAccessRepository;
  private readonly notifications: NotificationService;

  constructor() {
    this.repository = new CountryAccessRepository();
    this.notifications = new NotificationService();
  }

  /** Throws 403 unless the vendor may sell from the listing's country. */
  async assertVendorCanUse(
    vendorId: string,
    listing: { country: string | null; portOfLoading: string },
  ) {
    const allowed = allowedCodes(await this.getVendor(vendorId));

    if (allowed.length === 0) {
      throw new ForbiddenError(NO_COUNTRY_MESSAGE);
    }

    const code = listingCountryCode(listing);

    if (!code || !allowed.includes(code)) {
      throw new ForbiddenError(
        `You don't have access to ${code ? countryName(code) : "this country"}. You can request it from My Countries.`,
      );
    }
  }

  async getMine(vendorId: string) {
    const vendor = await this.getVendor(vendorId);
    const allowed = allowedCodes(vendor);

    return {
      registeredCountry: allowed[0] ?? null,
      countries: allowed.map((code) => ({
        code,
        /** The name the slab catalog and listings use. */
        catalogName: SELLING_COUNTRIES[code],
        registered: code === vendor.country,
      })),
    };
  }

  async getMyRequests(vendorId: string) {
    const [vendor, requests] = await Promise.all([
      this.getVendor(vendorId),
      this.repository.findRequestsByVendor(vendorId),
    ]);
    const allowed: string[] = allowedCodes(vendor);

    return requests.map((request) => ({
      ...this.toResponse(request),
      accessActive: allowed.includes(request.country),
    }));
  }

  async createRequest(vendorId: string, data: CreateCountryRequestInput) {
    const vendor = await this.getVendor(vendorId);
    const allowed = allowedCodes(vendor);

    if (allowed.length === 0) {
      throw new ForbiddenError(NO_COUNTRY_MESSAGE);
    }

    if (allowed.includes(data.country)) {
      throw new ConflictError(
        `You already have access to ${countryName(data.country)}`,
      );
    }

    try {
      const request = await this.repository.transaction(async (tx) => {
        const created = await this.repository.createRequest(tx, {
          vendorId,
          country: data.country,
          reason: data.reason,
        });

        await this.notifications.notifyAdmins(
          {
            type: "country_request.created",
            title: `New request for ${countryName(data.country)}`,
            message: `${vendorName(vendor)} wants to sell slabs from ${countryName(data.country)}.`,
            link: `/admin/country-requests/${created.id}`,
            relatedId: created.id,
          },
          tx,
        );

        return created;
      });

      return { ...this.toResponse(request), accessActive: false };
    } catch (error) {
      // The one-pending index, so this holds for two requests sent at once.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictError(
          `You already have a pending request for ${countryName(data.country)}`,
        );
      }

      throw error;
    }
  }

  async cancelRequest(vendorId: string, id: string) {
    return this.repository.transaction(async (tx) => {
      const cancelled = await this.repository.closePending(
        tx,
        { id, vendorId },
        { status: "Cancelled" },
      );
      const request = await this.repository.findRequest(id, tx);

      if (!request || request.vendorId !== vendorId) {
        throw new NotFoundError("Request not found");
      }

      if (!cancelled) {
        throw new ConflictError(
          request.status === "Cancelled"
            ? "Already cancelled"
            : "Already reviewed",
        );
      }

      await this.notifications.notifyAdmins(
        {
          type: "country_request.cancelled",
          title: `Request for ${countryName(request.country)} was cancelled`,
          message: `${vendorName(request.vendor)} cancelled it.`,
          link: `/admin/country-requests/${id}`,
          relatedId: id,
        },
        tx,
      );

      return { ...this.toResponse(request), accessActive: false };
    });
  }

  async listRequests({
    status,
    search,
    page,
    pageSize,
  }: ListCountryRequestsInput) {
    const where: Prisma.CountryAccessRequestWhereInput = { status };

    if (search) {
      const needle = search.toLowerCase();
      const contains = { contains: search, mode: "insensitive" as const };
      const countries = COUNTRY_CODES.filter((code) =>
        countryName(code).toLowerCase().includes(needle),
      );

      // Every word must match, so "Jane Doe" finds first + last name.
      const byName = search.split(/\s+/).map((word) => {
        const part = { contains: word, mode: "insensitive" as const };

        return {
          OR: [{ firstName: part }, { lastName: part }, { fullName: part }],
        };
      });

      where.OR = [
        { reason: contains },
        { country: { in: countries } },
        { vendor: { email: contains } },
        { vendor: { country: { in: countries } } },
        { vendor: { AND: byName } },
      ];
    }

    const [requests, total, pendingCount] = await Promise.all([
      this.repository.findRequests(where, page, pageSize),
      this.repository.countRequests(where),
      this.getPendingCount(),
    ]);

    return {
      items: await this.withAccess(requests),
      total,
      pendingCount,
      page,
      pageSize,
    };
  }

  async getPendingCount() {
    return this.repository.countRequests({ status: "Pending" });
  }

  async getRequest(id: string) {
    const request = await this.repository.findRequest(id);

    if (!request) {
      throw new NotFoundError("Request not found");
    }

    const [item] = await this.withAccess([request]);

    return item;
  }

  async approveRequest(adminId: string, id: string) {
    await this.review(
      id,
      { status: "Approved", reviewedById: adminId },
      {
        type: "country_request.approved",
        title: (country) => `${country} was approved`,
        message: (country) => `You can now list slabs from ${country}.`,
      },
    );

    return this.getRequest(id);
  }

  async rejectRequest(adminId: string, id: string, adminNote: string) {
    await this.review(
      id,
      { status: "Rejected", reviewedById: adminId, adminNote },
      {
        type: "country_request.rejected",
        title: (country) => `Your request for ${country} was rejected`,
        message: () => `Reason: ${adminNote}`,
      },
    );

    return this.getRequest(id);
  }

  async revokeAccess(adminId: string, vendorId: string, country: string) {
    const vendor = await this.getVendor(vendorId);

    if (vendor.country === country) {
      throw new ConflictError("The registered country can't be revoked");
    }

    await this.repository.transaction(async (tx) => {
      if (!(await this.repository.revoke(tx, vendorId, country, adminId))) {
        throw new ConflictError("This vendor doesn't have access to it");
      }

      await this.notifications.notifyUser(
        vendorId,
        {
          type: "country_access.revoked",
          title: `${countryName(country)} was removed from your countries`,
          message: `You can no longer add or activate slabs from ${countryName(country)}. Slabs already on sale stay live.`,
          link: VENDOR_LINK,
        },
        tx,
      );
    });
  }

  /** Admin only: vendors have no way to change this themselves. */
  async setRegisteredCountry(
    adminId: string,
    vendorId: string,
    country: SellingCountryCode,
  ) {
    await this.getVendor(vendorId);

    await this.repository.transaction(async (tx) => {
      await this.repository.setRegisteredCountry(tx, vendorId, country);
      // It is now the registered country, so extra access or a pending
      // request for the same one means nothing any more.
      await this.repository.revoke(tx, vendorId, country, adminId);
      await this.repository.cancelPendingFor(tx, vendorId, country, {
        reviewedById: adminId,
        adminNote: "Set as your registered country",
      });
    });
  }

  /** Closes the request, grants access when approved, and tells the vendor. */
  private async review(
    id: string,
    data: {
      status: "Approved" | "Rejected";
      reviewedById: string;
      adminNote?: string;
    },
    notice: {
      type: "country_request.approved" | "country_request.rejected";
      title: (country: string) => string;
      message: (country: string) => string;
    },
  ) {
    await this.repository.transaction(async (tx) => {
      const closed = await this.repository.closePending(tx, { id }, data);
      const request = await this.repository.findRequest(id, tx);

      if (!request) {
        throw new NotFoundError("Request not found");
      }

      if (!closed) {
        throw new ConflictError(
          request.status === "Cancelled"
            ? "The vendor cancelled this request"
            : "Already reviewed",
        );
      }

      if (data.status === "Approved") {
        await this.repository.grant(tx, {
          vendorId: request.vendorId,
          country: request.country,
          grantedById: data.reviewedById,
        });
      }

      await this.notifications.notifyUser(
        request.vendorId,
        {
          type: notice.type,
          title: notice.title(countryName(request.country)),
          message: notice.message(countryName(request.country)),
          link: VENDOR_LINK,
          relatedId: id,
        },
        tx,
      );
    });
  }

  private async getVendor(id: string) {
    const vendor = await this.repository.findVendor(id);

    if (!vendor) {
      throw new NotFoundError("Vendor not found");
    }

    return vendor;
  }

  private async withAccess(
    requests: (CountryAccessRequest & { vendor: VendorSummary })[],
  ) {
    const access = await this.repository.findAccessForVendors([
      ...new Set(requests.map((request) => request.vendorId)),
    ]);
    const granted = new Set(
      access.map((item) => `${item.vendorId}:${item.country}`),
    );

    return requests.map((request) => ({
      ...this.toResponse(request),
      /** False on an approved request means access was revoked since. */
      accessActive: granted.has(`${request.vendorId}:${request.country}`),
      vendor: {
        id: request.vendor.id,
        name: vendorName(request.vendor),
        email: request.vendor.email,
        registeredCountry: request.vendor.country,
      },
    }));
  }

  private toResponse(request: CountryAccessRequest) {
    return {
      id: request.id,
      country: request.country,
      reason: request.reason,
      status: request.status,
      adminNote: request.adminNote,
      reviewedAt: request.reviewedAt,
      createdAt: request.createdAt,
    };
  }
}
