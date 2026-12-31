"use client";

import { useCallback, useEffect, useState } from "react";

import { useNotifications } from "@/components/dashboard/notifications/NotificationsProvider";
import { authStorage } from "@/lib/auth/auth-storage";
import {
  countryAccessService,
  type MyCountries,
} from "@/services/country-access.service";

/**
 * The countries the signed-in vendor can use. Reloads when a notification
 * arrives, so an approved country shows up without signing in again.
 */
export function useMyCountries() {
  const { latestId } = useNotifications();
  const [data, setData] = useState<MyCountries | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    countryAccessService
      .getMine(accessToken)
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
  }, []);

  useEffect(() => reload(), [reload, latestId]);

  return { data, failed, reload };
}
