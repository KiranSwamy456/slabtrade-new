"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `callback` now and then every `intervalMs`. Stops while the tab is
 * hidden, and catches up as soon as it is shown or focused again.
 */
export function usePolling(callback: () => void, intervalMs: number) {
  const latest = useRef(callback);

  useEffect(() => {
    latest.current = callback;
  }, [callback]);

  useEffect(() => {
    let timer: number | undefined;
    let lastCall = -Infinity;

    const call = () => {
      lastCall = performance.now();
      latest.current();
    };

    const update = () => {
      window.clearInterval(timer);

      if (!document.hidden) {
        // Showing a tab also focuses it, which is one reason to call, not two.
        if (performance.now() - lastCall > 1000) {
          call();
        }

        timer = window.setInterval(call, intervalMs);
      }
    };

    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, [intervalMs]);
}
