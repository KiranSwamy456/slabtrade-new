import { z } from "zod";

import { SELLING_COUNTRY_CODES } from "@common/countries";

export const REQUEST_STATUSES = [
  "Pending",
  "Approved",
  "Rejected",
  "Cancelled",
] as const;

export const createCountryRequestSchema = z.object({
  country: z.enum(SELLING_COUNTRY_CODES, { error: "Please select a country" }),

  reason: z
    .string()
    .trim()
    .min(5, "Reason must be at least 5 characters")
    .max(500, "Reason must not exceed 500 characters"),
});

export const rejectCountryRequestSchema = z.object({
  adminNote: z
    .string()
    .trim()
    .min(5, "Reason must be at least 5 characters")
    .max(500, "Reason must not exceed 500 characters"),
});

export const setVendorCountrySchema = z.object({
  country: z.enum(SELLING_COUNTRY_CODES, { error: "Please select a country" }),
});

// Bad or missing values fall back to the defaults instead of an error.
export const listCountryRequestsSchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional().catch(undefined),
  search: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(10),
});

export type CreateCountryRequestInput = z.infer<
  typeof createCountryRequestSchema
>;
export type ListCountryRequestsInput = z.infer<
  typeof listCountryRequestsSchema
>;
