import { z } from "zod";

import { COUNTRY_CODES, isSellingCountry } from "@common/countries";
import { optionalPhone } from "@common/utils/phone";

export const createUserSchema = z
  .object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),

    lastName: z.string().optional(),

    email: z.string().email("Invalid email address"),

    phone: optionalPhone,

    password: z.string().min(8, "Password must be at least 8 characters"),

    role: z.enum(["Customer", "Vendor", "Support", "Admin"]),

    country: z
      .enum(COUNTRY_CODES, { error: "Please select a country" })
      .optional(),
  })
  // A vendor can only sell from this country until an admin approves more.
  .refine((data) => data.role !== "Vendor" || isSellingCountry(data.country), {
    message: "Select a country the vendor can sell from",
    path: ["country"],
  });

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
