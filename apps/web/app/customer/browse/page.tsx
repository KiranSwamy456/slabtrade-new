"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Anchor,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  ImageOff,
  Images,
  Minus,
  Package,
  Plus,
  Ruler,
  SearchX,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

/* eslint-disable @next/next/no-img-element -- images are served from the API's /uploads path, not next/image's domains */

import { useAuthGuard } from "@/lib/auth/auth-guard";
import { authStorage } from "@/lib/auth/auth-storage";
import { useCart } from "@/lib/cart/cart-context";
import {
  slabService,
  getSlabImageUrl,
  type MarketplaceSlabListing,
} from "@/services/slab.service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import {
  ProductMegaMenu,
  SelectionPath,
  materialKey,
  type LotCounts,
  type ProductSelection,
  type SearchSlab,
} from "@/components/dashboard/customer/ProductMegaMenu";
import {
  COUNTRIES,
  COUNTRY_PORTS,
  PRODUCT_CATALOG,
  PRODUCT_CATEGORIES,
  type Country,
  type ProductCategory,
  FINISHES,
  type Finish,
} from "@/lib/catalog/slab-catalog";

type BrowseFilters = {
  country: Country | "";
  portOfLoading: string;
  productCategory: ProductCategory | "";
  product: string;
  material: string;
  finish: Finish | "";
};

const EMPTY_FILTERS: BrowseFilters = {
  country: "",
  portOfLoading: "",
  productCategory: "",
  product: "",
  material: "",
  finish: "",
};

const LAST_FILTERS_KEY = "slabtrade_browse_filters";

/** The last filters are remembered per customer, like the cart. */
function lastFiltersKey(): string | null {
  const user = authStorage.getUser();

  return user ? `${LAST_FILTERS_KEY}:${user.id}` : null;
}

const isOneOf = (value: string, allowed: readonly string[]) =>
  allowed.includes(value);

/** Keeps only values the catalog knows, so old saved filters are safe. */
function cleanFilters(
  raw: Partial<Record<keyof BrowseFilters, unknown>>,
): BrowseFilters {
  const text = (value: unknown) =>
    typeof value === "string" ? value.slice(0, 120) : "";

  const productCategory = isOneOf(text(raw.productCategory), PRODUCT_CATEGORIES)
    ? (text(raw.productCategory) as ProductCategory)
    : "";
  const product =
    productCategory &&
    isOneOf(text(raw.product), PRODUCT_CATALOG[productCategory])
      ? text(raw.product)
      : "";
  const country = isOneOf(text(raw.country), COUNTRIES)
    ? (text(raw.country) as Country)
    : "";

  return {
    productCategory,
    product,
    material: product ? text(raw.material) : "",
    country,
    portOfLoading:
      country && isOneOf(text(raw.portOfLoading), COUNTRY_PORTS[country])
        ? text(raw.portOfLoading)
        : "",
    finish: isOneOf(text(raw.finish), FINISHES)
      ? (text(raw.finish) as Finish)
      : "",
  };
}

const matchesFilters = (
  listing: MarketplaceSlabListing,
  filters: BrowseFilters,
) =>
  (!filters.country || listing.country === filters.country) &&
  (!filters.portOfLoading || listing.portOfLoading === filters.portOfLoading) &&
  (!filters.productCategory ||
    listing.productCategory === filters.productCategory) &&
  (!filters.product || listing.product === filters.product) &&
  (!filters.material || listing.materialName === filters.material) &&
  (!filters.finish || listing.finish === filters.finish);

/** Lots per option of one dropdown, and the total when it is set to "All". */
function countLots(
  listings: MarketplaceSlabListing[],
  filters: BrowseFilters,
  optionOf: (listing: MarketplaceSlabListing) => string | null | undefined,
) {
  const counts: Record<string, number> = {};
  let total = 0;

  for (const listing of listings) {
    if (!matchesFilters(listing, filters)) {
      continue;
    }

    const option = optionOf(listing);
    total += 1;

    if (option) {
      counts[option] = (counts[option] ?? 0) + 1;
    }
  }

  return { counts, total };
}

/**
 * A lot's option in the Material dropdown. Some names, like "Black", exist in
 * more than one sub-product, so until one is picked it is part of the option.
 */
const materialOption = (listing: MarketplaceSlabListing, product: string) => {
  if (!listing.product) {
    return "";
  }

  return product
    ? listing.materialName
    : `${listing.materialName} · ${listing.product}`;
};

const ALL_PORTS: readonly string[] = Object.values(COUNTRY_PORTS).flat();

