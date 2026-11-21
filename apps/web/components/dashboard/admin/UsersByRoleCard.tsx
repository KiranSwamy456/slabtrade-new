import Link from "next/link";
import { ArrowRight, UserX, Users } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { RoleRow } from "@/components/dashboard/admin/admin-metrics";

interface UsersByRoleCardProps {
  rows: RoleRow[];
  inactiveUsers: number;
}

export function UsersByRoleCard({ rows, inactiveUsers }: UsersByRoleCardProps) {
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <Card className="h-full gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-b from-sky-50/70 to-white px-5 py-4">
        <div>
          <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
            <Users className="size-4 text-sky-500" />
            Users by role
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Everyone with a Slab Trade account
          </p>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Manage
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-4 px-5 py-5">
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.role} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-medium text-slate-700">{row.role}</span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {row.count} {row.count === 1 ? "user" : "users"}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-primary"
                  style={{ width: `${(row.count / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
            <UserX className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              Inactive accounts
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {inactiveUsers === 0
                ? "None, everyone can sign in"
                : `${inactiveUsers} ${inactiveUsers === 1 ? "user" : "users"} switched off`}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
