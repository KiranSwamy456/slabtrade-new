"use client";

import { useCallback, useEffect, useState } from "react";

import { usePolling } from "@/hooks/use-polling";
import { authStorage } from "@/lib/auth/auth-storage";
import { countryAccessService } from "@/services/country-access.service";

const CHANGED_EVENT = "country-requests:changed";

/** Call after reviewing a request, so the menu count updates at once. */
export function announceRequestsChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Pending requests for the admin menu. */
export function usePendingRequestCount(): number {
  const [count, setCount] = useState(0);

  const load = useCallback(() => {
    const accessToken = authStorage.getAccessToken();
    const role = authStorage.getUser()?.role?.name?.toLowerCase();

    // The layout also renders briefly for people about to be redirected.
    if (!accessToken || role !== "admin") {
      return;
    }

    countryAccessService
      .getPendingCount(accessToken)
      .then((data) => setCount(data.count))
      .catch(() => {
        // Keep the last count; the next poll tries again.
      });
  }, []);

  usePolling(load, 30_000);

  useEffect(() => {
    window.addEventListener(CHANGED_EVENT, load);

    return () => window.removeEventListener(CHANGED_EVENT, load);
  }, [load]);

  return count;
}
