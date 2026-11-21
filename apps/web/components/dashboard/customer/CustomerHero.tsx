"use client";

import { ClipboardList, ShoppingCart, Sparkles } from "lucide-react";

import { useCart } from "@/lib/cart/cart-context";
import {
  DashboardHero,
  HeroAction,
  HeroPanel,
  HeroPanelCta,
  HeroThumbs,
} from "@/components/dashboard/DashboardHero";
import { formatCurrency } from "@/components/dashboard/dashboard-utils";

interface CustomerHeroProps {
  firstName: string;
  /** Null while the marketplace is still loading. */
  liveLots: number | null;
  countries: number | null;
}

export function CustomerHero({
  firstName,
  liveLots,
  countries,
}: CustomerHeroProps) {
  const cart = useCart();

  return (
    <DashboardHero
      firstName={firstName}
      subtitle={
        liveLots === null || countries === null
          ? "Premium natural stone, quartz and sinks from trusted vendors."
          : `${liveLots.toLocaleString()} ${liveLots === 1 ? "lot is" : "lots are"} live right now${
              countries > 0
                ? ` from ${countries} ${countries === 1 ? "country" : "countries"}`
                : ""
            } — granite, quartz, marble and more.`
      }
      actions={
        <>
          <HeroAction href="/customer/browse" icon={Sparkles} variant="solid">
            Browse slabs
          </HeroAction>
          <HeroAction href="/customer/orders" icon={ClipboardList}>
            My orders
          </HeroAction>
        </>
      }
      aside={
        <HeroPanel href="/customer/cart" label="Your cart" icon={ShoppingCart}>
          {cart.items.length === 0 ? (
            <>
              <p className="mt-2 text-lg font-semibold">Empty for now</p>
              <p className="text-xs text-white/70">
                Slabs you add from Browse will wait here.
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {formatCurrency(cart.subtotal)}
              </p>
              <p className="text-xs text-white/70">
                {cart.totalItems} {cart.totalItems === 1 ? "item" : "items"} ·{" "}
                {cart.items.length}{" "}
                {cart.items.length === 1 ? "slab type" : "slab types"}
              </p>

              <div className="mt-3 flex items-center justify-between">
                <HeroThumbs
                  items={cart.items.map((item) => ({
                    key: item.slabListingId,
                    image: item.image,
                    label: item.materialName,
                  }))}
                />
                <HeroPanelCta>Checkout</HeroPanelCta>
              </div>
            </>
          )}
        </HeroPanel>
      }
    />
  );
}
