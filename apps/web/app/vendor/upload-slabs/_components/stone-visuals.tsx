"use client";

/* eslint-disable @next/next/no-img-element -- slab photos come from the API host, which next/image isn't set up for */

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

import { EASE } from "./shared";

/** Neutral stone square, shown wherever a real photo is missing. */
export function StonePlaceholder({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      preserveAspectRatio="xMidYMid slice"
      className={cn("bg-gradient-to-br from-stone-100 to-stone-200", className)}
    >
      <g fill="none" stroke="#a8a29e" strokeOpacity="0.6" strokeLinecap="round">
        <path d="M-4 34 C 10 24, 22 38, 52 14" strokeWidth="1.1" />
        <path d="M-4 16 C 12 8, 26 20, 52 4" strokeWidth="0.6" />
      </g>
    </svg>
  );
}

/** A real slab photo when there is one, otherwise the stone placeholder. */
export function MaterialThumb({
  src,
  className,
}: {
  src?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <StonePlaceholder className={className} />;
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("bg-stone-100 object-cover", className)}
    />
  );
}

// Fixed speckle positions, so the quartz drawing never changes between renders.
const SPECKLES = Array.from({ length: 70 }, (_, index) => ({
  x: (index * 37 + 11) % 120,
  y: (index * 53 + 7) % 56,
  r: 0.5 + ((index * 7) % 5) * 0.2,
  dark: index % 3 === 0,
}));

/** Drawing for each product: veined stone, speckled quartz, or a sink. */
export function ProductVisual({ category }: { category: string }) {
  if (category === "Sinks") {
    return (
      <svg
        aria-hidden
        viewBox="0 0 120 56"
        preserveAspectRatio="xMidYMid slice"
        className="size-full bg-gradient-to-br from-stone-100 to-stone-200"
      >
        <path
          d="M58 10 v-4 h10"
          fill="none"
          stroke="#78716c"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="28"
          y="14"
          width="64"
          height="32"
          rx="10"
          fill="#d6d3d1"
          stroke="#a8a29e"
          strokeWidth="1.5"
        />
        <rect x="34" y="19" width="52" height="22" rx="7" fill="#e7e5e4" />
        <circle cx="60" cy="30" r="2.6" fill="#78716c" />
      </svg>
    );
  }

  if (category === "Engineered Products") {
    return (
      <svg
        aria-hidden
        viewBox="0 0 120 56"
        preserveAspectRatio="xMidYMid slice"
        className="size-full bg-gradient-to-br from-slate-50 via-stone-100 to-slate-200"
      >
        {SPECKLES.map((dot, index) => (
          <circle
            key={index}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill={dot.dark ? "#57534e" : "#a8a29e"}
            fillOpacity={dot.dark ? 0.55 : 0.7}
          />
        ))}
      </svg>
    );
  }

  return (
    <svg
      aria-hidden
      viewBox="0 0 120 56"
      preserveAspectRatio="xMidYMid slice"
      className="size-full bg-gradient-to-br from-stone-100 via-stone-200 to-stone-300"
    >
      <g fill="none" stroke="#78716c" strokeLinecap="round">
        <path
          d="M-5 44 C 25 22, 52 52, 82 24 S 118 6, 126 12"
          strokeWidth="1.4"
          strokeOpacity="0.55"
        />
        <path
          d="M-5 20 C 22 6, 50 30, 80 10 S 112 0, 126 2"
          strokeWidth="0.8"
          strokeOpacity="0.4"
        />
        <path
          d="M40 60 C 60 40, 80 46, 126 30"
          strokeWidth="0.6"
          strokeOpacity="0.35"
        />
      </g>
    </svg>
  );
}

/** Small texture for each surface finish. */
export function FinishVisual({ finish }: { finish: string }) {
  const base = "size-full";

  switch (finish) {
    case "Polished":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-gradient-to-br from-stone-200 to-stone-400")}
        >
          <polygon points="4,32 16,32 40,0 28,0" fill="white" opacity="0.6" />
          <polygon points="20,32 23,32 47,0 44,0" fill="white" opacity="0.45" />
        </svg>
      );
    case "Honed":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-stone-300")}
        />
      );
    case "Leathered":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-stone-300")}
        >
          <g fill="none" stroke="#57534e" strokeOpacity="0.35" strokeWidth="1">
            {[5, 12, 19, 26].map((y) => (
              <path
                key={y}
                d={`M0 ${y} q 4 -3 8 0 t 8 0 t 8 0 t 8 0 t 8 0 t 8 0`}
              />
            ))}
          </g>
        </svg>
      );
    case "Brushed":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-gradient-to-b from-stone-200 to-stone-300")}
        >
          <g stroke="white" strokeOpacity="0.7" strokeWidth="0.6">
            {Array.from({ length: 12 }, (_, index) => (
              <line
                key={index}
                x1="0"
                x2="48"
                y1={index * 2.7 + 1}
                y2={index * 2.7 + 1}
              />
            ))}
          </g>
        </svg>
      );
    case "Flamed":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-stone-300")}
        >
          {SPECKLES.slice(0, 40).map((dot, index) => (
            <circle
              key={index}
              cx={(dot.x / 120) * 48}
              cy={(dot.y / 56) * 32}
              r={dot.r * 0.9}
              fill="#57534e"
              fillOpacity="0.4"
            />
          ))}
        </svg>
      );
    case "Velvet":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(
            base,
            "bg-[radial-gradient(circle_at_30%_30%,#fafaf9,#d6d3d1_70%)]",
          )}
        />
      );
    case "Dual Finish":
      return (
        <svg
          aria-hidden
          viewBox="0 0 48 32"
          preserveAspectRatio="none"
          className={cn(base, "bg-stone-300")}
        >
          <rect x="0" y="0" width="24" height="32" fill="#d6d3d1" />
          <polygon points="2,32 10,32 22,0 14,0" fill="white" opacity="0.6" />
          <line
            x1="24"
            x2="24"
            y1="0"
            y2="32"
            stroke="#78716c"
            strokeWidth="0.8"
          />
        </svg>
      );
    default:
      return <StonePlaceholder className={base} />;
  }
}

