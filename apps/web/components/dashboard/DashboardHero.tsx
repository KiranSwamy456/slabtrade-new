"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, CalendarDays } from "lucide-react";

/* eslint-disable @next/next/no-img-element -- images are served from the API's /uploads path, not next/image's domains */

import { cn } from "@/lib/utils";
import { getSlabImageUrl } from "@/services/slab.service";
import { getGreeting } from "@/components/dashboard/dashboard-utils";

interface DashboardHeroProps {
  firstName: string;
  subtitle: ReactNode;
  /** HeroAction links shown under the subtitle. */
  actions?: ReactNode;
  /** Usually a HeroPanel shown on the right. */
  aside?: ReactNode;
}

/** The teal "marble" banner at the top of every role's dashboard. */
export function DashboardHero({
  firstName,
  subtitle,
  actions,
  aside,
}: DashboardHeroProps) {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#083d42] via-primary to-[#14786f] px-6 py-7 text-white shadow-[0_24px_60px_-28px_rgba(13,92,99,0.75)] sm:px-8">
      {/* Marble veins */}
      <svg
        aria-hidden
        viewBox="0 0 800 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full opacity-20"
      >
        <path
          d="M-20 210 C 120 150, 220 240, 360 160 S 600 70, 820 130"
          fill="none"
          stroke="white"
          strokeWidth="1.2"
        />
        <path
          d="M-20 95 C 140 45, 260 135, 420 75 S 640 15, 820 45"
          fill="none"
          stroke="white"
          strokeWidth="0.6"
        />
        <path
          d="M300 280 C 360 200, 420 225, 480 145 S 600 45, 700 -20"
          fill="none"
          stroke="white"
          strokeWidth="0.8"
        />
        <path
          d="M520 280 C 560 230, 640 240, 700 180 S 780 120, 830 100"
          fill="none"
          stroke="white"
          strokeWidth="0.5"
        />
      </svg>
      <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/4 size-72 rounded-full bg-emerald-300/15 blur-3xl" />

      <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85 ring-1 ring-white/15 backdrop-blur">
            <CalendarDays className="size-3.5" />
            {today}
          </span>

          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            {getGreeting()}, {firstName}
          </h2>

          <p className="mt-1.5 max-w-xl text-sm text-white/75">{subtitle}</p>

          {actions && (
            <div className="mt-5 flex flex-wrap gap-2">{actions}</div>
          )}
        </div>

        {aside}
      </div>
    </section>
  );
}

interface HeroActionProps {
  href: string;
  icon: LucideIcon;
  children: ReactNode;
  /** "solid" is the white main action; "glass" the secondary one. */
  variant?: "solid" | "glass";
}

export function HeroAction({
  href,
  icon: Icon,
  children,
  variant = "glass",
}: HeroActionProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors",
        variant === "solid"
          ? "bg-white text-primary shadow-sm hover:bg-white/90"
          : "bg-white/10 ring-1 ring-white/25 hover:bg-white/20",
      )}
    >
      <Icon className="size-4" />
      {children}
      {variant === "solid" && <ArrowRight className="size-4" />}
    </Link>
  );
}

interface HeroPanelProps {
  href: string;
  label: string;
  icon: LucideIcon;
  children: ReactNode;
}

/** Frosted-glass summary card on the right of the hero. */
export function HeroPanel({
  href,
  label,
  icon: Icon,
  children,
}: HeroPanelProps) {
  return (
    <Link
      href={href}
      className="group w-full rounded-xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md transition-colors hover:bg-white/15 lg:w-72"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wider text-white/70 uppercase">
          {label}
        </span>
        <Icon className="size-4 text-white/80" />
      </div>

      {children}
    </Link>
  );
}

/** "Checkout →"-style call to action for the bottom of a HeroPanel. */
export function HeroPanelCta({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold">
      {children}
      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
    </span>
  );
}

type HeroThumb = {
  key: string;
  /** API image path, e.g. /uploads/slabs/... */
  image?: string;
  label: string;
};

/** Overlapping round slab photos, as on a cart or approval queue. */
export function HeroThumbs({
  items,
  max = 4,
}: {
  items: HeroThumb[];
  max?: number;
}) {
  return (
    <div className="flex -space-x-2">
      {items.slice(0, max).map((item) => (
        <Thumb key={item.key} item={item} />
      ))}
      {items.length > max && (
        <span className="flex size-8 items-center justify-center rounded-full bg-white/20 text-[10px] font-semibold ring-2 ring-primary">
          +{items.length - max}
        </span>
      )}
    </div>
  );
}

function Thumb({ item }: { item: HeroThumb }) {
  const [broken, setBroken] = useState(false);

  if (!item.image || broken) {
    return (
      <span className="flex size-8 items-center justify-center rounded-full bg-white/25 text-xs font-semibold ring-2 ring-primary">
        {item.label.charAt(0)}
      </span>
    );
  }

  return (
    <img
      src={getSlabImageUrl(item.image)}
      alt={item.label}
      onError={() => setBroken(true)}
      className="size-8 rounded-full object-cover ring-2 ring-primary"
    />
  );
}
