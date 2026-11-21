import { Card } from "@/components/ui/card";
import {
  ORDER_STATUS_COLORS,
  type StatusRow,
} from "@/components/dashboard/dashboard-utils";

interface OrderStatusCardProps {
  rows: StatusRow[];
  description?: string;
}

export function OrderStatusCard({
  rows,
  description = "Where all your orders stand today",
}: OrderStatusCardProps) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  let covered = 0;
  const segments = rows
    .filter((row) => row.count > 0)
    .map((row) => {
      const start = (covered / total) * 360;
      covered += row.count;
      const end = (covered / total) * 360;

      return `${ORDER_STATUS_COLORS[row.status]} ${start}deg ${end}deg`;
    });

  return (
    <Card className="gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-5 py-4">
        <h3 className="text-base font-semibold text-slate-900">Order status</h3>
        <p className="mt-0.5 text-xs text-slate-500">{description}</p>
      </div>

      <div className="flex items-center gap-5 px-5 py-5">
        <div
          className="relative size-28 shrink-0 rounded-full"
          style={{
            background:
              total === 0
                ? "#f1f5f9"
                : `conic-gradient(${segments.join(", ")})`,
          }}
          role="img"
          aria-label={rows
            .map((row) => `${row.status}: ${row.count}`)
            .join(", ")}
        >
          <div className="absolute inset-3.5 flex flex-col items-center justify-center rounded-full bg-white shadow-inner">
            <span className="text-xl font-bold text-slate-900 tabular-nums">
              {total}
            </span>
            <span className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">
              {total === 1 ? "order" : "orders"}
            </span>
          </div>
        </div>

        <ul className="min-w-0 flex-1 space-y-1.5">
          {rows.map((row) => (
            <li
              key={row.status}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="flex items-center gap-2 text-slate-600">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: ORDER_STATUS_COLORS[row.status] }}
                />
                {row.status}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {row.count}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