/** Every port belongs to one country, so a port is enough to know it. */
const countryOfPort = (port: string): Country | "" =>
  COUNTRIES.find((country) => isOneOf(port, COUNTRY_PORTS[country])) ?? "";

const ALL_PRODUCTS: readonly string[] = Object.values(PRODUCT_CATALOG).flat();

/** Every sub-product belongs to one product, as ports do to countries. */
const categoryOfProduct = (product: string): ProductCategory | "" =>
  PRODUCT_CATEGORIES.find((category) =>
    isOneOf(product, PRODUCT_CATALOG[category]),
  ) ?? "";

const COLOR_BADGE_STYLES: Record<
  MarketplaceSlabListing["colorCategory"],
  string
> = {
  Dark: "bg-slate-900/5 text-slate-700",
  Light: "bg-amber-50 text-amber-700",
  White: "bg-blue-50 text-blue-700",
};

const range = (min: number, max: number) =>
  min === max ? `${min}` : `${min}–${max}`;

function sizeLabel(listing: MarketplaceSlabListing): string {
  return `${range(listing.lengthMin, listing.lengthMax)} × ${range(
    listing.widthMin,
    listing.widthMax,
  )} in`;
}

/** Area of one slab face in square feet, from inch dimensions. */
function areaLabel(listing: MarketplaceSlabListing): string {
  const min = (listing.lengthMin * listing.widthMin) / 144;
  const max = (listing.lengthMax * listing.widthMax) / 144;

  return min.toFixed(1) === max.toFixed(1)
    ? `${min.toFixed(1)} sq ft`
    : `${min.toFixed(1)}–${max.toFixed(1)} sq ft`;
}

const productPath = (listing: MarketplaceSlabListing) =>
  [listing.productCategory, listing.product].filter(Boolean).join(" › ");

const formatPrice = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function ListingCardSkeleton() {
  return (
    <Card className="w-full gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ring-0">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-full rounded-full" />
      </div>
    </Card>
  );
}

const ZOOM_PANEL_SIZE = 340;
const ZOOM_PANEL_GAP = 16;
const ZOOM_LEVEL = 2.2;

function ZoomPreview({
  imageUrl,
  x,
  y,
  cursorX,
  cursorY,
}: {
  imageUrl: string;
  x: number;
  y: number;
  cursorX: number;
  cursorY: number;
}) {
  if (typeof document === "undefined") {
    return null;
  }

  let left = cursorX + ZOOM_PANEL_GAP;

  if (left + ZOOM_PANEL_SIZE > window.innerWidth) {
    left = cursorX - ZOOM_PANEL_SIZE - ZOOM_PANEL_GAP;
  }

  left = Math.max(8, left);

  const top = Math.min(
    Math.max(8, cursorY - ZOOM_PANEL_SIZE / 2),
    window.innerHeight - ZOOM_PANEL_SIZE - 8,
  );

  return createPortal(
    <div
      aria-hidden
      className="pointer-events-none fixed z-50 hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:block"
      style={{ left, top, width: ZOOM_PANEL_SIZE, height: ZOOM_PANEL_SIZE }}
    >
      <div
        className="size-full"
        style={{
          backgroundImage: `url(${imageUrl})`,
          backgroundRepeat: "no-repeat",
          backgroundSize: `${ZOOM_LEVEL * 100}% ${ZOOM_LEVEL * 100}%`,
          backgroundPosition: `${x}% ${y}%`,
        }}
      />
    </div>,
    document.body,
  );
}

/**
 * Add to cart, or, once added, a quantity stepper and a shortcut to the cart
 * (like Amazon/Flipkart). Removing the last one offers an Undo.
 */
