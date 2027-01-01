"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { motion } from "motion/react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { SiteChrome } from "@/components/site/SiteChrome";
import { fadeUp } from "@/components/site/enter";
import { MarketingFooter } from "@/components/site/MarketingFooter";
import { PageTransition } from "@/components/site/PageTransition";
import { ProductCard, ProductSkeleton } from "@/components/site/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { filterProducts, originOptions, products, toneOptions, typeOptions } from "@/lib/products";

/** One filter dropdown; "all" switches it off. */
function FilterSelect({
  label,
  allLabel,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  /** Fixed width, so the row stays still when the choice changes. */
  className: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={cn("w-full rounded-2xl border-[#c5d8dc] bg-white py-3 pr-4 pl-5 focus-visible:border-[#0d5c63] focus-visible:ring-2 focus-visible:ring-[#0d5c63]/15 data-[size=default]:h-auto", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="rounded-2xl border-[#c5d8dc] bg-white text-[#101820]">
        {[["all", allLabel], ...options.map((option) => [option, option])].map(([key, text]) => (
          <SelectItem key={key} value={key!} className="rounded-xl py-2 pl-3 focus:bg-[#e7f5f4] focus:text-[#0d5c63]">
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function BuyerPage() {
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState("all");
  const [tone, setTone] = useState("all");
  const [type, setType] = useState("all");
  const [ready, setReady] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 280);
    return () => clearTimeout(timer);
  }, []);

  const filtered = useMemo(
    () => filterProducts({ query, origin, tone, type }),
    [query, origin, tone, type],
  );

  const hasFilters = query || origin !== "all" || tone !== "all" || type !== "all";

  function clearFilters() {
    startTransition(() => {
      setQuery("");
      setOrigin("all");
      setTone("all");
      setType("all");
    });
  }

  return (
    <PageTransition>
      <main className="min-h-screen text-[#101820]">
        <SiteChrome />

        <section className="relative overflow-hidden bg-[#d6b887] px-5 py-16 sm:px-6 sm:py-20 lg:px-16 lg:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,.55),transparent_55%)]" />
          <div className="relative mx-auto max-w-[1440px]">
            <motion.p className="label-eyebrow mb-6" {...fadeUp(0.05)}>
              For buyers & designers
            </motion.p>
            <motion.h1 className="max-w-3xl font-serif text-[clamp(2.75rem,10vw,5.5rem)] leading-[.92] tracking-[-.04em] md:text-7xl lg:text-8xl" {...fadeUp(0.15)}>
              Start with the
              <br />
              <i className="text-[#0d5c63]">material.</i>
            </motion.h1>
            <motion.p className="mt-6 max-w-lg text-base leading-7 text-[#5b6c74] sm:mt-8 sm:text-lg sm:leading-8" {...fadeUp(0.3)}>
              Browse {products.length} curated slabs. Search by name, filter by origin or tone, then enquire directly.
            </motion.p>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-5 py-16 sm:px-6 sm:py-20 lg:px-16 lg:py-28">
          <div className="mb-8 flex flex-col gap-5 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="label-eyebrow">Curated materials</p>
              <h2 className="mt-3 font-serif text-4xl tracking-[-.04em] sm:text-5xl">Find your starting point.</h2>
              <p className="mt-2 text-sm text-[#5b6c74]">
                Showing {filtered.length} of {products.length} materials
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#0d5c63]" />
                <Input
                  aria-label="Search materials"
                  value={query}
                  onChange={(event) => startTransition(() => setQuery(event.target.value))}
                  placeholder="Search name, origin, tone…"
                  className="h-auto rounded-2xl border-[#c5d8dc] bg-white px-10 py-3 text-sm placeholder:text-current/50 focus-visible:border-[#0d5c63] focus-visible:ring-2 focus-visible:ring-[#0d5c63]/15"
                />
              </div>

              <FilterSelect
                label="Filter by origin"
                className="sm:w-[166px]"
                allLabel="All origins"
                value={origin}
                options={originOptions}
                onChange={(value) => startTransition(() => setOrigin(value))}
              />
              <FilterSelect
                label="Filter by tone"
                className="sm:w-[176px]"
                allLabel="All tones"
                value={tone}
                options={toneOptions}
                onChange={(value) => startTransition(() => setTone(value))}
              />
              <FilterSelect
                label="Filter by type"
                className="sm:w-[132px]"
                allLabel="All types"
                value={type}
                options={typeOptions}
                onChange={(value) => startTransition(() => setType(value))}
              />

              {hasFilters ? (
                <Button
                  variant="unstyled"
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#c5d8dc] bg-[#e7f5f4] px-4 py-3 text-sm font-semibold text-[#0d5c63]"
                >
                  <X className="h-4 w-4" /> Clear
                </Button>
              ) : (
                <span className="hidden items-center gap-2 rounded-2xl border border-transparent px-4 py-3 text-sm text-[#5b6c74] lg:inline-flex">
                  <SlidersHorizontal className="h-4 w-4" /> Filters
                </span>
              )}
            </div>
          </div>

          {!ready || isPending ? (
            <ProductSkeleton count={6} />
          ) : filtered.length === 0 ? (
            <div className="surface-card border border-[#c5d8dc] bg-white px-6 py-16 text-center">
              <p className="font-serif text-3xl tracking-[-0.03em]">No slabs match those filters.</p>
              <p className="mx-auto mt-3 max-w-md text-sm text-[#5b6c74]">
                Try another search term, or clear filters to see the full collection again.
              </p>
              <Button variant="unstyled" type="button" onClick={clearFilters} className="btn-primary mt-8">
                Clear filters
              </Button>
            </div>
          ) : (
            <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 ${isPending ? "opacity-70" : ""}`}>
              {filtered.map((product, index) => (
                <ProductCard key={product.slug} product={product} index={index} />
              ))}
            </div>
          )}
        </section>

        <MarketingFooter />
      </main>
    </PageTransition>
  );
}
