import { Check, MessageSquareText, RotateCcw, Send } from "lucide-react";

import { formatShortDate } from "@/components/dashboard/dashboard-utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { countryName } from "@/lib/countries";
import type { CountryRequest } from "@/services/country-access.service";

import { CountryFlag } from "./CountryFlag";
import { RequestStatusBadge } from "./RequestStatusBadge";

interface CountryRequestListProps {
  requests: CountryRequest[];
  /** True when the country can be asked for again. */
  canAskAgain: (request: CountryRequest) => boolean;
  onAskAgain: (request: CountryRequest) => void;
  onCancel: (request: CountryRequest) => void;
}

export function CountryRequestList({
  requests,
  canAskAgain,
  onAskAgain,
  onCancel,
}: CountryRequestListProps) {
  return (
    <Card className="gap-0 overflow-hidden border border-slate-200 p-0 shadow-sm ring-0">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <h3 className="text-base font-semibold text-slate-900">
          My country requests
        </h3>
        {requests.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
            {requests.length}
          </span>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/[0.08] text-primary">
            <Send className="size-5" />
          </span>
          <p className="mt-3 text-sm font-semibold text-slate-900">
            No requests yet
          </p>
          <p className="mt-1 max-w-xs text-[13px] text-slate-600">
            When you request a country, you can follow it here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {requests.map((request) => {
            const name = countryName(request.country);

            return (
              <li key={request.id} className="flex gap-4 px-5 py-4">
                <CountryFlag
                  code={request.country}
                  className="mt-0.5 h-6 w-9"
                />

                {/* The button sits top right, or last on phones. */}
                <div className="grid min-w-0 flex-1 items-start gap-x-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                      {name}
                      <RequestStatusBadge request={request} />
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Sent {formatShortDate(request.createdAt)}
                      {request.reviewedAt &&
                        ` · Reviewed ${formatShortDate(request.reviewedAt)}`}
                    </p>
                  </div>
                  <div className="min-w-0 sm:col-span-2">
                    <p className="mt-2 text-[13px] break-words text-slate-600">
                      {request.reason}
                    </p>

                    {request.adminNote && (
                      <p className="mt-2.5 flex gap-2 rounded-lg border-l-2 border-slate-300 bg-slate-50 px-3 py-2 text-[13px] text-slate-700">
                        <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-slate-500" />
                        <span className="min-w-0 break-words">
                          <span className="font-semibold">Admin note:</span>{" "}
                          {request.adminNote}
                        </span>
                      </p>
                    )}

                    {request.status === "Pending" && <PendingProgress />}
                  </div>
                  <div className="mt-3 empty:hidden sm:col-start-2 sm:row-start-1 sm:mt-0">
                    {request.status === "Pending" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="pointer-coarse:h-11"
                        aria-label={`Cancel request for ${name}`}
                        onClick={() => onCancel(request)}
                      >
                        Cancel request
                      </Button>
                    ) : (
                      canAskAgain(request) && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="pointer-coarse:h-11"
                          aria-label={`Ask for ${name} again`}
                          onClick={() => onAskAgain(request)}
                        >
                          <RotateCcw className="size-3.5" />
                          Ask again
                        </Button>
                      )
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Sent, then in review, then a decision. */
function PendingProgress() {
  return (
    <ol className="mt-3 flex max-w-sm items-center gap-1.5 text-xs whitespace-nowrap sm:gap-2">
      <li className="flex items-center gap-1.5 font-medium text-primary">
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <Check className="size-2.5" strokeWidth={3.5} />
        </span>
        Sent
      </li>
      <li aria-hidden className="h-px min-w-1.5 flex-1 bg-primary" />
      <li
        aria-current="step"
        className="flex items-center gap-1.5 font-medium text-slate-900"
      >
        <span className="flex size-4 shrink-0 items-center justify-center rounded-full border-2 border-amber-500">
          <span className="size-1.5 rounded-full bg-amber-500 motion-safe:animate-pulse" />
        </span>
        In review
      </li>
      <li aria-hidden className="h-px min-w-1.5 flex-1 bg-slate-200" />
      <li className="flex items-center gap-1.5 text-slate-500">
        <span className="size-4 rounded-full border-2 border-slate-300" />
        Decision
      </li>
    </ol>
  );
}
