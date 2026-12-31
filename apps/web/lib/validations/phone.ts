import { z } from "zod";

/** Optional phone number. Keep in step with apps/api/src/common/utils/phone.ts. */
export const optionalPhone = z
  .string()
  .transform((value) => value.replace(/[\s().-]/g, "") || undefined)
  .pipe(
    z
      .string()
      .regex(/^\+?[0-9]{7,15}$/, "Enter a valid phone number, 7 to 15 digits")
      .optional(),
  )
  .optional();
