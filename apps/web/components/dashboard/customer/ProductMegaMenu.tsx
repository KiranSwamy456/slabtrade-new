"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Boxes,
  Check,
  ChevronDown,
  ChevronRight,
  Droplets,
  Gem,
  ImageOff,
  Layers,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  PRODUCT_CATALOG,
  PRODUCT_CATEGORIES,
  getMaterialOptions,
  type Country,
  type ProductCategory,
} from "@/lib/catalog/slab-catalog";

/** Product → sub-product → material. Empty strings mean "any". */
export type ProductSelection = {
  productCategory: ProductCategory | "";
  product: string;
  material: string;
};

export const EMPTY_PRODUCT_SELECTION: ProductSelection = {
  productCategory: "",
  product: "",
  material: "",
};

/** Lots available at each level, for the counts shown in the menu. */
export type LotCounts = {
  category: Record<string, number>;
  product: Record<string, number>;
  /** Keyed by materialKey(product, material). */
  material: Record<string, number>;
};

export const materialKey = (product: string, material: string) =>
  `${product}::${material}`;

/** Wait this long on a hover before acting, so passing over doesn't flicker. */
const HOVER_DELAY_MS = 150;
/** Grace period after the pointer leaves, for diagonal moves. */
const CLOSE_DELAY_MS = 200;
const SEARCH_LIMIT = 12;
/** Fewer suggestions when slabs match too, so both show without scrolling. */
const SEARCH_LIMIT_WITH_SLABS = 4;
const SLAB_LIMIT = 5;
const IN_STOCK_LIMIT = 12;

const CATEGORY_ICONS: Partial<Record<ProductCategory, LucideIcon>> = {
  "Natural Stone": Gem,
  "Engineered Products": Layers,
  Sinks: Droplets,
};

const categoryIcon = (category: ProductCategory) =>
  CATEGORY_ICONS[category] ?? Boxes;

const lotsLabel = (count: number) => `${count} ${count === 1 ? "lot" : "lots"}`;

type SearchEntry = {
  level: 1 | 2 | 3;
  label: string;
  /** Where the entry sits, e.g. "Natural Stone › Granite". */
  path: string;
  selection: ProductSelection;
  count: number;
};

/** A slab lot that can be found in the search box. */
export type SearchSlab = {
  id: string;
  name: string;
  /** Shown under the name and searched too, e.g. "Granite · Polished". */
  details: string;
  price: string;
  imageUrl?: string;
  /** True when the country, port or finish filter leaves this lot out. */
  filteredOut: boolean;
};

interface ProductMegaMenuProps {
  value: ProductSelection;
  onChange: (next: ProductSelection) => void;
  /** Limits each sub-product's materials to this country, as the filter does. */
  country?: Country | "";
  counts: LotCounts;
  slabs: SearchSlab[];
  onOpenSlab: (id: string) => void;
  /** True while listings load; counts are hidden until then. */
  loading?: boolean;
}

/**
 * One bar for product, sub-product and material. Hovering a product opens
 * its sub-products and materials; one click on a material sets all three.
 * On touch screens: tap product, tap sub-product, tap material.
 */
