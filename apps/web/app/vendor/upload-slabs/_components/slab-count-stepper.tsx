"use client";

import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SlabStack } from "./stone-visuals";

interface SlabCountStepperProps {
  id: string;
  /** Id of the visible label. */
  labelledBy: string;
  value: string;
  min: number;
  max: number;
  onChange: (value: string) => void;
  thickness: "2cm" | "3cm";
  lotsPerContainer: number;
  disabled?: boolean;
  invalid?: boolean;
}

/** − / + control for the slab count, limited to the thickness's range. */
export function SlabCountStepper({
  id,
  labelledBy,
  value,
  min,
  max,
  onChange,
  thickness,
  lotsPerContainer,
  disabled,
  invalid,
}: SlabCountStepperProps) {
  const parsed = Number(value);
  const count = value.trim() !== "" && Number.isFinite(parsed) ? parsed : 0;
  const canLower = count > min;
  const canRaise = count < max;

  const step = (change: number) => {
    // An empty count starts at the lowest allowed number.
    const next =
      count === 0 ? min : Math.min(max, Math.max(min, count + change));

    onChange(String(next));
  };

  const buttonClass =
    "flex size-8 items-center justify-center text-slate-700 transition-colors outline-hidden hover:bg-slate-50 hover:text-primary focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent pointer-coarse:size-12";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border p-2",
        invalid ? "border-rose-400 bg-rose-50/40" : "border-slate-200",
      )}
    >
      <div
        role="group"
        aria-labelledby={labelledBy}
        className="flex items-stretch divide-x divide-slate-200 rounded-lg border border-slate-300 bg-white shadow-xs"
      >
        <Button
          variant="unstyled"
          type="button"
          id={`${id}-fewer`}
          onClick={() => step(-1)}
          disabled={disabled || !canLower}
          aria-label="One slab fewer"
          className={cn(buttonClass, "rounded-l-[7px]")}
        >
          <Minus className="size-3.5" />
        </Button>

        <output
          id={id}
          aria-live="polite"
          className="flex w-14 items-baseline justify-center gap-1 self-center"
        >
          <span className="text-base font-semibold text-slate-900 tabular-nums">
            {count || "–"}
          </span>
          <span className="text-[11px] text-slate-500">
            {count === 1 ? "slab" : "slabs"}
          </span>
        </output>

        <Button
          variant="unstyled"
          type="button"
          id={`${id}-more`}
          onClick={() => step(1)}
          disabled={disabled || !canRaise}
          aria-label="One slab more"
          className={cn(buttonClass, "rounded-r-[7px]")}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <SlabStack
        count={count}
        thickness={thickness}
        className="h-11 w-20 max-[359px]:hidden"
      />

      <p className="min-w-40 flex-1 text-[13px] text-slate-700">
        {count ? (
          <>
            <strong className="font-semibold text-slate-900">
              {count * lotsPerContainer} slabs
            </strong>{" "}
            per container
            <span className="block text-xs text-slate-500">
              {count} slabs × {lotsPerContainer} lots. Every container holds{" "}
              {lotsPerContainer} lots.
            </span>
          </>
        ) : (
          <>
            Press + to start at {min}.
            <span className="block text-xs text-slate-500">
              {min}–{max} slabs per lot at this thickness. Every container holds{" "}
              {lotsPerContainer} lots.
            </span>
          </>
        )}
      </p>
    </div>
  );
}
