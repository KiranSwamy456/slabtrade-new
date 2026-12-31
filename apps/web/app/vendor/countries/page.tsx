"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Anchor, ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { AuroraBanner } from "@/components/dashboard/AuroraBanner";
import { LoadError } from "@/components/dashboard/LoadError";
import { CountryFlag } from "@/components/dashboard/countries/CountryFlag";
import { CountryRequestForm } from "@/components/dashboard/countries/CountryRequestForm";
import { CountryRequestList } from "@/components/dashboard/countries/CountryRequestList";
import { NoCountryCard } from "@/components/dashboard/countries/NoCountryCard";
import { useMyCountries } from "@/components/dashboard/countries/use-my-countries";
import { useNotifications } from "@/components/dashboard/notifications/NotificationsProvider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authStorage } from "@/lib/auth/auth-storage";
import { COUNTRY_PORTS } from "@/lib/catalog/slab-catalog";
import {
  SELLING_COUNTRY_CODES,
  countryName,
  type SellingCountryCode,
} from "@/lib/countries";
import {
  countryAccessService,
  type CountryRequest,
  type MyCountries,
} from "@/services/country-access.service";

export default function MyCountriesPage() {
  const { latestId } = useNotifications();
  const { data: mine, failed: mineFailed, reload } = useMyCountries();
  const [requests, setRequests] = useState<CountryRequest[] | null>(null);
  const [requestsFailed, setRequestsFailed] = useState(false);
  const [picked, setPicked] = useState<SellingCountryCode | null>(null);
  const [cancelling, setCancelling] = useState<CountryRequest | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  const loadRequests = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    countryAccessService
      .getMyRequests(accessToken)
      .then((next) => {
        if (!cancelled) {
          setRequests(next);
          setRequestsFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRequestsFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => loadRequests(), [loadRequests, latestId]);

  const handleCancel = async (request: CountryRequest) => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    try {
      await countryAccessService.cancelRequest(request.id, accessToken);
      toast.success("Request cancelled", {
        description: countryName(request.country),
      });
    } catch (error) {
      toast.error("Couldn't cancel the request", {
        description:
          error instanceof Error ? error.message : "Something went wrong.",
      });
    }

    loadRequests();
  };

  if ((mineFailed && !mine) || (requestsFailed && !requests)) {
    return (
      <LoadError
        message="Couldn't load your countries."
        onRetry={() => {
          reload();
          loadRequests();
        }}
      />
    );
  }

  if (!mine || !requests) {
    return (
      <div className="mx-auto max-w-6xl space-y-6" aria-label="Loading">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  const pending = requests.filter((request) => request.status === "Pending");
  const unavailable = new Set<string>([
    ...mine.countries.map((item) => item.code),
    ...pending.map((request) => request.country),
  ]);
  const options = SELLING_COUNTRY_CODES.filter(
    (code) => !unavailable.has(code),
  ).sort((a, b) => countryName(a).localeCompare(countryName(b)));

  // Approved or requested elsewhere while it was picked here.
  const country = picked && options.includes(picked) ? picked : null;

  // Only the newest request for a country offers to ask again.
  const canAskAgain = (request: CountryRequest) =>
    options.some((code) => code === request.country) &&
    requests.find((item) => item.country === request.country)?.id ===
      request.id;

  const askAgain = (request: CountryRequest) => {
    setPicked(request.country as SellingCountryCode);
    reasonRef.current?.focus();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AuroraBanner>
        <div className="relative flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-1">
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight">My Countries</h2>
            <p className="mt-0.5 text-[13px] text-white/70">
              Where you can sell slabs from. Other countries need approval.
            </p>
          </div>

          <dl className="flex gap-2.5">
            <Stat
              label="Open to you"
              value={mine.countries.length}
              detail={`of ${SELLING_COUNTRY_CODES.length}`}
            />
            <Stat label="In review" value={pending.length} />
          </dl>
        </div>
      </AuroraBanner>

      {mine.registeredCountry ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr]">
          <section aria-labelledby="usable-countries">
            <h3
              id="usable-countries"
              className="mb-3 text-base font-semibold text-slate-900"
            >
              Countries you can use
            </h3>
            <ul className="grid gap-4 sm:grid-cols-2">
              {mine.countries.map((item) => (
                <CountryCard key={item.code} item={item} />
              ))}
            </ul>
          </section>

          {/* Beside everything on wide screens, second on phones. */}
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <CountryRequestForm
              options={options}
              country={country}
              onCountryChange={setPicked}
              reasonRef={reasonRef}
              onSent={loadRequests}
            />
          </div>

          <CountryRequestList
            requests={requests}
            canAskAgain={canAskAgain}
            onAskAgain={askAgain}
            onCancel={setCancelling}
          />
        </div>
      ) : (
        <NoCountryCard />
      )}

      <AlertDialog
        open={!!cancelling}
        onOpenChange={(open) => !open && setCancelling(null)}
      >
        <AlertDialogContent className="max-w-[min(420px,calc(100vw-2rem))]">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this request?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelling &&
                `Your request for ${countryName(cancelling.country)} won't be reviewed. You can ask again later.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelling && void handleCancel(cancelling)}
            >
              Yes, cancel it
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: number;
  detail?: string;
}) {
  return (
    <div className="flex min-w-28 flex-col-reverse rounded-xl bg-white/5 px-4 py-2 ring-1 ring-white/10 backdrop-blur-md">
      <dt className="text-xs text-white/70">{label}</dt>
      <dd className="text-2xl leading-tight font-bold tabular-nums">
        {value}
        {detail && (
          <span className="text-sm font-medium text-white/60"> {detail}</span>
        )}
      </dd>
    </div>
  );
}

function CountryCard({ item }: { item: MyCountries["countries"][number] }) {
  const ports = COUNTRY_PORTS[item.catalogName];
  const name = countryName(item.code);

  return (
    <li className="sm:only:col-span-2">
      <Card className="h-full gap-0 border border-slate-200 p-5 shadow-sm ring-0">
        <div className="flex items-center gap-3">
          <CountryFlag code={item.code} className="h-8 w-12 rounded-md" />
          <p className="min-w-0 flex-1 text-base leading-tight font-semibold text-slate-900">
            {name}
          </p>
          <Badge
            variant="secondary"
            className={
              item.registered
                ? "bg-primary/10 text-primary"
                : "bg-emerald-50 text-emerald-700"
            }
          >
            {item.registered ? "Registered" : "Approved"}
          </Badge>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-slate-700">
          <Anchor className="size-3.5 text-primary" />
          {ports.length} ports of loading
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
          {ports.slice(0, 3).join(", ")}
          {ports.length > 3 && ` and ${ports.length - 3} more`}
        </p>

        <Link
          href="/vendor/upload-slabs"
          aria-label={`Upload slabs from ${name}`}
          className="mt-auto inline-flex items-center gap-1.5 self-start rounded pt-4 text-[13px] font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-primary/30 pointer-coarse:min-h-11"
        >
          Upload slabs
          <ArrowRight className="size-3.5" />
        </Link>
      </Card>
    </li>
  );
}
