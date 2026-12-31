"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { LoadError } from "@/components/dashboard/LoadError";
import { RequestActions } from "@/components/dashboard/countries/RequestActions";
import { RequestStatusBadge } from "@/components/dashboard/countries/RequestStatusBadge";
import { formatShortDate } from "@/components/dashboard/dashboard-utils";
import { useNotifications } from "@/components/dashboard/notifications/NotificationsProvider";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authStorage } from "@/lib/auth/auth-storage";
import { countryName } from "@/lib/countries";
import {
  countryAccessService,
  type AdminCountryRequest,
} from "@/services/country-access.service";

export default function CountryRequestPage() {
  const { id } = useParams<{ id: string }>();
  const { latestId } = useNotifications();
  const [request, setRequest] = useState<AdminCountryRequest | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    countryAccessService
      .getRequest(id, accessToken)
      .then((next) => {
        if (!cancelled) {
          setRequest(next);
          setError("");
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Couldn't load the request.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => load(), [load, latestId]);

  // Moving from one request's notification to another reuses this page.
  const shown = request?.id === id ? request : null;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        href="/admin/country-requests"
        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline pointer-coarse:min-h-11"
      >
        <ChevronLeft className="size-4" />
        All country requests
      </Link>

      {error && !shown ? (
        <LoadError message={error} onRetry={() => load()} />
      ) : !shown ? (
        <Skeleton className="h-72 w-full" aria-label="Loading" />
      ) : (
        <Card className="gap-5 border border-slate-200 p-5 shadow-sm ring-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              {shown.vendor.name} · {countryName(shown.country)}
            </h2>
            <RequestStatusBadge request={shown} />
          </div>

          <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            <Detail label="Email">{shown.vendor.email}</Detail>
            <Detail label="Registered country">
              {shown.vendor.registeredCountry
                ? countryName(shown.vendor.registeredCountry)
                : "Not set"}
            </Detail>
            <Detail label="Requested">
              {formatShortDate(shown.createdAt)}
            </Detail>
            <Detail label="Reviewed">
              {shown.reviewedAt
                ? formatShortDate(shown.reviewedAt)
                : "Not reviewed"}
            </Detail>
            <Detail label="Reason" wide>
              {shown.reason}
            </Detail>
            {shown.adminNote && (
              <Detail label="Admin note" wide>
                {shown.adminNote}
              </Detail>
            )}
          </dl>

          <RequestActions request={shown} onChanged={load} />
        </Card>
      )}
    </div>
  );
}

function Detail({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium break-words text-slate-900">
        {children}
      </dd>
    </div>
  );
}
