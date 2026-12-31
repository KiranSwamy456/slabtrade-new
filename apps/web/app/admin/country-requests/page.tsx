"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { LoadError } from "@/components/dashboard/LoadError";
import { PagePager } from "@/components/dashboard/PagePager";
import { RequestActions } from "@/components/dashboard/countries/RequestActions";
import { RequestStatusBadge } from "@/components/dashboard/countries/RequestStatusBadge";
import { formatShortDate } from "@/components/dashboard/dashboard-utils";
import { useNotifications } from "@/components/dashboard/notifications/NotificationsProvider";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { authStorage } from "@/lib/auth/auth-storage";
import { countryName } from "@/lib/countries";
import {
  countryAccessService,
  type CountryRequestPage,
  type CountryRequestStatus,
} from "@/services/country-access.service";

const PAGE_SIZE = 10;
const STATUSES: CountryRequestStatus[] = [
  "Pending",
  "Approved",
  "Rejected",
  "Cancelled",
];

export default function CountryRequestsPage() {
  const { latestId } = useNotifications();
  const [status, setStatus] = useState<CountryRequestStatus | "">("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CountryRequestPage | null>(null);
  const [failed, setFailed] = useState(false);

  // Search once typing pauses, not on every key.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchText.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchText]);

  const load = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    countryAccessService
      .listRequests({ status, search, page, pageSize: PAGE_SIZE }, accessToken)
      .then((next) => {
        if (!cancelled) {
          setData(next);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [status, search, page]);

  // Also when a request arrives or is cancelled.
  useEffect(() => load(), [load, latestId]);

  const filtered = !!status || !!search;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Country Requests</h2>
        <p className="mt-1 text-slate-500">
          {data
            ? `${data.pendingCount} waiting for review.`
            : "Vendors asking to sell from another country."}
        </p>
      </div>

      {failed ? (
        <LoadError
          message="Couldn't load the requests."
          onRetry={() => load()}
        />
      ) : (
        <Card className="gap-0 border border-slate-200 p-4 shadow-sm ring-0">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={status || "all"}
              onValueChange={(value) => {
                setStatus(
                  value === "all" ? "" : (value as CountryRequestStatus),
                );
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="w-40 data-[size=default]:h-9 pointer-coarse:data-[size=default]:h-11"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper">
                <SelectItem value="all">All statuses</SelectItem>
                {STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative w-full max-w-sm sm:ml-auto">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                aria-label="Search requests"
                placeholder="Search vendor, country or reason"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                className="h-9 pl-9 pointer-coarse:h-11"
              />
            </div>
          </div>

          <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <Table className="text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!data ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={7}>
                        <Skeleton className="h-7 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : data.items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-28 text-center text-sm text-slate-500"
                    >
                      {filtered
                        ? "No requests match."
                        : "No country requests yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell>
                        <Link
                          href={`/admin/country-requests/${request.id}`}
                          className="font-medium text-slate-900 underline-offset-4 hover:underline"
                        >
                          {request.vendor.name}
                        </Link>
                        <p className="text-slate-500">{request.vendor.email}</p>
                      </TableCell>
                      <TableCell className="text-slate-700">
                        {request.vendor.registeredCountry
                          ? countryName(request.vendor.registeredCountry)
                          : "Not set"}
                      </TableCell>
                      <TableCell className="font-medium text-slate-900">
                        {countryName(request.country)}
                      </TableCell>
                      <TableCell
                        className="max-w-56 truncate text-slate-600"
                        title={request.reason}
                      >
                        {request.reason}
                      </TableCell>
                      <TableCell className="text-slate-500">
                        {formatShortDate(request.createdAt)}
                      </TableCell>
                      <TableCell>
                        <RequestStatusBadge request={request} />
                      </TableCell>
                      <TableCell>
                        <RequestActions request={request} onChanged={load} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <PagePager
            page={page}
            pageSize={PAGE_SIZE}
            total={data?.total ?? 0}
            noun="request"
            onPage={setPage}
          />
        </Card>
      )}
    </div>
  );
}
