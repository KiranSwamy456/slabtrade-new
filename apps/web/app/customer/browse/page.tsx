"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ImageOff,
  Minus,
  Plus,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  COUNTRIES,
  COUNTRY_PORTS,
  PRODUCT_CATALOG,
  PRODUCT_CATEGORIES,
  type Country,
  type ProductCategory,
  FINISHES,
  getMaterialOptions,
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

const COLOR_BADGE_STYLES: Record<
  MarketplaceSlabListing["colorCategory"],
  string
> = {
  Dark: "bg-slate-900/5 text-slate-700",
  Light: "bg-amber-50 text-amber-700",
  White: "bg-blue-50 text-blue-700",
};

function ListingCardSkeleton() {
  return (
    <Card className="w-full gap-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-0 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ring-0">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="space-y-1.5 p-2">
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-2.5 w-1/2" />
        <Skeleton className="h-2.5 w-1/3" />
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

function ListingCard({ listing }: { listing: MarketplaceSlabListing }) {
  const cart = useCart();
  const cartItem = cart.items.find((item) => item.slabListingId === listing.id);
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
    <Card className="w-full gap-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-0 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ring-0">
      <div className="relative aspect-square w-full bg-slate-50">
        {cartItem && (
          <span className="absolute top-1.5 left-1.5 z-10 flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-semibold text-primary-foreground shadow-sm">
            <Check className="size-2.5" />
            In cart
          </span>
        )}
        {showFallback ? (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-slate-300">
            <ImageOff className="size-5" />
            <span className="text-[10px] font-medium text-slate-400">
              No photos
            </span>
          </div>
        ) : (
          <>
            <img
              src={imageUrl}
              alt={listing.materialName}
              className="size-full cursor-zoom-in object-cover"
              onError={() => setBroken(true)}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setZoom(null)}
            />

            {zoom && imageUrl && (
              <ZoomPreview
                imageUrl={imageUrl}
                x={zoom.x}
                y={zoom.y}
                cursorX={zoom.cursorX}
                cursorY={zoom.cursorY}
              />
            )}
          </>
        )}
      </div>

      <div className="space-y-1.5 p-2">
        <div>
          <h3 className="truncate text-xs font-semibold text-slate-900">
            {listing.materialName}
          </h3>
          <p className="mt-0.5 truncate text-[10px] text-slate-500">
            {listing.vendorName} · {listing.portOfLoading}
            {listing.country && `, ${listing.country}`}
          </p>
        </div>

        <div className="flex flex-wrap gap-1">
          <Badge
            variant="outline"
            className={
              "text-[9px] " + COLOR_BADGE_STYLES[listing.colorCategory]
            }
          >
            {listing.colorCategory}
          </Badge>
          <Badge variant="outline" className="text-[9px] text-slate-600">
            {listing.veinPattern} vein
          </Badge>
          <Badge variant="outline" className="text-[9px] text-slate-600">
            {listing.thickness}
          </Badge>
          {listing.finish && (
            <Badge variant="outline" className="text-[9px] text-slate-600">
              {listing.finish}
            </Badge>
          )}
        </div>

        <p className="text-xs font-semibold text-slate-900">
          ${listing.unitPrice.toFixed(2)}
          <span className="ml-1 text-[10px] font-normal text-slate-500">
            / slab
          </span>
        </p>

        {/* Like Amazon/Flipkart: once in the cart, the button becomes a
            quantity stepper and a shortcut to the cart. Only removing an
            item shows a toast, with an Undo. */}
        {cartItem ? (
          <div className="flex items-center gap-1.5">
            <div className="flex h-7 items-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <button
                type="button"
                aria-label={
                  cartItem.quantity === 1
                    ? "Remove from cart"
                    : "Decrease quantity"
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
                className="flex h-full w-7 items-center justify-center rounded-full transition-colors hover:bg-white/15"
              >
                {cartItem.quantity === 1 ? (
                  <Trash2 className="size-3" />
                ) : (
                  <Minus className="size-3" />
                )}
              </button>
              <span className="min-w-6 text-center text-xs font-semibold tabular-nums">
                {cartItem.quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  cart.updateQuantity(listing.id, cartItem.quantity + 1)
                }
                className="flex h-full w-7 items-center justify-center rounded-full transition-colors hover:bg-white/15"
              >
                <Plus className="size-3" />
              </button>
            </div>

            <Link
              href="/customer/cart"
              className="flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-primary/10 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
            >
              Go to cart
              <ArrowRight className="size-3" />
            </Link>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            className="h-7 w-full rounded-full text-xs"
            onClick={() => cart.addItem(listing, 1)}
          >
            <ShoppingCart className="size-3" />
            Add to cart
          </Button>
        )}
      </div>
    </Card>
  );
}

export default function BrowseSlabsPage() {
  const { user } = useAuthGuard({ allowedRoles: ["customer"] });

  const [listings, setListings] = useState<MarketplaceSlabListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<BrowseFilters>(EMPTY_FILTERS);

  const hasFilters = Object.values(filters).some(Boolean);

  const filteredListings = useMemo(
    () =>
      listings.filter(
        (listing) =>
          (!filters.country || listing.country === filters.country) &&
          (!filters.portOfLoading ||
            listing.portOfLoading === filters.portOfLoading) &&
          (!filters.productCategory ||
            listing.productCategory === filters.productCategory) &&
          (!filters.product || listing.product === filters.product) &&
          (!filters.material || listing.materialName === filters.material) &&
          (!filters.finish || listing.finish === filters.finish),
      ),
    [listings, filters],
  );

  const materialOptions = filters.product
    ? getMaterialOptions(filters.product, filters.country || undefined)
    : [];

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
      .then((response) => setListings(response.data))
      .catch((error) => {
        toast.error("Failed to load slabs", {
          description:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      })
      .finally(() => setLoading(false));
  }, [user]);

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

      <Card className="grid grid-cols-6 gap-3 border border-slate-200 p-4 shadow-sm ring-0 max-[1200px]:grid-cols-3 max-[700px]:grid-cols-2 max-[480px]:grid-cols-1">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Country</Label>
          <SearchableSelect
            value={filters.country}
            onValueChange={(value) =>
              setFilters((previous) => ({
                ...previous,
                country: value as Country,
                portOfLoading: "",
                material: "",
              }))
            }
            options={COUNTRIES}
            placeholder="All countries"
            searchPlaceholder="Search countries..."
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Port of loading</Label>
          <SearchableSelect
            value={filters.portOfLoading}
            onValueChange={(value) =>
              setFilters((previous) => ({ ...previous, portOfLoading: value }))
            }
            options={filters.country ? COUNTRY_PORTS[filters.country] : []}
            placeholder={
              filters.country ? "All ports" : "Select a country first"
            }
            searchPlaceholder="Search ports..."
            disabled={!filters.country}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Product</Label>
          <SearchableSelect
            value={filters.productCategory}
            onValueChange={(value) =>
              setFilters((previous) => ({
                ...previous,
                productCategory: value as ProductCategory,
                product: "",
                material: "",
              }))
            }
            options={PRODUCT_CATEGORIES}
            placeholder="All products"
            searchPlaceholder="Search products..."
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Sub-product</Label>
          <SearchableSelect
            value={filters.product}
            onValueChange={(value) =>
              setFilters((previous) => ({
                ...previous,
                product: value,
                material: "",
              }))
            }
            options={
              filters.productCategory
                ? PRODUCT_CATALOG[filters.productCategory]
                : []
            }
            placeholder={
              filters.productCategory
                ? "All sub-products"
                : "Select a product first"
            }
            searchPlaceholder="Search sub-products..."
            disabled={!filters.productCategory}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Material</Label>
          <SearchableSelect
            value={filters.material}
            onValueChange={(value) =>
              setFilters((previous) => ({ ...previous, material: value }))
            }
            options={materialOptions}
            placeholder={
              !filters.product
                ? "Select a sub-product first"
                : materialOptions.length === 0
                  ? "No materials listed"
                  : "All materials"
            }
            searchPlaceholder="Search materials..."
            disabled={materialOptions.length === 0}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs text-slate-700">Finish</Label>
          <SearchableSelect
            value={filters.finish}
            onValueChange={(value) =>
              setFilters((previous) => ({
                ...previous,
                finish: value as Finish,
              }))
            }
            options={FINISHES}
            placeholder="All finishes"
            searchPlaceholder="Search finishes..."
          />
        </div>

        {hasFilters && (
          <div className="col-span-full flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {filteredListings.length} of {listings.length} lots
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setFilters(EMPTY_FILTERS)}
            >
              <X className="size-3.5" />
              Clear filters
            </Button>
          </div>
        )}
      </Card>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, index) => (
            <ListingCardSkeleton key={index} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 border border-slate-200 py-16 text-center shadow-sm ring-0">
          <p className="text-sm font-semibold text-slate-900">
            No slabs available yet
          </p>
          <p className="text-sm text-slate-500">
            Check back soon — vendors are adding inventory regularly.
          </p>
        </Card>
      ) : filteredListings.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 border border-slate-200 py-16 text-center shadow-sm ring-0">
          <p className="text-sm font-semibold text-slate-900">
            No slabs match these filters
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-1 h-8 text-xs"
            onClick={() => setFilters(EMPTY_FILTERS)}
          >
            Clear filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filteredListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
