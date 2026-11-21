import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  CircleCheck,
  CircleAlert,
  Headset,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

interface ProfileCardProps {
  user: User;
  /** Shows a "contact us" link with this heading, e.g. "Need help with an order?". */
  helpTitle?: string;
  className?: string;
}

export function ProfileCard({ user, helpTitle, className }: ProfileCardProps) {
  const initials =
    ((user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "")).toUpperCase() ||
    "?";

  return (
    <Card
      className={cn(
        "gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0",
        className,
      )}
    >
      <div className="relative h-14 bg-gradient-to-r from-teal-100 via-sky-100 to-indigo-100">
        <span className="absolute top-3 right-4 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-primary shadow-sm">
          {user.role?.name}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <div className="relative -mt-7 flex items-end gap-3">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-primary text-lg font-semibold text-white shadow-md ring-4 ring-white">
            {initials}
          </div>
          <div className="min-w-0 pb-0.5">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
        </div>

        <dl className="mt-4 space-y-2.5 text-sm">
          <DetailRow icon={Phone} label="Phone">
            {user.phone || <span className="text-slate-400">Not added</span>}
          </DetailRow>
          <DetailRow icon={Mail} label="Email">
            <StatusPill ok={user.isVerified}>
              {user.isVerified ? "Verified" : "Not verified"}
            </StatusPill>
          </DetailRow>
          <DetailRow icon={ShieldCheck} label="Account">
            <StatusPill ok={user.isActive}>
              {user.isActive ? "Active" : "Inactive"}
            </StatusPill>
          </DetailRow>
        </dl>

        {helpTitle && (
          <div className="mt-auto pt-4">
            <Link
              href="/contact"
              className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 px-3.5 py-3 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-primary">
                <Headset className="size-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  {helpTitle}
                </span>
                <span className="block text-xs text-slate-500">
                  Get in touch with the Slab Trade team
                </span>
              </span>
            </Link>
          </div>
        )}
      </div>
    </Card>
  );
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-slate-500">
        <Icon className="size-3.5" />
        {label}
      </dt>
      <dd className="truncate font-medium text-slate-900">{children}</dd>
    </div>
  );
}

function StatusPill({ ok, children }: { ok: boolean; children: ReactNode }) {
  const Icon = ok ? CircleCheck : CircleAlert;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        ok ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
      )}
    >
      <Icon className="size-3" />
      {children}
    </span>
  );
}
