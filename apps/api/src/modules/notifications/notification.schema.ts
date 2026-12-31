import { z } from "zod";

export const NOTIFICATION_FILTERS = [
  "all",
  "unread",
  "orders",
  "slabs",
] as const;

/** Where the previous page ended: its last notification's time and id. */
const cursorSchema = z
  .string()
  .transform((value) => {
    const [time = "", id = ""] = value.split("_");

    return { createdAt: new Date(time), id };
  })
  .refine(({ createdAt, id }) => !Number.isNaN(createdAt.getTime()) && !!id);

// Bad or missing values fall back to the defaults instead of an error.
export const listNotificationsSchema = z.object({
  filter: z.enum(NOTIFICATION_FILTERS).catch("all"),
  cursor: cursorSchema.optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(50).catch(20),
});

export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>;
export type NotificationCursor = z.infer<typeof cursorSchema>;
