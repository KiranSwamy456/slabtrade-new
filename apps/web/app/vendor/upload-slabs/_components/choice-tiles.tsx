"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, CircleAlert, Search, SearchX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { DrawnCheck, EASE } from "./shared";

export interface Choice {
  value: string;
  label: string;
  hint?: string;
  /** Picture shown in the tile, e.g. a swatch or a slab photo. */
  visual?: ReactNode;
}

/**
 * sm: one-line chip, for long lists (countries, ports, materials).
 * md: small card with the picture on the left (sub-products, finishes…);
 *     in narrow spaces, such as phones, the picture moves on top.
 * lg: card with the picture on top (products).
 */
type TileSize = "sm" | "md" | "lg";

/** Lists longer than this get a search box. */
const SEARCH_AFTER = 8;

/** Lower case without accents, so "vitoria" finds "Vitória". */
function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const FOCUS =
  "outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary";

interface ChoiceTilesProps {
  /** Names the group for screen readers. */
  label: string;
  choices: readonly Choice[];
  value: string;
  onSelect: (value: string) => void;
  size?: TileSize;
  /** Grid columns. */
  className?: string;
  /** Size and shape of the picture box, e.g. a round swatch. */
  visualClassName?: string;
  disabled?: boolean;
  /** Plural noun for the search box and messages, e.g. "materials". */
  noun?: string;
  /** How many tiles to show before "Show more". */
  pageSize?: number;
  /** Look of the search box, to match the form's other inputs. */
  inputClassName?: string;
}

/** Pick one value from a grid of tiles. */
export function ChoiceTiles({
  label,
  choices,
  value,
  onSelect,
  size = "md",
  className,
  visualClassName,
  disabled,
  noun = "options",
  pageSize = 24,
  inputClassName,
}: ChoiceTilesProps) {
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(pageSize);
  const searchable = choices.length > SEARCH_AFTER;
  const searching = query.trim() !== "";

  const matches = useMemo(() => {
    const needle = normalise(query.trim());
    const found = needle
      ? choices.filter((choice) => normalise(choice.label).includes(needle))
      : choices;

    // Keep the current pick first, so it's never hidden behind "Show more".
    const picked = needle ? undefined : found.find((c) => c.value === value);

    return picked ? [picked, ...found.filter((c) => c !== picked)] : found;
  }, [choices, query, value]);

  const shown = matches.slice(0, limit);
  const hidden = matches.length - shown.length;

  return (
    <div className="space-y-2.5">
      {searchable && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-3.5 -translate-y-1/2 text-slate-500" />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(pageSize);
            }}
            placeholder={`Search ${choices.length} ${noun}`}
            aria-label={`Search ${noun}`}
            disabled={disabled}
            className={cn(inputClassName, "pl-8")}
          />
          <p aria-live="polite" className="sr-only">
            {searching ? `${matches.length} ${noun} match` : ""}
          </p>
        </div>
      )}

      {shown.length > 0 ? (
        <div
          role="group"
          aria-label={label}
          className={cn("grid gap-2", className)}
        >
          {shown.map((choice, index) => {
            const selected = choice.value === value;

            return (
              <motion.button
                key={choice.value}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onSelect(choice.value)}
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.2,
                  ease: EASE,
                  delay: reduceMotion ? 0 : Math.min(index, 12) * 0.02,
                }}
                className={cn(
                  "group relative flex rounded-lg border text-left transition-[translate,border-color,background-color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:opacity-60",
                  FOCUS,
                  selected
                    ? "-translate-y-px border-primary bg-primary/[0.04] shadow-[0_0_0_1px_var(--color-primary),0_4px_12px_-6px_rgba(13,92,99,0.35)]"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50",
                  size === "sm" &&
                    "min-h-9 items-center gap-2 px-2 py-1.5 pointer-coarse:min-h-12 @lg:px-2.5",
                  size === "md" &&
                    "flex-col gap-1.5 p-1.5 pb-2 @lg:min-h-12 @lg:flex-row @lg:items-center @lg:gap-2.5 @lg:py-1.5 @lg:pr-7 @lg:pl-1.5 @lg:pointer-coarse:min-h-14",
                  size === "lg" && "flex-col gap-2 p-1.5 pb-2.5",
                )}
              >
                {choice.visual && (
                  <span
                    className={cn(
                      "flex shrink-0 overflow-hidden ring-1 ring-black/5",
                      size === "sm" && "size-6 rounded",
                      size === "md" &&
                        "h-10 w-full rounded-md @lg:h-9 @lg:w-12",
                      size === "lg" && "h-14 w-full rounded-md",
                      visualClassName,
                    )}
                  >
                    {choice.visual}
                  </span>
                )}

                <span
                  className={cn(
                    "min-w-0 flex-1",
                    size === "sm" && "@lg:flex @lg:items-baseline @lg:gap-2",
                    size === "md" && "px-1 pr-5 @lg:px-0 @lg:pr-0",
                    size === "lg" && "px-1 pr-6",
                  )}
                >
                  <span
                    className={cn(
                      // Long one-word names wrap instead of running off the tile.
                      "block text-[13px] leading-snug font-medium break-words hyphens-auto text-slate-900",
                      size === "sm" && "line-clamp-2 @lg:min-w-0 @lg:flex-1",
                    )}
                  >
                    {choice.label}
                  </span>
                  {choice.hint && (
                    <span
                      className={cn(
                        "text-xs text-slate-500",
                        size === "sm" ? "block @lg:shrink-0" : "mt-0.5 block",
                        size === "lg" && "line-clamp-1",
                      )}
                    >
                      {choice.hint}
                    </span>
                  )}
                </span>

                {selected && (
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-white",
                      size !== "sm" && "absolute top-1.5 right-1.5",
                      size === "md" && "ring-2 ring-white @lg:ring-0",
                      size === "lg" && "top-2.5 right-2.5 ring-2 ring-white",
                    )}
                  >
                    <DrawnCheck className="size-2.5" />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-slate-300 px-4 py-4 text-center">
          <SearchX className="size-4 text-slate-500" />
          <p className="text-[13px] text-slate-600">
            {searching
              ? `No ${noun} match “${query.trim()}”.`
              : `No ${noun} to choose from.`}
          </p>
          {searching && (
            <Button
              variant="unstyled"
              type="button"
              onClick={() => setQuery("")}
              className={cn(
                "rounded-md px-2 text-[13px] font-semibold text-primary hover:underline pointer-coarse:min-h-12",
                FOCUS,
              )}
            >
              Clear search
            </Button>
          )}
        </div>
      )}

      {hidden > 0 && (
        <Button
          variant="unstyled"
          type="button"
          onClick={() => setLimit((current) => current + pageSize * 2)}
          className={cn(
            "flex min-h-9 w-full items-center justify-center gap-1 rounded-lg border border-slate-200 text-[13px] font-semibold text-primary transition-colors hover:bg-slate-50 pointer-coarse:min-h-12",
            FOCUS,
          )}
        >
          Show more
          <span className="font-normal text-slate-500">({hidden} more)</span>
        </Button>
      )}
    </div>
  );
}

