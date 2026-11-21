import { z } from "zod";

import {
  COUNTRIES,
  COUNTRY_PORTS,
  PRODUCT_CATALOG,
  PRODUCT_CATEGORIES,
  FINISHES,
  getMaterialOptions,
  hasFinish,
} from "./slab.catalog";

const THICKNESS_RANGES: Record<"2cm" | "3cm", [number, number]> = {
  "2cm": [10, 12],
  "3cm": [5, 8],
};

export const createSlabListingSchema = z
  .object({
    country: z.enum(COUNTRIES),

    productCategory: z.enum(PRODUCT_CATEGORIES),

    product: z.string().min(1, "Product is required"),

    // Required only when the catalog lists materials for this sub-product.
    material: z.string().optional(),

    // Required for stone and quartz; sinks have no finish.
    finish: z.enum(FINISHES).optional(),

    thickness: z.enum(["2cm", "3cm"]),

    slabsPerLot: z.coerce
      .number()
      .int("Slabs per lot must be a whole number")
      .positive("Slabs per lot must be greater than 0"),

    lengthMin: z.coerce
      .number()
      .min(100, "Length must be at least 100 inches")
      .max(140, "Length must be at most 140 inches"),

    lengthMax: z.coerce
      .number()
      .min(100, "Length must be at least 100 inches")
      .max(140, "Length must be at most 140 inches"),

    widthMin: z.coerce
      .number()
      .min(57, "Width must be at least 57 inches")
      .max(85, "Width must be at most 85 inches"),

    widthMax: z.coerce
      .number()
      .min(57, "Width must be at least 57 inches")
      .max(85, "Width must be at most 85 inches"),

    unitPrice: z.coerce.number().positive("Unit price must be greater than 0"),

    colorCategory: z.enum(["Dark", "Light", "White"]),

    veinPattern: z.enum(["Long", "Short"]),

    portOfLoading: z.string().min(1, "Port of loading is required"),
  })
  .refine(
    (data) =>
      (COUNTRY_PORTS[data.country] as readonly string[]).includes(
        data.portOfLoading,
      ),
    {
      message: "Port of loading must be a port in the selected country",
      path: ["portOfLoading"],
    },
  )
  .refine(
    (data) =>
      (PRODUCT_CATALOG[data.productCategory] as readonly string[]).includes(
        data.product,
      ),
    {
      message: "Product must belong to the selected category",
      path: ["product"],
    },
  )
  .refine((data) => !hasFinish(data.productCategory) || !!data.finish, {
    message: "Finish is required",
    path: ["finish"],
  })
  .superRefine((data, ctx) => {
    const options = getMaterialOptions(data.product, data.country);

    if (options.length === 0) {
      return;
    }

    if (!data.material) {
      ctx.addIssue({
        code: "custom",
        path: ["material"],
        message: "Material is required",
      });
    } else if (!options.includes(data.material)) {
      ctx.addIssue({
        code: "custom",
        path: ["material"],
        message: "Material must be from the selected sub-product and country",
      });
    }
  })
  .refine((data) => data.lengthMin <= data.lengthMax, {
    message: "Length max must be greater than or equal to length min",
    path: ["lengthMax"],
  })
  .refine((data) => data.widthMin <= data.widthMax, {
    message: "Width max must be greater than or equal to width min",
    path: ["widthMax"],
  })
  .superRefine((data, ctx) => {
    const [min, max] = THICKNESS_RANGES[data.thickness];

    if (data.slabsPerLot < min || data.slabsPerLot > max) {
      ctx.addIssue({
        code: "custom",
        path: ["slabsPerLot"],
        message: `Slabs per lot must be between ${min} and ${max} for ${data.thickness} thickness`,
      });
    }
  });

export type CreateSlabListingInput = z.infer<typeof createSlabListingSchema>;

export const updateSlabStatusSchema = z.object({
  status: z.coerce
    .number()
    .int()
    .refine((value) => value === 0 || value === 1, {
      message: "Status must be 1 (active) or 0 (inactive)",
    }),
});

export type UpdateSlabStatusInput = z.infer<typeof updateSlabStatusSchema>;

export const approveSlabListingSchema = z.object({
  customerPrice: z.coerce
    .number()
    .positive("Customer price must be greater than 0"),
});

export type ApproveSlabListingInput = z.infer<typeof approveSlabListingSchema>;
