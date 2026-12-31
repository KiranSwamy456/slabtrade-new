import { Badge } from "@/components/ui/badge";
import type { CountryRequest } from "@/services/country-access.service";

const STYLES = {
  Pending: "bg-amber-50 text-amber-800",
  Approved: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-700",
  Cancelled: "bg-slate-100 text-slate-600",
  Revoked: "bg-slate-100 text-slate-600",
};

export function RequestStatusBadge({
  request,
}: {
  request: Pick<CountryRequest, "status" | "accessActive">;
}) {
  const label =
    request.status === "Approved" && !request.accessActive
      ? "Revoked"
      : request.status;

  return (
    <Badge variant="secondary" className={STYLES[label]}>
      {label}
    </Badge>
  );
}
