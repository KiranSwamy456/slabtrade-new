"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ImageOff } from "lucide-react";

/* eslint-disable @next/next/no-img-element -- images are served from the API's /uploads path, not next/image's domains */

import { getSlabImageUrl } from "@/services/slab.service";

interface SlabTileProps {
  href: string;
  /** API image path, e.g. /uploads/slabs/... */
  image?: string;
  title: string;
  subtitle: string;
  subtitleIcon: LucideIcon;
  price: number;
  /** Chip over the top-left of the photo, e.g. an approval status. */
  topLeft?: ReactNode;
  /** Chip over the top-right of the photo, e.g. the finish. */
  topRight?: ReactNode;
}

/** Photo-first slab card used in dashboard grids. */
export function SlabTile({
  href,
  image,
  title,
  subtitle,
  subtitleIcon: SubtitleIcon,
  price,
  topLeft,
  topRight,
}: SlabTileProps) {
  const [broken, setBroken] = useState(false);

  return (
    <Link
      href={href}
      className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {!image || broken ? (
          <div className="flex size-full items-center justify-center text-slate-300">
            <ImageOff className="size-5" />
          </div>
        ) : (
          <img
            src={getSlabImageUrl(image)}
            alt={title}
            onError={() => setBroken(true)}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}

        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-900 tabular-nums shadow-sm">
          ${price.toFixed(2)}
          <span className="font-normal text-slate-500"> / slab</span>
        </span>
        {topLeft && <div className="absolute top-1.5 left-1.5">{topLeft}</div>}
        {topRight && (
          <div className="absolute top-1.5 right-1.5">{topRight}</div>
        )}
      </div>

      <div className="space-y-0.5 p-2.5">
        <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
        <p className="flex items-center gap-1 text-[11px] text-slate-500">
          <SubtitleIcon className="size-3 shrink-0" />
          <span className="truncate">{subtitle}</span>
        </p>
      </div>
    </Link>
  );
}
