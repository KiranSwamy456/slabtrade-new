import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ACCENTS = {
  teal: {
    icon: "from-teal-500 to-teal-700 shadow-teal-600/30",
    glow: "bg-teal-200",
    dot: "bg-teal-500",
  },
  amber: {
    icon: "from-amber-400 to-orange-500 shadow-amber-500/30",
    glow: "bg-amber-200",
    dot: "bg-amber-500",
  },
  violet: {
    icon: "from-violet-500 to-indigo-600 shadow-violet-600/30",
    glow: "bg-violet-200",
    dot: "bg-violet-500",
  },
  emerald: {
    icon: "from-emerald-400 to-emerald-600 shadow-emerald-600/30",
    glow: "bg-emerald-200",
    dot: "bg-emerald-500",
  },
  sky: {
    icon: "from-sky-400 to-blue-600 shadow-sky-600/30",
    glow: "bg-sky-200",
    dot: "bg-sky-500",
  },
  slate: {
    icon: "from-slate-400 to-slate-600 shadow-slate-600/30",
    glow: "bg-slate-200",
    dot: "bg-slate-400",
  },
} as const;

export type StatAccent = keyof typeof ACCENTS;

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  accent: StatAccent;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: StatCardProps) {
  const styles = ACCENTS[accent];

  return (
    <Card className="group relative gap-0 overflow-hidden border border-slate-200 bg-white p-4 shadow-sm ring-0 transition-all hover:-translate-y-0.5 hover:shadow-md">
      <div
        className={cn(
          "pointer-events-none absolute -top-12 -right-12 size-32 rounded-full opacity-50 blur-2xl transition-opacity group-hover:opacity-80",
          styles.glow,
        )}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wider text-slate-500 uppercase">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {value}
          </p>
        </div>

        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
            styles.icon,
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>

      <p className="relative mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <span className={cn("size-1.5 shrink-0 rounded-full", styles.dot)} />
        {hint}
      </p>
    </Card>
  );
}