interface FieldGroupProps {
  /** Base id; the row button gets `${id}-toggle`. */
  id: string;
  label: string;
  required?: boolean;
  /** The current pick, shown while the row is closed. */
  value?: string;
  /** Picture beside the pick, e.g. the material photo. */
  thumb?: ReactNode;
  /** Shown when nothing is picked yet. */
  placeholder?: string;
  /** Set when the row can't be used yet, e.g. "Pick a country first". */
  unavailable?: string;
  expanded: boolean;
  onToggle: (expanded: boolean) => void;
  error?: string;
  children: ReactNode;
}

/** One choice in a step: a slim row that opens to show its tiles. */
export function FieldGroup({
  id,
  label,
  required,
  value,
  thumb,
  placeholder = "Not picked yet",
  unavailable,
  expanded,
  onToggle,
  error,
  children,
}: FieldGroupProps) {
  const reduceMotion = useReducedMotion();
  const open = expanded && !unavailable;

  return (
    <div>
      <Button
        variant="unstyled"
        type="button"
        id={`${id}-toggle`}
        aria-expanded={unavailable ? undefined : open}
        aria-controls={unavailable ? undefined : `${id}-panel`}
        disabled={!!unavailable}
        onClick={() => onToggle(!open)}
        className="flex min-h-11 w-full pointer-coarse:min-h-12 items-center gap-3 px-3 py-2 text-left transition-colors outline-hidden enabled:hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-default"
      >
        <span className="min-w-0 flex-1 @lg:flex @lg:items-center @lg:gap-3">
          <span className="block text-xs text-slate-500 @lg:w-32 @lg:shrink-0 @lg:text-[13px]">
            {label}
            {required && (
              <span className="text-rose-600" aria-hidden>
                {" "}
                *
              </span>
            )}
            {required && <span className="sr-only"> (required)</span>}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            {thumb && (
              <span className="flex size-5 shrink-0 overflow-hidden rounded ring-1 ring-black/10">
                {thumb}
              </span>
            )}
            <span
              className={cn(
                "truncate text-[13px] @lg:text-sm",
                value ? "font-medium text-slate-900" : "text-slate-500",
              )}
            >
              {unavailable ?? (value || placeholder)}
            </span>
          </span>
        </span>

        {!unavailable && (
          <span className="flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-primary">
            {!open && (value ? "Change" : "Choose")}
            <ChevronDown
              aria-hidden
              className={cn(
                "size-4 transition-transform duration-200",
                open && "rotate-180",
              )}
            />
          </span>
        )}
      </Button>

      {error && (
        <p className="flex items-center gap-1.5 px-3 pb-2 text-xs text-rose-600">
          <CircleAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="panel"
            id={`${id}-panel`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="px-2 pt-1 pb-3 @lg:px-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
