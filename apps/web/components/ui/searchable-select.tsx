"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SearchableSelectProps {
  /** Id of the button, so a Label can point at it. */
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  /**
   * How many results each option has. Options with results come first, most
   * first; the rest are greyed out below them and can't be picked.
   */
  counts?: Readonly<Record<string, number>>;
  /** Adds a first row that clears the choice, e.g. "All countries". */
  allLabel?: string;
  /** The number shown next to allLabel. */
  allCount?: number;
  /** Pass with onOpenChange to open or close the list from outside. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/** A dropdown with a search box, for option lists too long to scan. */
function SearchableSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  emptyText = "No results found.",
  disabled,
  className,
  counts,
  allLabel,
  allCount,
  open: openProp,
  onOpenChange,
}: SearchableSelectProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [highlighted, setHighlighted] = React.useState(0);

  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : internalOpen;

  // `rows` can be picked; `emptyOptions` have no results.
  const { rows, emptyOptions } = React.useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? options.filter((option) => option.toLowerCase().includes(needle))
      : options;
    const hasResults = (option: string) =>
      !counts || (counts[option] ?? 0) > 0 || option === value;
    const available = matching.filter(hasResults);

    if (counts) {
      available.sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
    }

    return {
      rows: [
        ...(allLabel && !needle
          ? [{ value: "", label: allLabel, count: allCount }]
          : []),
        ...available.map((option) => ({
          value: option,
          label: option,
          count: counts && (counts[option] ?? 0),
        })),
      ],
      emptyOptions: matching.filter((option) => !hasResults(option)),
    };
  }, [options, query, counts, value, allLabel, allCount]);

  const setOpen = (next: boolean) => {
    if (!isControlled) {
      setInternalOpen(next);
    }

    onOpenChange?.(next);
  };

  // The search is cleared on close, so a list opened from outside starts empty.
  const handleOpenChange = (next: boolean) => {
    if (next) {
      setHighlighted(
        Math.max(
          0,
          rows.findIndex((row) => row.value === value),
        ),
      );
    } else {
      setQuery("");
      setHighlighted(0);
    }

    setOpen(next);
  };

  const select = (option: string) => {
    onValueChange(option);
    setQuery("");
    setHighlighted(0);
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((index) => Math.min(index + 1, rows.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const row = rows[highlighted];

      if (row) {
        select(row.value);
      }
    }
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "flex h-8 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 text-sm whitespace-nowrap shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
        >
          <span className={cn("truncate", !value && "text-muted-foreground")}>
            {value || placeholder}
          </span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          className="z-50 w-(--radix-popover-trigger-width) overflow-hidden rounded-md border border-slate-200 bg-white text-slate-900 shadow-md"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 px-3">
            <SearchIcon className="size-3.5 shrink-0 text-slate-400" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setHighlighted(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              className="h-8 w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
            />
          </div>

          <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
            {rows.length === 0 && emptyOptions.length === 0 && (
              <li className="px-2 py-1.5 text-sm text-slate-500">
                {emptyText}
              </li>
            )}

            {rows.map((row, index) => (
              <li
                key={row.value}
                role="option"
                aria-selected={row.value === value}
                onMouseEnter={() => setHighlighted(index)}
                onClick={() => select(row.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm",
                  index === highlighted && "bg-slate-100",
                )}
              >
                {row.label}
                <span className="flex shrink-0 items-center gap-1.5">
                  {row.value === value && <CheckIcon className="size-4" />}
                  {row.count !== undefined && (
                    <span className="min-w-6 rounded-full bg-primary/10 px-1.5 py-0.5 text-center text-xs leading-none font-semibold text-primary tabular-nums">
                      {row.count}
                    </span>
                  )}
                </span>
              </li>
            ))}

            {emptyOptions.length > 0 && (
              <li
                role="presentation"
                className={cn(
                  "px-2 pt-2 pb-1 text-xs text-slate-500",
                  rows.length > 0 && "mt-1 border-t border-slate-100",
                )}
              >
                No matching lots
              </li>
            )}

            {emptyOptions.map((option) => (
              <li
                key={option}
                role="option"
                aria-selected={false}
                aria-disabled
                className="flex cursor-not-allowed items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm text-slate-400"
              >
                {option}
                <span className="min-w-6 text-center text-xs tabular-nums">
                  0
                </span>
              </li>
            ))}
          </ul>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export { SearchableSelect };
