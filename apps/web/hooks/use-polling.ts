"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `callback` now and then every `intervalMs`. Stops while the tab is
 * hidden, and catches up as soon as it is shown again.
 */
export function usePolling(callback: () => void, intervalMs: number) {
  const latest = useRef(callback);

  useEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(() => {
    let timer: number | undefined;

    const update = () => {
      window.clearInterval(timer);

      if (!document.hidden) {
        latest.current();
        timer = window.setInterval(() => latest.current(), intervalMs);
      }
    };

    update();
    document.addEventListener("visibilitychange", update);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [intervalMs]);
}