/** Slab edge drawn to scale: 3 cm is 1.5 times as thick as 2 cm. */
export function ThicknessEdge({ thickness }: { thickness: "2cm" | "3cm" }) {
  const edge = thickness === "2cm" ? 8 : 12;

  return (
    <svg aria-hidden viewBox="0 0 120 36" className="h-9 w-full">
      <polygon points="8,10 100,10 112,3 20,3" fill="#e7e5e4" />
      <rect x="8" y="10" width="92" height={edge} fill="#a8a29e" />
      <polygon
        points={`100,10 112,3 112,${3 + edge} 100,${10 + edge}`}
        fill="#d6d3d1"
      />
      <g stroke="#0d5c63" strokeWidth="1.2" strokeLinecap="round">
        <line x1="116" x2="116" y1="10" y2={10 + edge} />
        <line x1="113.5" x2="118.5" y1="10" y2="10" />
        <line x1="113.5" x2="118.5" y1={10 + edge} y2={10 + edge} />
      </g>
    </svg>
  );
}

/** A stack of the lot's slabs, one bar per slab. */
export function SlabStack({
  count,
  thickness,
  className,
}: {
  count: number;
  thickness: "2cm" | "3cm";
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const slab = thickness === "2cm" ? 3 : 4.5;
  const gap = 1.5;

  return (
    <svg
      aria-hidden
      viewBox="0 0 140 76"
      className={cn("h-[76px] w-[140px] shrink-0", className)}
    >
      {count === 0 ? (
        <rect
          x="4"
          y="56"
          width="128"
          height="16"
          rx="3"
          fill="none"
          stroke="#a8a29e"
          strokeDasharray="4 3"
        />
      ) : (
        Array.from({ length: count }, (_, index) => (
          <motion.g
            key={index}
            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <rect
              x={4 + (index % 2) * 2}
              y={74 - (index + 1) * (slab + gap)}
              width="128"
              height={slab}
              rx="1"
              fill={index % 2 === 0 ? "#a8a29e" : "#d6d3d1"}
            />
          </motion.g>
        ))
      )}
    </svg>
  );
}

// The largest slab the form accepts, in inches.
const FRAME_LENGTH = 140;
const FRAME_WIDTH = 85;
const PAD = 4;

/** Smallest and largest slab in the lot, drawn to scale inside the largest size allowed. */
export function SizeDiagram({
  lengthMin,
  lengthMax,
  widthMin,
  widthMax,
}: {
  lengthMin?: number;
  lengthMax?: number;
  widthMin?: number;
  widthMax?: number;
}) {
  const reduceMotion = useReducedMotion();
  const clampLength = (value?: number) =>
    value !== undefined && value > 0
      ? Math.min(value, FRAME_LENGTH)
      : undefined;
  const clampWidth = (value?: number) =>
    value !== undefined && value > 0 ? Math.min(value, FRAME_WIDTH) : undefined;

  const small = {
    length: clampLength(lengthMin),
    width: clampWidth(widthMin),
  };
  const large = {
    length: clampLength(lengthMax),
    width: clampWidth(widthMax),
  };
  const bottom = PAD + FRAME_WIDTH;
  const transition = { duration: reduceMotion ? 0 : 0.25, ease: EASE };

  const slabRect = (
    size: { length?: number; width?: number },
    className: string,
  ) =>
    size.length !== undefined && size.width !== undefined ? (
      <motion.rect
        x={PAD}
        initial={false}
        animate={{
          y: bottom - size.width,
          width: size.length,
          height: size.width,
        }}
        transition={transition}
        rx="2"
        className={className}
      />
    ) : null;

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${FRAME_LENGTH + PAD * 2} ${FRAME_WIDTH + PAD * 2}`}
      className="w-full"
    >
      <rect
        x={PAD}
        y={PAD}
        width={FRAME_LENGTH}
        height={FRAME_WIDTH}
        rx="3"
        fill="#f8fafc"
        stroke="#94a3b8"
        strokeDasharray="4 3"
      />
      {slabRect(large, "fill-teal-500/10 stroke-primary [stroke-width:1.2]")}
      {slabRect(small, "fill-teal-500/30 stroke-primary [stroke-width:1.2]")}
    </svg>
  );
}
