import { z } from "zod";

// Bad or missing values fall back to the defaults instead of an error.
export const listNotificationsSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(10),
});

export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>;
