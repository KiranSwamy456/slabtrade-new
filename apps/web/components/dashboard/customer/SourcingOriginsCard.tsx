import { Anchor, Globe2 } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { OriginRow } from "@/components/dashboard/customer/customer-metrics";

interface SourcingOriginsCardProps {
  rows: OriginRow[];
  topPort: { port: string; lots: number } | null;
}

export function SourcingOriginsCard({
  rows,
  topPort,
}: SourcingOriginsCardProps) {
  const max = Math.max(1, ...rows.map((row) => row.lots));

  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="border-b border-slate-100 bg-gradient-to-b from-sky-50/70 to-white px-5 py-4">
        <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
          <Globe2 className="size-4 text-sky-500" />
          Sourcing origins
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Countries with the most live lots
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No live lots to show yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {rows.map((row, index) => (
              <li key={row.country} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-700">
                    <span className="flex size-5 items-center justify-center rounded-md bg-slate-100 text-[10px] font-semibold text-slate-500 tabular-nums">
                      {index + 1}
                    </span>
                    {row.country}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {row.lots} {row.lots === 1 ? "lot" : "lots"}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-primary"
                    style={{ width: `${(row.lots / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        {topPort && (
          <div className="mt-auto flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
              <Anchor className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                Busiest port
              </p>
              <p className="truncate text-sm font-semibold text-slate-900">
                {topPort.port}
                <span className="ml-1.5 text-xs font-normal text-slate-500">
                  {topPort.lots} {topPort.lots === 1 ? "lot" : "lots"}
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