function CartControls({
  listing,
  large,
}: {
  listing: MarketplaceSlabListing;
  large?: boolean;
}) {
  const cart = useCart();
  const router = useRouter();
  const cartItem = cart.items.find((item) => item.slabListingId === listing.id);
  const height = large ? "h-10" : "h-8";

  if (!cartItem) {
    return (
      <Button
        type="button"
        className={cn(
          "w-full rounded-full text-xs",
          height,
          large && "text-sm",
        )}
        onClick={() => {
          cart.addItem(listing, 1);
          toast.success("Added to cart", {
            description: listing.materialName,
            action: {
              label: "View cart",
              onClick: () => router.push("/customer/cart"),
            },
          });
        }}
      >
        <ShoppingCart className="size-3.5" />
        Add to cart
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <div
        className={cn(
          "flex items-center rounded-full bg-primary text-primary-foreground shadow-sm",
          height,
        )}
      >
        <Button
          variant="unstyled"
          type="button"
          aria-label={
            cartItem.quantity === 1 ? "Remove from cart" : "Decrease quantity"
          }
          onClick={() => {
            if (cartItem.quantity > 1) {
              cart.updateQuantity(listing.id, cartItem.quantity - 1);
              return;
            }

            cart.removeItem(listing.id);
            toast.success("Item removed from cart", {
              description: listing.materialName,
              action: {
                label: "Undo",
                onClick: () => cart.addItem(listing, 1),
              },
            });
          }}
          className={cn(
            "flex h-full items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none",
            large ? "w-10" : "w-8",
          )}
        >
          {cartItem.quantity === 1 ? (
            <Trash2 className="size-3.5" />
          ) : (
            <Minus className="size-3.5" />
          )}
        </Button>
        <span
          aria-live="polite"
          className="min-w-6 text-center text-xs font-semibold tabular-nums"
        >
          {cartItem.quantity}
        </span>
        <Button
          variant="unstyled"
          type="button"
          aria-label="Increase quantity"
          onClick={() => cart.updateQuantity(listing.id, cartItem.quantity + 1)}
          className={cn(
            "flex h-full items-center justify-center rounded-full transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none",
            large ? "w-10" : "w-8",
          )}
        >
          <Plus className="size-3.5" />
        </Button>
      </div>

      <Link
        href="/customer/cart"
        className={cn(
          "flex flex-1 items-center justify-center gap-1 rounded-full bg-primary/10 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
          height,
          large && "text-sm",
        )}
      >
        Go to cart
        <ArrowRight className="size-3.5" />
      </Link>
    </div>
  );
}

function SlabTags({ listing }: { listing: MarketplaceSlabListing }) {
  return (
    <div className="flex flex-wrap gap-1">
      <Badge
        variant="outline"
        className={cn("text-[10px]", COLOR_BADGE_STYLES[listing.colorCategory])}
      >
        {listing.colorCategory}
      </Badge>
      <Badge variant="outline" className="text-[10px] text-slate-600">
        {listing.veinPattern} vein
      </Badge>
      {listing.finish && (
        <Badge variant="outline" className="text-[10px] text-slate-600">
          {listing.finish}
        </Badge>
      )}
    </div>
  );
}

function ListingCard({
  listing,
  onQuickView,
}: {
  listing: MarketplaceSlabListing;
  onQuickView: () => void;
}) {
  const cart = useCart();
  const inCart = cart.items.some((item) => item.slabListingId === listing.id);
  const [broken, setBroken] = useState(false);
  const [zoom, setZoom] = useState<{
    x: number;
    y: number;
    cursorX: number;
    cursorY: number;
  } | null>(null);

  const image = listing.images[0];
  const showFallback = !image || broken;
  const imageUrl = image ? getSlabImageUrl(image) : undefined;

  const handleMouseMove = (event: MouseEvent<HTMLImageElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();

    setZoom({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
      cursorX: event.clientX,
      cursorY: event.clientY,
    });
  };

  return (
    <Card className="group w-full gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ring-0 transition-shadow duration-200 hover:shadow-[0_22px_45px_-22px_rgba(13,92,99,0.4)]">
      <Button
        variant="unstyled"
        type="button"
        onClick={onQuickView}
        aria-label={`Quick view: ${listing.materialName}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        {showFallback ? (
          <span className="flex size-full flex-col items-center justify-center gap-1 text-slate-300">
            <ImageOff className="size-6" />
            <span className="text-xs font-medium text-slate-400">
              {image ? "Photo unavailable" : "No photos yet"}
            </span>
          </span>
        ) : (
          <img
            src={imageUrl}
            alt={listing.materialName}
            className="size-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={() => setBroken(true)}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoom(null)}
          />
        )}

        {inCart && (
          <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm">
            <Check className="size-3" />
            In cart
          </span>
        )}

        {listing.images.length > 1 && (
          <span className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-slate-900/60 px-2 py-0.5 text-[10px] font-medium text-white">
            <Images className="size-3" />
            {listing.images.length}
          </span>
        )}

        <span className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm transition-opacity duration-150 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <Eye className="size-3.5" />
          Quick view
        </span>
      </Button>

      {zoom && imageUrl && !showFallback && (
        <ZoomPreview
          imageUrl={imageUrl}
          x={zoom.x}
          y={zoom.y}
          cursorX={zoom.cursorX}
          cursorY={zoom.cursorY}
        />
      )}

      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="min-w-0">
          <Button
            variant="unstyled"
            type="button"
            tabIndex={-1}
            onClick={onQuickView}
            className="block max-w-full truncate text-left text-sm font-semibold text-slate-900 transition-colors hover:text-primary"
          >
            {listing.materialName}
          </Button>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {[listing.product || listing.productCategory, listing.vendorName]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <dl className="grid gap-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Ruler className="size-3.5 shrink-0 text-slate-400" />
            <dt className="sr-only">Size</dt>
            <dd className="truncate">
              {sizeLabel(listing)} · {listing.thickness}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Anchor className="size-3.5 shrink-0 text-slate-400" />
            <dt className="sr-only">Ships from</dt>
            <dd className="truncate">
              {[listing.portOfLoading, listing.country]
                .filter(Boolean)
                .join(", ")}
            </dd>
          </div>
        </dl>

        <div className="mt-auto space-y-2 border-t border-slate-100 pt-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-base font-bold text-slate-900">
              {formatPrice(listing.unitPrice)}
              <span className="ml-1 text-xs font-normal text-slate-500">
                / slab
              </span>
            </p>
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-700">
              <Package className="size-3.5" />
              {listing.slabsPerLot} per lot
            </span>
          </div>

          <CartControls listing={listing} />
        </div>
      </div>
    </Card>
  );
}

/** Side panel with every photo and detail, so buyers needn't leave the list. */
function QuickView({ listing }: { listing: MarketplaceSlabListing }) {
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState<Record<number, boolean>>({});

  const total = listing.images.length;
  const current = listing.images[index];
  const path = productPath(listing);

  const goTo = (next: number) => setIndex((next + total) % total);

  const handleGalleryKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (total < 2) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(index - 1);
    }
  };

  const details: { label: string; value: string }[] = [
    { label: "Product", value: path || "—" },
    { label: "Slab size", value: sizeLabel(listing) },
    { label: "Area per slab", value: areaLabel(listing) },
    { label: "Thickness", value: listing.thickness },
    { label: "Slabs per lot", value: String(listing.slabsPerLot) },
    { label: "Finish", value: listing.finish ?? "—" },
    {
      label: "Ships from",
      value:
        [listing.portOfLoading, listing.country].filter(Boolean).join(", ") ||
        "—",
    },
    { label: "Vendor", value: listing.vendorName },
  ];

  return (
    <>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={`${listing.materialName} photos`}
        tabIndex={total > 1 ? 0 : -1}
        onKeyDown={handleGalleryKeyDown}
        className="relative aspect-[4/3] w-full shrink-0 bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:outline-none focus-visible:ring-inset"
      >
        {!current || broken[index] ? (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 text-slate-300">
            <ImageOff className="size-8" />
            <span className="text-sm font-medium text-slate-400">
              {current ? "Photo unavailable" : "No photos yet"}
            </span>
          </div>
        ) : (
          <img
            src={getSlabImageUrl(current)}
            alt={`${listing.materialName}, photo ${index + 1} of ${total}`}
            className="size-full object-cover"
            onError={() =>
              setBroken((previous) => ({ ...previous, [index]: true }))
            }
          />
        )}

        {total > 1 && (
          <>
            <Button
              variant="unstyled"
              type="button"
              aria-label="Previous photo"
              onClick={() => goTo(index - 1)}
              className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md transition-colors hover:bg-white"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="unstyled"
              type="button"
              aria-label="Next photo"
              onClick={() => goTo(index + 1)}
              className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md transition-colors hover:bg-white"
            >
              <ChevronRight className="size-4" />
            </Button>
            <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/60 px-2 py-0.5 text-xs font-medium text-white">
              {index + 1} / {total}
            </span>
          </>
        )}

        <SheetClose asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Close quick view"
            className="absolute top-3 right-3 rounded-full bg-white/90 shadow-md hover:bg-white"
          >
            <X className="size-4" />
          </Button>
        </SheetClose>
      </div>

      {total > 1 && (
        <div className="flex shrink-0 gap-2 overflow-x-auto px-5 pt-3">
          {listing.images.map((photo, photoIndex) => (
            <Button
              variant="unstyled"
              key={photo}
              type="button"
              aria-label={`Show photo ${photoIndex + 1}`}
              aria-current={photoIndex === index}
              onClick={() => setIndex(photoIndex)}
              className={cn(
                "size-14 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-2 transition-all",
                photoIndex === index
                  ? "ring-primary"
                  : "opacity-70 ring-transparent hover:opacity-100",
              )}
            >
              {!broken[photoIndex] && (
                <img
                  src={getSlabImageUrl(photo)}
                  alt=""
                  className="size-full object-cover"
                  onError={() =>
                    setBroken((previous) => ({
                      ...previous,
                      [photoIndex]: true,
                    }))
                  }
                />
              )}
            </Button>
          ))}
        </div>
      )}

      <div className="flex-1 space-y-5 p-5">
        <SheetHeader className="gap-1 p-0">
          <SheetTitle className="pr-6 text-lg font-bold text-slate-900">
            {listing.materialName}
          </SheetTitle>
          <SheetDescription>
            {[path, listing.vendorName].filter(Boolean).join(" · ")}
          </SheetDescription>
        </SheetHeader>

        <div className="flex items-end justify-between gap-3 rounded-2xl bg-[linear-gradient(135deg,#e2f0ed_0%,#f6fbfa_100%)] px-4 py-3 ring-1 ring-primary/10">
          <p className="text-2xl font-bold text-slate-900">
            {formatPrice(listing.unitPrice)}
            <span className="ml-1 text-sm font-normal text-slate-500">
              / slab
            </span>
          </p>
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
            <Package className="size-4" />
            {listing.slabsPerLot} slabs per lot
          </span>
        </div>

        <SlabTags listing={listing} />

        <dl className="divide-y divide-slate-100 rounded-2xl ring-1 ring-slate-200">
          {details.map((detail) => (
            <div
              key={detail.label}
              className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
            >
              <dt className="text-slate-500">{detail.label}</dt>
              <dd className="text-right font-medium text-slate-900">
                {detail.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <SheetFooter className="sticky bottom-0 mt-0 border-t border-slate-100 bg-white p-4">
        <CartControls listing={listing} large />
      </SheetFooter>
    </>
  );
}

const FILTER_TRIGGER_CLASS =
  "h-9 w-full rounded-lg border-transparent bg-white/85 pr-2.5 text-[13px] sm:h-8 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-1 ring-slate-200/80 transition-colors duration-150 hover:bg-white hover:ring-primary/25 data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-primary/40 min-[1400px]:w-54";

/** A filter in use: stands out, and its text stops before the ×. */
const FILTER_ACTIVE_CLASS =
  "bg-white font-medium ring-primary/40 [&>span]:mr-6";

type LotTotals = ReturnType<typeof countLots>;

/**
 * A compact filter dropdown with its label shown inside the left edge. The
 * label also gives the dropdown its accessible name ("Country", not "All").
 * A chosen filter gets a × to clear it, kept outside the label so it isn't
 * read as part of that name.
 */
function FilterDropdown({
  label,
  plural,
  value,
  options,
  lots,
  onChange,
  className,
}: {
  label: string;
  /** For "All countries" and "Search countries...". */
  plural: string;
  value: string;
  options: readonly string[];
  /** Left out while the lots load. */
  lots?: LotTotals;
  /** Called with "" when the filter is cleared. */
  onChange: (value: string) => void;
  /** Left padding that makes room for the label. */
  className: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div ref={ref} className="relative">
      <Label className="relative block font-normal select-auto">
        <span className="pointer-events-none absolute top-1/2 left-2.5 z-10 -translate-y-1/2 text-[11px] font-medium text-slate-400">
          {label}
        </span>
        <SearchableSelect
          value={value}
          onValueChange={onChange}
          options={options}
          counts={lots?.counts}
          allLabel={`All ${plural}`}
          allCount={lots?.total}
          placeholder="All"
          searchPlaceholder={`Search ${plural}...`}
          className={cn(
            FILTER_TRIGGER_CLASS,
            className,
            value && FILTER_ACTIVE_CLASS,
          )}
        />
      </Label>
      {value && (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Clear ${label.toLowerCase()} filter`}
          className="absolute top-1/2 right-7 -translate-y-1/2 rounded-full text-slate-500 hover:text-slate-900"
          onClick={() => {
            onChange("");
            // The × goes away, so the focus moves to the dropdown.
            ref.current
              ?.querySelector<HTMLElement>("[role=combobox]")
              ?.focus({ preventScroll: true });
          }}
        >
          <X className="size-3.5" />
        </Button>
      )}
    </div>
  );
}

