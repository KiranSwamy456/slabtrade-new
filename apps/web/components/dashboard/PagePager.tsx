import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";

interface PagePagerProps {
  page: number;
  pageSize: number;
  total: number;
  /** Singular, e.g. "request". */
  noun: string;
  disabled?: boolean;
  onPage: (page: number) => void;
}

/** Count and previous/next buttons for lists the API pages. */
export function PagePager({
  page,
  pageSize,
  total,
  noun,
  disabled,
  onPage,
}: PagePagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mt-3 flex min-h-8 items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        {total} {noun}
        {total === 1 ? "" : "s"}
      </p>

      {pageCount > 1 && (
        <div className="flex items-center gap-3">
          <p className="text-xs text-slate-500" aria-live="polite">
            Page {page} of {pageCount}
          </p>
          <div className="flex gap-1.5">
            <Button
              variant="outline"
              size="icon-sm"
              className="pointer-coarse:size-11"
              aria-label="Previous page"
              onClick={() => onPage(page - 1)}
              disabled={disabled || page <= 1}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              className="pointer-coarse:size-11"
              aria-label="Next page"
              onClick={() => onPage(page + 1)}
              disabled={disabled || page >= pageCount}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
