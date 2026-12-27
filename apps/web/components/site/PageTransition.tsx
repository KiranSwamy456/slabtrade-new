import type { ReactNode } from "react";

/** Fades the page in as it opens. Plain CSS (.page-enter in globals.css), so the
 * page shows as soon as it paints instead of waiting for the scripts to load. */
export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
