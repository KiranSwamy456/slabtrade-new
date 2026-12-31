import { formatShortDate } from "@/components/dashboard/dashboard-utils";

const relative = new Intl.RelativeTimeFormat("en-US", {
  numeric: "auto",
  style: "short",
});

/** "Just now", "5 min. ago", "yesterday", then the date after a week. */
export function formatRelativeTime(value: string): string {
  const seconds = Math.round((new Date(value).getTime() - Date.now()) / 1000);
  const minutes = Math.trunc(seconds / 60);
  const hours = Math.trunc(minutes / 60);
  const days = Math.trunc(hours / 24);

  if (minutes > -1) return "Just now";
  if (hours > -1) return relative.format(minutes, "minute");
  if (days > -1) return relative.format(hours, "hour");
  if (days > -7) return relative.format(days, "day");

  return formatShortDate(value);
}

/** "Dec 31, 2026, 7:30 AM" */
export function formatExactTime(value: string): string {
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

const PERIODS = ["Today", "Yesterday", "This week", "Earlier"] as const;

type Period = (typeof PERIODS)[number];

/** By calendar day in the user's own time zone. Weeks start on Sunday. */
function periodOf(value: string, now: Date): Period {
  const daysAgo = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  const date = new Date(value);

  if (date >= daysAgo(0)) return "Today";
  if (date >= daysAgo(1)) return "Yesterday";
  if (date >= daysAgo(now.getDay())) return "This week";

  return "Earlier";
}

export function groupByPeriod<T extends { createdAt: string }>(
  items: T[],
): { period: Period; items: T[] }[] {
  const now = new Date();

  return PERIODS.map((period) => ({
    period,
    items: items.filter((item) => periodOf(item.createdAt, now) === period),
  })).filter((group) => group.items.length > 0);
}
