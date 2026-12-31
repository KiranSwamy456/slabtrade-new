import { z } from "zod";

/**
 * Optional phone number. Blank counts as "none": phone is unique, so a saved
 * "" would block the next person who leaves it empty. Spaces, dashes, dots and
 * brackets are dropped before saving, so one number can't be stored twice.
 * Keep in step with apps/web/lib/validations/phone.ts.
 */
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
