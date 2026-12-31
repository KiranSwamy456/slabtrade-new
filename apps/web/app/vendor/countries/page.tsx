"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import { toast } from "sonner";

import { LoadError } from "@/components/dashboard/LoadError";
import { NoCountryCard } from "@/components/dashboard/countries/NoCountryCard";
import { RequestStatusBadge } from "@/components/dashboard/countries/RequestStatusBadge";
import { useMyCountries } from "@/components/dashboard/countries/use-my-countries";
import { formatShortDate } from "@/components/dashboard/dashboard-utils";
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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/loading-button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { authStorage } from "@/lib/auth/auth-storage";
import {
  SELLING_COUNTRY_CODES,
  countryCode,
  countryName,
} from "@/lib/countries";
import {
  countryAccessService,
  type CountryRequest,
} from "@/services/country-access.service";

export default function MyCountriesPage() {
  const { latestId } = useNotifications();
  const { data: mine, failed: mineFailed, reload } = useMyCountries();
  const [requests, setRequests] = useState<CountryRequest[] | null>(null);
  const [requestsFailed, setRequestsFailed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [cancelling, setCancelling] = useState<CountryRequest | null>(null);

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
      <div className="mx-auto max-w-4xl space-y-4" aria-label="Loading">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  const unavailable = new Set<string>([
    ...mine.countries.map((item) => item.code),
    ...requests
      .filter((request) => request.status === "Pending")
      .map((request) => request.country),
  ]);
  const options = SELLING_COUNTRY_CODES.filter((code) => !unavailable.has(code))
    .map(countryName)
    .sort();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">My Countries</h2>
          <p className="mt-1 text-slate-500">
            Where you can sell slabs from. Other countries need approval.
          </p>
        </div>
        {mine.registeredCountry && !formOpen && (
          <Button
            className="h-9 pointer-coarse:h-11"
            disabled={options.length === 0}
            onClick={() => setFormOpen(true)}
          >
            <Plus className="size-4" />
            Request another country
          </Button>
        )}
      </div>

      {mine.registeredCountry ? (
        <Card className="gap-3 border border-slate-200 p-5 shadow-sm ring-0">
          <h3 className="text-sm font-semibold text-slate-900">
            Countries you can use
          </h3>
          <ul className="flex flex-wrap gap-2">
            {mine.countries.map((item) => (
              <li
                key={item.code}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-900"
              >
                <MapPin className="size-4 text-primary" />
                {countryName(item.code)}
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
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <NoCountryCard />
      )}

      {formOpen && (
        <RequestForm
          options={options}
          onClose={() => setFormOpen(false)}
          onSent={() => {
            setFormOpen(false);
            loadRequests();
          }}
        />
      )}

      <Card className="gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
        <h3 className="border-b border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-900">
          My country requests
        </h3>

        {requests.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            You haven&apos;t asked for another country yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 py-4"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                    {countryName(request.country)}
                    <RequestStatusBadge request={request} />
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Sent {formatShortDate(request.createdAt)}
                  </p>
                  <p className="mt-1.5 text-[13px] break-words text-slate-600">
                    {request.reason}
                  </p>
                  {request.adminNote && (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[13px] break-words text-slate-700">
                      <span className="font-semibold">Admin note:</span>{" "}
                      {request.adminNote}
                    </p>
                  )}
                </div>

                {request.status === "Pending" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="pointer-coarse:h-11"
                    aria-label={`Cancel request for ${countryName(request.country)}`}
                    onClick={() => setCancelling(request)}
                  >
                    Cancel request
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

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

function RequestForm({
  options,
  onClose,
  onSent,
}: {
  options: string[];
  onClose: () => void;
  onSent: () => void;
}) {
  const [country, setCountry] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const code = countryCode(country);

    if (!code) {
      setError("Please select a country.");
      return;
    }

    if (reason.trim().length < 5) {
      setError("Please tell us why, in at least 5 characters.");
      return;
    }

    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      setError("Please sign in again.");
      return;
    }

    setSending(true);
    setError("");

    try {
      await countryAccessService.createRequest(
        { country: code, reason: reason.trim() },
        accessToken,
      );
      toast.success("Request sent", {
        description: `We'll notify you when an admin reviews ${country}.`,
      });
      onSent();
    } catch (sendError) {
      setError(
        sendError instanceof Error
          ? sendError.message
          : "Something went wrong. Please try again.",
      );
      setSending(false);
    }
  };

  return (
    <Card className="border border-primary/25 p-5 shadow-sm ring-0">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <h3 className="text-sm font-semibold text-slate-900">
          Request another country
        </h3>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="request-country" className="text-xs text-slate-700">
            Country
          </Label>
          <SearchableSelect
            id="request-country"
            value={country}
            onValueChange={(value) => {
              setCountry(value);
              setError("");
            }}
            options={options}
            placeholder="Select a country"
            searchPlaceholder="Search countries"
            emptyText="No country found."
            disabled={sending}
            className="h-9 max-w-sm pointer-coarse:h-11"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="request-reason" className="text-xs text-slate-700">
            Why do you need it?
          </Label>
          <Textarea
            id="request-reason"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setError("");
            }}
            maxLength={500}
            placeholder="For example: we have a new quarry partner there"
            disabled={sending}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-9 pointer-coarse:h-11"
            onClick={onClose}
            disabled={sending}
          >
            Close
          </Button>
          <LoadingButton
            type="submit"
            className="h-9 pointer-coarse:h-11"
            loading={sending}
            loadingText="Sending..."
          >
            Send request
          </LoadingButton>
        </div>
      </form>
    </Card>
  );
}
