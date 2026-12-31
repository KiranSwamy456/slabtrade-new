import { apiRequest } from "@/lib/api";
import type { Country } from "@/lib/catalog/slab-catalog";
import type { SellingCountryCode } from "@/lib/countries";

export type CountryRequestStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export type MyCountries = {
  registeredCountry: SellingCountryCode | null;
  countries: {
    code: SellingCountryCode;
    /** The name the slab catalog uses, e.g. "USA". */
    catalogName: Country;
    registered: boolean;
  }[];
};

export type CountryRequest = {
  id: string;
  country: string;
  reason: string;
  status: CountryRequestStatus;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  /** False on an approved request means access was removed since. */
  accessActive: boolean;
};

export type AdminCountryRequest = CountryRequest & {
  vendor: {
    id: string;
    name: string;
    email: string;
    registeredCountry: string | null;
  };
};

export type CountryRequestPage = {
  items: AdminCountryRequest[];
  total: number;
  pendingCount: number;
  page: number;
  pageSize: number;
};

const ROOT = "/country-access";

async function send<T>(
  path: string,
  accessToken: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await apiRequest<{ data: T }>(`${ROOT}${path}`, {
    method,
    token: accessToken,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  return response.data;
}

export const countryAccessService = {
  getMine: (accessToken: string) => send<MyCountries>("/mine", accessToken),

  getMyRequests: (accessToken: string) =>
    send<CountryRequest[]>("/requests/mine", accessToken),

  createRequest: (
    data: { country: string; reason: string },
    accessToken: string,
  ) => send<CountryRequest>("/requests", accessToken, "POST", data),

  cancelRequest: (id: string, accessToken: string) =>
    send<CountryRequest>(`/requests/${id}/cancel`, accessToken, "PATCH"),

  listRequests: (
    query: {
      status: CountryRequestStatus | "";
      search: string;
      page: number;
      pageSize: number;
    },
    accessToken: string,
  ) => {
    const params = new URLSearchParams({
      search: query.search,
      page: String(query.page),
      pageSize: String(query.pageSize),
    });

    if (query.status) {
      params.set("status", query.status);
    }

    return send<CountryRequestPage>(`/requests?${params}`, accessToken);
  },

  getPendingCount: (accessToken: string) =>
    send<{ count: number }>("/requests/pending-count", accessToken),

  getRequest: (id: string, accessToken: string) =>
    send<AdminCountryRequest>(`/requests/${id}`, accessToken),

  approveRequest: (id: string, accessToken: string) =>
    send<AdminCountryRequest>(`/requests/${id}/approve`, accessToken, "PATCH"),

  rejectRequest: (id: string, adminNote: string, accessToken: string) =>
    send<AdminCountryRequest>(`/requests/${id}/reject`, accessToken, "PATCH", {
      adminNote,
    }),

  revokeAccess: (vendorId: string, country: string, accessToken: string) =>
    send<void>(`/vendors/${vendorId}/${country}`, accessToken, "DELETE"),
};