export function ProductMegaMenu({
  value,
  onChange,
  country,
  counts,
  slabs,
  onOpenSlab,
  loading,
}: ProductMegaMenuProps) {
  const [openCategory, setOpenCategory] = useState<ProductCategory | null>(
    null,
  );
  const [activeSub, setActiveSub] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Partial<Record<ProductCategory, HTMLButtonElement>>>(
    {},
  );

  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const subTimer = useRef<number | undefined>(undefined);
  // How the last press happened, so a tap expands instead of selecting.
  const pointerType = useRef("mouse");
  const pointerDownAt = useRef(0);

  const panelId = useId();
  const resultsId = useId();

  // Built from the static catalog once per country, so hovering never waits.
  const materialsBySub = useMemo(() => {
    const map: Record<string, string[]> = {};

    for (const category of PRODUCT_CATEGORIES) {
      for (const sub of PRODUCT_CATALOG[category]) {
        map[sub] = getMaterialOptions(sub, country || undefined).sort((a, b) =>
          a.localeCompare(b),
        );
      }
    }

    return map;
  }, [country]);

  const searchIndex = useMemo(() => {
    const entries: SearchEntry[] = [];

    for (const category of PRODUCT_CATEGORIES) {
      entries.push({
        level: 1,
        label: category,
        path: "Product",
        selection: { productCategory: category, product: "", material: "" },
        count: counts.category[category] ?? 0,
      });

      for (const sub of PRODUCT_CATALOG[category]) {
        entries.push({
          level: 2,
          label: sub,
          path: category,
          selection: {
            productCategory: category,
            product: sub,
            material: "",
          },
          count: counts.product[sub] ?? 0,
        });

        for (const material of materialsBySub[sub] ?? []) {
          entries.push({
            level: 3,
            label: material,
            path: `${category} › ${sub}`,
            selection: { productCategory: category, product: sub, material },
            count: counts.material[materialKey(sub, material)] ?? 0,
          });
        }
      }
    }

    return entries;
  }, [counts, materialsBySub]);

  const suggestions = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return [];
    }

    const phrase = words.join(" ");

    return searchIndex
      .flatMap((entry) => {
        const label = entry.label.toLowerCase();
        const haystack = `${label} ${entry.path.toLowerCase()}`;

        if (!words.every((word) => haystack.includes(word))) {
          return [];
        }

        // In stock first. Then: name starts with the search, name contains it,
        // path only.
        const rank = label.startsWith(phrase)
          ? 0
          : label.includes(phrase)
            ? 1
            : 2;

        return [
          { entry, score: rank * 10 + entry.level - (entry.count ? 100 : 0) },
        ];
      })
      .sort(
        (a, b) =>
          a.score - b.score || a.entry.label.localeCompare(b.entry.label),
      )
      .slice(0, SEARCH_LIMIT)
      .map((result) => result.entry);
  }, [query, searchIndex]);

  const { matchingSlabs, hiddenSlabCount } = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return { matchingSlabs: [], hiddenSlabCount: 0 };
    }

    const phrase = words.join(" ");
    const nameRank = (slab: SearchSlab) => {
      const name = slab.name.toLowerCase();

      return name.startsWith(phrase) ? 0 : name.includes(phrase) ? 1 : 2;
    };

    const matching = slabs.filter((slab) => {
      const haystack = `${slab.name} ${slab.details}`.toLowerCase();

      return words.every((word) => haystack.includes(word));
    });
    const visible = matching.filter((slab) => !slab.filteredOut);

    return {
      matchingSlabs: visible.sort((a, b) => nameRank(a) - nameRank(b)),
      hiddenSlabCount: matching.length - visible.length,
    };
  }, [query, slabs]);

  // One list for the arrow keys: the suggestions, then the slabs.
  const results =
    matchingSlabs.length > 0
      ? suggestions.slice(0, SEARCH_LIMIT_WITH_SLABS)
      : suggestions;
  const slabResults = matchingSlabs.slice(0, SLAB_LIMIT);
  const optionCount = results.length + slabResults.length;
  const optionId = (index: number) => `${resultsId}-${index}`;

  const clearTimer = (timer: { current: number | undefined }) => {
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  };

  const clearAllTimers = () => {
    clearTimer(openTimer);
    clearTimer(closeTimer);
    clearTimer(subTimer);
  };

  // Cancel pending hover timers when the menu unmounts.
  useEffect(() => {
    const timers = [openTimer, closeTimer, subTimer];

    return () => timers.forEach((timer) => window.clearTimeout(timer.current));
  }, []);

  const defaultSubFor = (category: ProductCategory): string | null => {
    const subs = PRODUCT_CATALOG[category];

    if (value.productCategory === category && value.product) {
      return value.product;
    }

    return (
      subs.find((sub) => (materialsBySub[sub]?.length ?? 0) > 0) ??
      subs[0] ??
      null
    );
  };

  const openPanel = (category: ProductCategory) => {
    clearAllTimers();
    setOpenCategory(category);
    setActiveSub(defaultSubFor(category));
    setSearchOpen(false);
  };

  const closePanel = () => {
    clearAllTimers();
    setOpenCategory(null);
  };

  const select = (next: ProductSelection) => {
    onChange(next);
    closePanel();
    setQuery("");
    setSearchOpen(false);
  };

  const openSlab = (id: string) => {
    // The focus returns to the search box when the slab is closed, so its
    // results show again. Not on touch screens, where the keyboard would too.
    if (pointerType.current === "mouse") {
      searchRef.current?.focus();
    } else {
      searchRef.current?.blur();
    }

    setSearchOpen(false);
    onOpenSlab(id);
  };

  const focusInPanel = (selector: string) => {
    window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>(selector)?.focus({
        preventScroll: true,
      });
    }, 0);
  };

  // The tabs and the search box belong to the menu, so using them never counts
  // as clicking outside.
  const keepOpenInside = (event: Event) => {
    if (rootRef.current?.contains(event.target as Node)) {
      event.preventDefault();
    }
  };

  // ---- Product tabs -------------------------------------------------------

  const handleTabPointerEnter = (
    event: PointerEvent<HTMLButtonElement>,
    category: ProductCategory,
  ) => {
    if (event.pointerType !== "mouse") {
      return;
    }

    clearTimer(closeTimer);

    if (openCategory) {
      // Already open: switch straight away, like a menu bar.
      if (openCategory !== category) {
        openPanel(category);
      }

      return;
    }

    clearTimer(openTimer);
    openTimer.current = window.setTimeout(
      () => openPanel(category),
      HOVER_DELAY_MS,
    );
  };

  const handleTabClick = (
    event: MouseEvent<HTMLButtonElement>,
    category: ProductCategory,
  ) => {
    const byKeyboard = event.detail === 0;
    // Widened so a product added later without sub-products still works.
    const subs: readonly string[] = PRODUCT_CATALOG[category];

    if (subs.length === 0) {
      select({ productCategory: category, product: "", material: "" });
      return;
    }

    if (byKeyboard) {
      openPanel(category);
      focusInPanel("[data-rail-item]");
      return;
    }

    if (pointerType.current !== "mouse") {
      if (openCategory === category) {
        closePanel();
      } else {
        openPanel(category);
      }

      return;
    }

    // A mouse click on the product itself selects just the product.
    select({ productCategory: category, product: "", material: "" });
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    category: ProductCategory,
  ) => {
    const tabs = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>("[data-tab]") ?? [],
    );
    const index = tabs.indexOf(event.currentTarget);

    if (event.key === "ArrowRight") {
      event.preventDefault();
      tabs[(index + 1) % tabs.length]?.focus();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      tabs[(index - 1 + tabs.length) % tabs.length]?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      openPanel(category);
      focusInPanel("[data-rail-item]");
    }
  };

  // ---- Panel --------------------------------------------------------------

  const handleSubPointerEnter = (
    event: PointerEvent<HTMLButtonElement>,
    sub: string,
  ) => {
    if (event.pointerType !== "mouse") {
      return;
    }

    clearTimer(subTimer);
    subTimer.current = window.setTimeout(
      () => setActiveSub(sub),
      HOVER_DELAY_MS,
    );
  };

  const handleSubClick = (
    event: MouseEvent<HTMLButtonElement>,
    category: ProductCategory,
    sub: string,
  ) => {
    const hasMaterials = (materialsBySub[sub]?.length ?? 0) > 0;
    const isTap = event.detail !== 0 && pointerType.current !== "mouse";

    // A tap on a sub-product shows its materials first; a second tap, or a
    // sub-product without materials, completes the selection.
    if (isTap && hasMaterials && activeSub !== sub) {
      clearTimer(subTimer);
      setActiveSub(sub);
      return;
    }

    select({ productCategory: category, product: sub, material: "" });
  };

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const panel = panelRef.current;

    if (!panel) {
      return;
    }

    const rail = Array.from(
      panel.querySelectorAll<HTMLElement>("[data-rail-item]"),
    );
    const items = Array.from(
      panel.querySelectorAll<HTMLElement>("[data-material-item]"),
    );

    if (target.hasAttribute("data-rail-item")) {
      const index = rail.indexOf(target);

      if (event.key === "ArrowDown") {
        event.preventDefault();
        rail[(index + 1) % rail.length]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        rail[(index - 1 + rail.length) % rail.length]?.focus();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        items[0]?.focus();
      }
    } else if (target.hasAttribute("data-material-item")) {
      const index = items.indexOf(target);

      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        items[Math.min(index + 1, items.length - 1)]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[Math.max(index - 1, 0)]?.focus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();

        if (index <= 0) {
          panel
            .querySelector<HTMLElement>("[data-rail-item][data-active]")
            ?.focus();
        } else {
          items[index - 1]?.focus();
        }
      }
    }
  };

  // ---- Search -------------------------------------------------------------

  const highlightWithKeys = (index: number) => {
    setHighlighted(index);
    document.getElementById(optionId(index))?.scrollIntoView({
      block: "nearest",
    });
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSearchOpen(true);
      highlightWithKeys(
        Math.max(0, Math.min(highlighted + 1, optionCount - 1)),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      highlightWithKeys(Math.max(highlighted - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const result = results[highlighted];
      const slab = slabResults[highlighted - results.length];

      if (result) {
        select(result.selection);
        searchRef.current?.blur();
      } else if (slab) {
        openSlab(slab.id);
      }
    } else if (event.key === "Escape") {
      setQuery("");
      setSearchOpen(false);
    }
  };

  const openSubs = openCategory ? PRODUCT_CATALOG[openCategory] : [];
  const activeMaterials = activeSub ? (materialsBySub[activeSub] ?? []) : [];
  const inStock = activeSub
    ? activeMaterials
        .map((material) => ({
          material,
          count: counts.material[materialKey(activeSub, material)] ?? 0,
        }))
        .filter((entry) => entry.count > 0)
        .sort(
          (a, b) => b.count - a.count || a.material.localeCompare(b.material),
        )
        .slice(0, IN_STOCK_LIMIT)
    : [];

  const showCount = (count: number | undefined) =>
    !loading && count !== undefined;

  return (
    <Popover
      open={openCategory !== null}
      onOpenChange={(open) => {
        if (!open) {
          closePanel();
        }
      }}
    >
      <PopoverAnchor asChild>
        <div
          ref={rootRef}
          className="relative"
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") {
              clearTimer(closeTimer);
            }
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse" && openCategory) {
              clearTimer(closeTimer);
              closeTimer.current = window.setTimeout(
                closePanel,
                CLOSE_DELAY_MS,
              );
            }
          }}
          onPointerDownCapture={(event) => {
            pointerType.current = event.pointerType;
            pointerDownAt.current = Date.now();
          }}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <nav
              aria-label="Products"
              className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1 contain-inline-size lg:flex-1 lg:pb-0"
            >
              <Button
                variant="unstyled"
                type="button"
                data-tab
                onClick={() => select(EMPTY_PRODUCT_SELECTION)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && openCategory) {
                    closePanel();
                  }
                }}
                onKeyDown={(event) => {
                  const tabs = Array.from(
                    rootRef.current?.querySelectorAll<HTMLElement>(
                      "[data-tab]",
                    ) ?? [],
                  );

                  if (event.key === "ArrowRight") {
                    event.preventDefault();
                    tabs[1]?.focus();
                  } else if (event.key === "ArrowLeft") {
                    event.preventDefault();
                    tabs[tabs.length - 1]?.focus();
                  }
                }}
                aria-pressed={!value.productCategory}
                className={cn(
                  "flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                  !value.productCategory
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white/70 text-slate-700 ring-1 ring-slate-200/80 hover:bg-white hover:text-slate-900 hover:ring-primary/25",
                )}
              >
                <Boxes className="size-4" />
                All
              </Button>

              {PRODUCT_CATEGORIES.map((category) => {
                const Icon = categoryIcon(category);
                const selected = value.productCategory === category;
                const open = openCategory === category;
                const count = counts.category[category];

                return (
                  <Button
                    variant="unstyled"
                    key={category}
                    ref={(element) => {
                      if (element) {
                        tabRefs.current[category] = element;
                      }
                    }}
                    type="button"
                    data-tab
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    onPointerEnter={(event) =>
                      handleTabPointerEnter(event, category)
                    }
                    onPointerLeave={() => clearTimer(openTimer)}
                    onClick={(event) => handleTabClick(event, category)}
                    onKeyDown={(event) => handleTabKeyDown(event, category)}
                    className={cn(
                      "group flex h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                      selected
                        ? "bg-primary text-white shadow-sm"
                        : open
                          ? "bg-white text-primary ring-1 ring-primary/30"
                          : "bg-white/70 text-slate-700 ring-1 ring-slate-200/80 hover:bg-white hover:text-slate-900 hover:ring-primary/25",
                    )}
                  >
                    <Icon className="size-4" />
                    {category}
                    {showCount(count) && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums",
                          selected
                            ? "bg-white/20 text-white"
                            : "bg-primary/10 text-primary",
                        )}
                      >
                        {count}
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "size-3.5 opacity-60 transition-transform duration-200",
                        open && "rotate-180",
                      )}
                    />
                  </Button>
                );
              })}
            </nav>

            <Popover
              open={searchOpen && query.trim() !== ""}
              onOpenChange={setSearchOpen}
            >
              <PopoverAnchor asChild>
                <div className="relative lg:w-80 lg:shrink-0">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    ref={searchRef}
                    type="search"
                    role="combobox"
                    aria-expanded={searchOpen && optionCount > 0}
                    aria-controls={resultsId}
                    aria-activedescendant={
                      searchOpen && highlighted < optionCount
                        ? optionId(highlighted)
                        : undefined
                    }
                    aria-autocomplete="list"
                    aria-label="Search products, materials and slabs"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setHighlighted(0);
                      setSearchOpen(true);
                      closePanel();
                    }}
                    onFocus={() => {
                      if (query.trim()) {
                        setSearchOpen(true);
                      }
                    }}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Search granite, quartz, Absolute Black…"
                    className="h-10 w-full rounded-xl border-0 bg-white/85 pr-9 pl-10 text-sm text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 transition-all duration-150 outline-none placeholder:text-slate-400 hover:bg-white hover:ring-primary/25 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {query && (
                    <Button
                      variant="unstyled"
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery("");
                        setSearchOpen(false);
                        searchRef.current?.focus();
                      }}
                      className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    >
                      <X className="size-3.5" />
                    </Button>
                  )}

                  {searchOpen && query.trim() && (
                    <PopoverContent
                      id={resultsId}
                      role="listbox"
                      aria-label="Search results"
                      align="end"
                      sideOffset={8}
                      avoidCollisions={false}
                      // Typing goes on in the search box.
                      onOpenAutoFocus={(event) => event.preventDefault()}
                      onCloseAutoFocus={(event) => event.preventDefault()}
                      onInteractOutside={keepOpenInside}
                      className="z-40 block max-h-[min(36rem,max(14rem,calc(var(--radix-popover-content-available-height)-1rem)))] w-(--radix-popover-trigger-width) overflow-y-auto rounded-2xl bg-white p-1.5 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.35)] ring-slate-200 duration-150 data-[side=bottom]:slide-in-from-top-1 data-open:zoom-in-100 lg:w-[26rem]"
                    >
                      {optionCount === 0 && (
                        <p className="px-3 py-6 text-center text-sm text-slate-500">
                          Nothing matches “{query.trim()}”.
                        </p>
                      )}

                      {results.length > 0 && (
                        <div role="group" aria-label="Products and materials">
                          <SearchHeading>Products and materials</SearchHeading>
                          {results.map((result, index) => (
                            <Button
                              variant="unstyled"
                              key={`${result.level}-${result.path}-${result.label}`}
                              type="button"
                              role="option"
                              id={optionId(index)}
                              aria-selected={index === highlighted}
                              onPointerEnter={() => setHighlighted(index)}
                              onClick={() => select(result.selection)}
                              className={cn(
                                "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-150",
                                index === highlighted && "bg-primary/[0.07]",
                              )}
                            >
                              <span
                                className={cn(
                                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                  result.level === 3
                                    ? "bg-slate-100 text-slate-500"
                                    : "bg-primary/10 text-primary",
                                )}
                              >
                                {(() => {
                                  const Icon = result.selection.productCategory
                                    ? categoryIcon(
                                        result.selection.productCategory,
                                      )
                                    : Boxes;
                                  return <Icon className="size-4" />;
                                })()}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-slate-900">
                                  {result.label}
                                </span>
                                <span className="block truncate text-xs text-slate-500">
                                  {result.path}
                                </span>
                              </span>
                              {showCount(result.count) && result.count > 0 && (
                                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                  {lotsLabel(result.count)}
                                </span>
                              )}
                            </Button>
                          ))}
                        </div>
                      )}

                      {slabResults.length > 0 && (
                        <div
                          role="group"
                          aria-label="Slabs"
                          className={cn(
                            results.length > 0 &&
                              "mt-1.5 border-t border-slate-100 pt-1.5",
                          )}
                        >
                          <SearchHeading>
                            Slabs
                            <span className="font-normal tracking-normal normal-case">
                              {matchingSlabs.length > slabResults.length
                                ? `${slabResults.length} of ${matchingSlabs.length} lots`
                                : lotsLabel(matchingSlabs.length)}
                            </span>
                          </SearchHeading>
                          {slabResults.map((slab, slabIndex) => {
                            const index = results.length + slabIndex;

                            return (
                              <Button
                                variant="unstyled"
                                key={slab.id}
                                type="button"
                                role="option"
                                id={optionId(index)}
                                aria-selected={index === highlighted}
                                onPointerEnter={() => setHighlighted(index)}
                                onClick={() => openSlab(slab.id)}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-150",
                                  index === highlighted && "bg-primary/[0.07]",
                                )}
                              >
                                <SlabThumb imageUrl={slab.imageUrl} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-medium text-slate-900">
                                    {slab.name}
                                  </span>
                                  <span className="line-clamp-2 text-xs text-slate-500">
                                    {slab.details}
                                  </span>
                                </span>
                                <span className="shrink-0 text-right text-sm font-semibold text-slate-900 tabular-nums">
                                  {slab.price}
                                  <span className="block text-[11px] font-normal text-slate-500">
                                    per slab
                                  </span>
                                </span>
                              </Button>
                            );
                          })}
                        </div>
                      )}

                      {hiddenSlabCount > 0 && (
                        <p className="mt-1.5 border-t border-slate-100 px-3 pt-2.5 pb-1.5 text-xs text-slate-500">
                          {lotsLabel(hiddenSlabCount)} hidden by your Country,
                          Port or Finish filter.
                        </p>
                      )}
                    </PopoverContent>
                  )}
                </div>
              </PopoverAnchor>
            </Popover>
          </div>

          {openCategory && (
            <PopoverContent
              id={panelId}
              ref={panelRef}
              aria-label={`${openCategory} sub-products and materials`}
              align="start"
              sideOffset={8}
              avoidCollisions={false}
              // Hovering must not move the focus; the keyboard moves it itself.
              onOpenAutoFocus={(event) => event.preventDefault()}
              onCloseAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={keepOpenInside}
              onEscapeKeyDown={() => {
                const focused = document.activeElement;

                if (
                  focused !== searchRef.current &&
                  (panelRef.current?.contains(focused) ||
                    rootRef.current?.contains(focused))
                ) {
                  tabRefs.current[openCategory]?.focus();
                }
              }}
              onKeyDown={handlePanelKeyDown}
              className="z-40 block w-(--radix-popover-trigger-width) overflow-hidden rounded-2xl bg-white p-0 shadow-[0_30px_70px_-24px_rgba(15,23,42,0.35)] ring-slate-200 duration-150 data-[side=bottom]:slide-in-from-top-1 data-open:zoom-in-100"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-primary/[0.06] to-transparent px-4 py-2.5">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  {(() => {
                    const Icon = categoryIcon(openCategory);
                    return <Icon className="size-4 text-primary" />;
                  })()}
                  {openCategory}
                  {showCount(counts.category[openCategory]) && (
                    <span className="text-xs font-normal whitespace-nowrap text-slate-500">
                      {lotsLabel(counts.category[openCategory] ?? 0)}
                    </span>
                  )}
                </p>
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() =>
                    select({
                      productCategory: openCategory,
                      product: "",
                      material: "",
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                >
                  Show all
                  <span className="hidden sm:inline"> {openCategory}</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>

              {/* As tall as fits under the menu, so its end is always reachable. */}
              <div className="flex max-h-[min(70vh,28rem,max(14rem,calc(var(--radix-popover-content-available-height)-4rem)))] flex-col sm:flex-row">
                <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-100 p-2 sm:w-48 sm:flex-col lg:w-60 sm:overflow-y-auto sm:border-r sm:border-b-0">
                  {openSubs.map((sub) => {
                    const active = activeSub === sub;
                    const selected =
                      value.productCategory === openCategory &&
                      value.product === sub;
                    const materialCount = materialsBySub[sub]?.length ?? 0;

                    return (
                      <Button
                        variant="unstyled"
                        key={sub}
                        type="button"
                        data-rail-item
                        data-active={active ? "" : undefined}
                        onPointerEnter={(event) =>
                          handleSubPointerEnter(event, sub)
                        }
                        onPointerLeave={() => clearTimer(subTimer)}
                        onFocus={() => {
                          // Keyboard focus shows the materials; a press is
                          // handled by the click instead.
                          if (Date.now() - pointerDownAt.current > 500) {
                            setActiveSub(sub);
                          }
                        }}
                        onClick={(event) =>
                          handleSubClick(event, openCategory, sub)
                        }
                        className={cn(
                          "flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm whitespace-nowrap transition-colors duration-150 sm:whitespace-normal focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                          active
                            ? "bg-primary/10 font-semibold text-primary"
                            : "text-slate-700 hover:bg-slate-50",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          {selected && <Check className="size-3.5" />}
                          {sub}
                        </span>
                        <span className="flex items-center gap-1">
                          {showCount(counts.product[sub]) &&
                            (counts.product[sub] ?? 0) > 0 && (
                              <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-emerald-700 tabular-nums">
                                {counts.product[sub]}
                              </span>
                            )}
                          {materialCount > 0 && (
                            <ChevronRight
                              className={cn(
                                "hidden size-3.5 sm:block",
                                active ? "text-primary" : "text-slate-300",
                              )}
                            />
                          )}
                        </span>
                      </Button>
                    );
                  })}
                </div>

                <div className="@container min-w-0 flex-1 overflow-y-auto p-4">
                  {activeSub && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {activeSub}
                          </p>
                          <p className="text-xs text-slate-500">
                            {activeMaterials.length > 0
                              ? `${activeMaterials.length} materials${country ? ` from ${country}` : ""}`
                              : "No materials listed"}
                          </p>
                        </div>
                        <Button
                          variant="unstyled"
                          type="button"
                          data-material-item
                          onClick={() =>
                            select({
                              productCategory: openCategory,
                              product: activeSub,
                              material: "",
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors duration-150 hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
                        >
                          All {activeSub}
                          {showCount(counts.product[activeSub]) &&
                            ` · ${lotsLabel(counts.product[activeSub] ?? 0)}`}
                          <ChevronRight className="size-3.5" />
                        </Button>
                      </div>

                      {inStock.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[11px] font-semibold tracking-wider text-emerald-700 uppercase">
                            In stock now
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {inStock.map(({ material, count }) => (
                              <MaterialButton
                                key={`stock-${material}`}
                                label={material}
                                count={count}
                                selected={
                                  value.product === activeSub &&
                                  value.material === material
                                }
                                onSelect={() =>
                                  select({
                                    productCategory: openCategory,
                                    product: activeSub,
                                    material,
                                  })
                                }
                                chip
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {activeMaterials.length > 0 ? (
                        <div className="mt-4">
                          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                            All materials
                          </p>
                          <div className="mt-2 columns-1 gap-x-2 @xs:columns-2 @lg:columns-3 @3xl:columns-4">
                            {activeMaterials.map((material) => (
                              <MaterialButton
                                key={material}
                                label={material}
                                selected={
                                  value.product === activeSub &&
                                  value.material === material
                                }
                                onSelect={() =>
                                  select({
                                    productCategory: openCategory,
                                    product: activeSub,
                                    material,
                                  })
                                }
                              />
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-6 flex flex-col items-center gap-1 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                          <Layers className="size-5 text-slate-300" />
                          <p className="text-sm text-slate-600">
                            {activeSub} has no materials to pick from.
                          </p>
                          <p className="text-xs text-slate-400">
                            Choose “All {activeSub}” to see every {activeSub}{" "}
                            lot.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </PopoverContent>
          )}
        </div>
      </PopoverAnchor>
    </Popover>
  );
}

/** The title of a group in the search results. */
function SearchHeading({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center justify-between gap-2 px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
      {children}
    </p>
  );
}

function SlabThumb({ imageUrl }: { imageUrl?: string }) {
  const [broken, setBroken] = useState(false);

  return (
    <span className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
      {imageUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          className="size-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <ImageOff className="size-4" />
      )}
    </span>
  );
}

function MaterialButton({
  label,
  count,
  selected,
  onSelect,
  chip,
}: {
  label: string;
  count?: number;
  selected: boolean;
  onSelect: () => void;
  /** Rounded chip with a lot count, for the "In stock" row. */
  chip?: boolean;
}) {
  return (
    <Button
      variant="unstyled"
      type="button"
      data-material-item
      onClick={onSelect}
      className={cn(
        "transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
        chip
          ? cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1",
              selected
                ? "bg-primary text-white ring-primary"
                : "bg-emerald-50/70 text-emerald-800 ring-emerald-200 hover:bg-emerald-100",
            )
          : cn(
              "mb-0.5 flex w-full break-inside-avoid items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm",
              selected
                ? "bg-primary/10 font-semibold text-primary"
                : "text-slate-700 hover:bg-primary/5 hover:text-primary",
            ),
      )}
    >
      <span className="truncate">{label}</span>
      {chip && count !== undefined && (
        <span
          className={cn(
            "rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
            selected ? "bg-white/20" : "bg-white text-emerald-700",
          )}
        >
          {count}
        </span>
      )}
      {!chip && selected && <Check className="size-3.5 shrink-0" />}
    </Button>
  );
}

interface SelectionPathProps {
  value: ProductSelection;
  onChange: (next: ProductSelection) => void;
}

/** "Product › Sub-product › Material" with a clear button. */
export function SelectionPath({ value, onChange }: SelectionPathProps) {
  if (!value.productCategory) {
    return (
      <p className="flex h-9 items-center gap-2.5 text-sm text-slate-600">
        <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-primary/15">
          <Boxes className="size-4" />
        </span>
        <span>
          <span className="font-medium text-slate-800">All products</span>
          <span className="hidden text-slate-500 sm:inline">
            {" "}
            · pick a product above to narrow down
          </span>
        </span>
      </p>
    );
  }

  const crumbs: { label: string; selection: ProductSelection }[] = [
    {
      label: value.productCategory,
      selection: {
        productCategory: value.productCategory,
        product: "",
        material: "",
      },
    },
  ];

  if (value.product) {
    crumbs.push({
      label: value.product,
      selection: { ...value, material: "" },
    });
  }

  if (value.material) {
    crumbs.push({ label: value.material, selection: value });
  }

  return (
    <div className="flex min-h-9 min-w-0 items-center gap-1 rounded-xl bg-primary/[0.07] py-1 pr-1 pl-3 ring-1 ring-primary/15 duration-150 animate-in fade-in-0">
      <nav
        aria-label="Selected product"
        className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-0.5 text-sm sm:flex-nowrap"
      >
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;

          return (
            <span key={crumb.label} className="flex min-w-0 items-center gap-1">
              {index > 0 && (
                <ChevronRight className="size-3.5 shrink-0 text-primary/50" />
              )}
              {last ? (
                <span className="truncate font-semibold text-primary">
                  {crumb.label}
                </span>
              ) : (
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={() => onChange(crumb.selection)}
                  className="truncate text-slate-600 transition-colors hover:text-primary hover:underline"
                >
                  {crumb.label}
                </Button>
              )}
            </span>
          );
        })}
      </nav>
      <Button
        variant="unstyled"
        type="button"
        aria-label="Clear product selection"
        onClick={() => onChange(EMPTY_PRODUCT_SELECTION)}
        className="ml-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-primary/70 transition-colors hover:bg-primary/10 hover:text-primary"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}