export default function BrowseSlabsPage() {
  const { user } = useAuthGuard({ allowedRoles: ["customer"] });
  const cart = useCart();

  const [listings, setListings] = useState<MarketplaceSlabListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BrowseFilters>(EMPTY_FILTERS);
  // False until the URL or saved filters are read, so they aren't overwritten.
  const [filtersReady, setFiltersReady] = useState(false);

  // The quick view keeps its last slab while it slides closed.
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  // What had the focus when the quick view opened: a card or the search box.
  const quickViewOpener = useRef<HTMLElement | null>(null);

  const hasFilters = Object.values(filters).some(Boolean);
  const showProductDropdowns = !!(
    filters.country ||
    filters.portOfLoading ||
    filters.finish
  );

  const filteredListings = useMemo(
    () => listings.filter((listing) => matchesFilters(listing, filters)),
    [listings, filters],
  );

  const productSelection: ProductSelection = {
    productCategory: filters.productCategory,
    product: filters.product,
    material: filters.material,
  };

  const handleProductSelection = (selection: ProductSelection) =>
    setFilters((previous) => ({ ...previous, ...selection }));

  // Picking a step clears the steps below it, even when it was already picked,
  // so the slabs always match the number next to the option.
  const setCountry = (country: Country | "") =>
    setFilters((previous) => ({ ...previous, country, portOfLoading: "" }));

  const setPort = (port: string) =>
    setFilters((previous) => ({
      ...previous,
      country: port ? countryOfPort(port) : previous.country,
      portOfLoading: port,
    }));

  const setFinish = (finish: Finish | "") =>
    setFilters((previous) => ({ ...previous, finish }));

  const setCategory = (productCategory: ProductCategory | "") =>
    handleProductSelection({ productCategory, product: "", material: "" });

  const setProduct = (product: string) =>
    handleProductSelection({
      productCategory: product
        ? categoryOfProduct(product)
        : filters.productCategory,
      product,
      material: "",
    });

  // Each dropdown counts the lots that match all the *other* filters, so the
  // number next to an option is how many slabs picking it will show.
  const dropdownLots = useMemo(() => {
    if (loading) {
      return undefined;
    }

    return {
      // Picking a country clears the port, so the port is left out here too.
      country: countLots(
        listings,
        { ...filters, country: "", portOfLoading: "" },
        (listing) => listing.country,
      ),
      port: countLots(
        listings,
        { ...filters, portOfLoading: "" },
        (listing) => listing.portOfLoading,
      ),
      finish: countLots(
        listings,
        { ...filters, finish: "" },
        (listing) => listing.finish,
      ),
      // The same goes for a product and the steps below it.
      category: countLots(
        listings,
        { ...filters, productCategory: "", product: "", material: "" },
        (listing) => listing.productCategory,
      ),
      product: countLots(
        listings,
        { ...filters, product: "", material: "" },
        (listing) => listing.product,
      ),
      material: countLots(listings, { ...filters, material: "" }, (listing) =>
        materialOption(listing, filters.product),
      ),
    };
  }, [listings, filters, loading]);

  // With no country picked, only ports that have lots: all 53 is too many.
  const portOptions = filters.country
    ? COUNTRY_PORTS[filters.country]
    : dropdownLots
      ? ALL_PORTS.filter((port) => dropdownLots.port.counts[port])
      : ALL_PORTS;

  // The catalog has hundreds of materials, so only those that have lots.
  const materialOptions = [
    ...new Set([
      ...Object.keys(dropdownLots?.material.counts ?? {}),
      ...(filters.material ? [filters.material] : []),
    ]),
  ].sort((a, b) => a.localeCompare(b));

  const setMaterial = (option: string) => {
    if (!option || filters.product) {
      setFilters((previous) => ({ ...previous, material: option }));
      return;
    }

    const listing = listings.find(
      (candidate) => materialOption(candidate, "") === option,
    );

    if (listing?.product) {
      handleProductSelection({
        productCategory: categoryOfProduct(listing.product),
        product: listing.product,
        material: listing.materialName,
      });
    }
  };

  // Lot counts for the product menu, from lots that match the other filters,
  // so each number is what the buyer would see after picking it.
  const lotCounts = useMemo(() => {
    const counts: LotCounts = { category: {}, product: {}, material: {} };

    const otherFilters: BrowseFilters = {
      ...EMPTY_FILTERS,
      country: filters.country,
      portOfLoading: filters.portOfLoading,
      finish: filters.finish,
    };

    for (const listing of listings) {
      if (!matchesFilters(listing, otherFilters)) {
        continue;
      }

      if (listing.productCategory) {
        counts.category[listing.productCategory] =
          (counts.category[listing.productCategory] ?? 0) + 1;
      }

      if (listing.product) {
        counts.product[listing.product] =
          (counts.product[listing.product] ?? 0) + 1;

        const key = materialKey(listing.product, listing.materialName);
        counts.material[key] = (counts.material[key] ?? 0) + 1;
      }
    }

    return counts;
  }, [listings, filters.country, filters.portOfLoading, filters.finish]);

  // The search box looks through every lot, whatever product is picked, as
  // its suggestions do. The other filters still apply.
  const searchSlabs = useMemo<SearchSlab[]>(() => {
    const otherFilters: BrowseFilters = {
      ...EMPTY_FILTERS,
      country: filters.country,
      portOfLoading: filters.portOfLoading,
      finish: filters.finish,
    };

    return listings.map((listing) => ({
      id: listing.id,
      name: listing.materialName,
      details: [
        listing.product,
        listing.finish,
        [listing.portOfLoading, listing.country].filter(Boolean).join(", "),
      ]
        .filter(Boolean)
        .join(" · "),
      price: formatPrice(listing.unitPrice),
      imageUrl: listing.images[0]
        ? getSlabImageUrl(listing.images[0])
        : undefined,
      filteredOut: !matchesFilters(listing, otherFilters),
    }));
  }, [listings, filters.country, filters.portOfLoading, filters.finish]);

  const openQuickView = (id: string) => {
    quickViewOpener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setQuickViewId(id);
    setQuickViewOpen(true);
  };

  // The buyer's last filters come back. Filters are kept out of the URL,
  // so a link left over from when they were in it is tidied away.
  useEffect(() => {
    if (!user || filtersReady) {
      return;
    }

    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }

    try {
      const key = lastFiltersKey();
      const saved = key ? localStorage.getItem(key) : null;

      if (saved) {
        setFilters(cleanFilters(JSON.parse(saved)));
      }
    } catch {
      // Unreadable saved filters: start from all products.
    }

    setFiltersReady(true);
  }, [user, filtersReady]);

  // Remember the filters for this buyer's next visit.
  useEffect(() => {
    if (!filtersReady) {
      return;
    }

    try {
      const key = lastFiltersKey();

      if (key) {
        localStorage.setItem(key, JSON.stringify(filters));
      }
    } catch {
      // Storage blocked: the filters just aren't remembered.
    }
  }, [filters, filtersReady]);

  useEffect(() => {
    if (!user) {
      return;
    }

    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      toast.error("Authentication required", {
        description: "Please sign in again.",
      });
      setLoading(false);
      return;
    }

    slabService
      .getMarketplaceListings(accessToken)
      .then((response) => {
        setListings(response.data);

        const removed = cart.syncWithListings(response.data);

        if (removed.length > 0) {
          toast.info(
            removed.length === 1
              ? "1 item was removed from your cart"
              : `${removed.length} items were removed from your cart`,
            {
              description: `${removed
                .map((item) => item.materialName)
                .join(", ")} is no longer available.`,
            },
          );
        }
      })
      .catch((error) => {
        toast.error("Failed to load slabs", {
          description:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      })
      .finally(() => setLoading(false));
    // The cart is read once the listings arrive; it needn't refetch them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const clearAllFilters = () => setFilters(EMPTY_FILTERS);

  const quickViewListing = listings.find(
    (listing) => listing.id === quickViewId,
  );

  if (!user) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Browse Slabs</h2>
        <p className="mt-1 text-slate-500">
          Explore available slab lots from all vendors and add them to your
          cart.
        </p>
      </div>

      <Card className="relative gap-0 overflow-visible rounded-2xl border border-[#cfe4e0] bg-[linear-gradient(135deg,#e2f0ed_0%,#f1f8f6_45%,#fbfdfc_100%)] p-0 shadow-[0_22px_50px_-28px_rgba(13,92,99,0.45)] ring-0">
        {/* Clipped separately: the card itself must let the menu panel overflow. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-teal-400 to-emerald-300" />
          <div className="absolute -top-24 -right-16 size-72 rounded-full bg-teal-300/25 blur-3xl" />
          <div className="absolute -bottom-28 left-1/4 size-72 rounded-full bg-emerald-200/30 blur-3xl" />
        </div>

        <div className="relative border-b border-primary/10 p-3 sm:p-4">
          <ProductMegaMenu
            value={productSelection}
            onChange={handleProductSelection}
            country={filters.country}
            counts={lotCounts}
            slabs={searchSlabs}
            onOpenSlab={openQuickView}
            loading={loading}
          />
        </div>

        <div className="@container relative flex flex-col gap-3 p-3 sm:p-4 min-[1400px]:flex-row min-[1400px]:items-center">
          <SelectionPath
            value={productSelection}
            onChange={handleProductSelection}
          />

          <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-3 min-[1400px]:ml-auto min-[1400px]:flex min-[1400px]:items-center">
            <FilterDropdown
              label="Country"
              plural="countries"
              value={filters.country}
              options={COUNTRIES}
              lots={dropdownLots?.country}
              onChange={(value) => setCountry(value as Country | "")}
              className="pl-[3.75rem]"
            />
            <FilterDropdown
              label="Port"
              plural="ports"
              value={filters.portOfLoading}
              options={portOptions}
              lots={dropdownLots?.port}
              onChange={setPort}
              className="pl-10"
            />
            <FilterDropdown
              label="Finish"
              plural="finishes"
              value={filters.finish}
              options={FINISHES}
              lots={dropdownLots?.finish}
              onChange={(value) => setFinish(value as Finish | "")}
              className="pl-12"
            />
          </div>
        </div>

        {/* Product → sub-product → material, once a filter above is picked. On
            small screens the count moves below the dropdowns. */}
        <div className="@container relative flex flex-col gap-3 rounded-b-2xl border-t border-primary/10 bg-white/55 px-3 py-2 sm:px-4 min-[1400px]:flex-row min-[1400px]:items-center">
          <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-500 max-[1400px]:order-last min-[1400px]:justify-start">
            <span aria-live="polite">
              {loading ? (
                "Loading lots…"
              ) : hasFilters ? (
                <>
                  Showing{" "}
                  <strong className="font-semibold text-slate-800">
                    {filteredListings.length}
                  </strong>{" "}
                  of {listings.length} {listings.length === 1 ? "lot" : "lots"}
                </>
              ) : (
                <>
                  <strong className="font-semibold text-slate-800">
                    {listings.length}
                  </strong>{" "}
                  {listings.length === 1 ? "lot" : "lots"} available
                </>
              )}
            </span>

            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 rounded-lg text-xs"
                onClick={clearAllFilters}
              >
                <X className="size-3.5" />
                Clear all filters
              </Button>
            )}
          </div>

          {showProductDropdowns && (
            <div className="grid grid-cols-1 gap-2 @2xl:grid-cols-3 min-[1400px]:ml-auto min-[1400px]:flex min-[1400px]:items-center animate-in fade-in-0 duration-150">
              <FilterDropdown
                label="Product"
                plural="products"
                value={filters.productCategory}
                options={PRODUCT_CATEGORIES}
                lots={dropdownLots?.category}
                onChange={(value) => setCategory(value as ProductCategory | "")}
                className="pl-[3.75rem]"
              />
              <FilterDropdown
                label="Sub-product"
                plural="sub-products"
                value={filters.product}
                options={
                  filters.productCategory
                    ? PRODUCT_CATALOG[filters.productCategory]
                    : ALL_PRODUCTS
                }
                lots={dropdownLots?.product}
                onChange={setProduct}
                className="pl-[5.5rem]"
              />
              <FilterDropdown
                label="Material"
                plural="materials"
                value={filters.material}
                options={materialOptions}
                lots={dropdownLots?.material}
                onChange={setMaterial}
                className="pl-[3.75rem]"
              />
            </div>
          )}
        </div>
      </Card>

      {loading ? (
        <div
          aria-busy
          aria-label="Loading slabs"
          className="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4"
        >
          {Array.from({ length: 8 }).map((_, index) => (
            <ListingCardSkeleton key={index} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-primary/25 bg-[linear-gradient(135deg,#e2f0ed_0%,#f6fbfa_55%,#ffffff_100%)] px-6 py-16 text-center shadow-none ring-0">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-primary shadow-sm ring-1 ring-primary/15">
            <Package className="size-7" />
          </span>
          <p className="text-base font-semibold text-slate-900">
            No slabs available yet
          </p>
          <p className="max-w-sm text-sm text-slate-500">
            Vendors are adding new lots. Check back soon, or look at your orders
            in the meantime.
          </p>
          <Button asChild variant="outline" className="mt-1 h-9 rounded-xl">
            <Link href="/customer/orders">View my orders</Link>
          </Button>
        </Card>
      ) : filteredListings.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-none ring-0">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-200">
            <SearchX className="size-7" />
          </span>
          <p className="text-base font-semibold text-slate-900">
            No slabs match these filters
          </p>
          <p className="max-w-md text-sm text-slate-500">
            {listings.length} {listings.length === 1 ? "lot is" : "lots are"}{" "}
            available in total. Try another material, or remove a filter.
          </p>
          <div className="mt-1 flex flex-wrap justify-center gap-2">
            {filters.material && (
              <Button
                variant="outline"
                className="h-9 rounded-xl"
                onClick={() =>
                  setFilters((previous) => ({ ...previous, material: "" }))
                }
              >
                Show all {filters.product}
              </Button>
            )}
            <Button className="h-9 rounded-xl" onClick={clearAllFilters}>
              <X className="size-4" />
              Clear filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-4">
          {filteredListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onQuickView={() => openQuickView(listing.id)}
            />
          ))}
        </div>
      )}

      <Sheet open={quickViewOpen} onOpenChange={setQuickViewOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            quickViewOpener.current?.focus({ preventScroll: true });
          }}
          className="gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
        >
          {quickViewListing && (
            <QuickView key={quickViewListing.id} listing={quickViewListing} />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
