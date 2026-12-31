"use client";

import { motion, useReducedMotion } from "motion/react";

/** Ease used by every step animation: quick start, soft landing. */
export const EASE = [0.22, 1, 0.36, 1] as const;

/** A check mark that draws itself when it appears. */
export function DrawnCheck({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <motion.path
        d="M5 12.5l4.5 4.5L19 7.5"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      />
    </svg>
  );
}
