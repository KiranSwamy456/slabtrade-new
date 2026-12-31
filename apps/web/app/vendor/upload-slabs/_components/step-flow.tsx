"use client";

import { type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronDown,
  ChevronRight,
  SkipForward,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { DrawnCheck, EASE } from "./shared";

export type StepKey = "material" | "lot" | "size" | "price" | "details";

/** Whether a step's details are in: "todo" covers not started and partly filled. */
export type StepState = "todo" | "done" | "skipped";

export interface StepMeta {
  key: StepKey;
  /** Element id; the top card's step links point at it. */
  id: string;
  /** Short name for the progress bar. */
  label: string;
  title: string;
  description: string;
  icon: LucideIcon;
  optional: boolean;
}

/** Visible keyboard focus, drawn outside the element. */
const FOCUS =
  "outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary";

interface StepProgressProps {
  steps: readonly StepMeta[];
  states: Record<StepKey, StepState>;
  /** Status for steps still to do, e.g. "2 of 6 filled" or "Optional". */
  todoText: Record<StepKey, string>;
  openKey: StepKey | null;
  onOpen: (key: StepKey) => void;
}

/** Slim bar above the steps: icon, name and state of each, in order. */
export function StepProgress({
  steps,
  states,
  todoText,
  openKey,
  onOpen,
}: StepProgressProps) {
  const reduceMotion = useReducedMotion();

  return (
    <nav aria-label="Lot details steps" className="mt-4">
      <ol className="grid grid-cols-5">
        {steps.map((step, index) => {
          const state = states[step.key];
          const current = step.key === openKey;
          const Icon = step.icon;
          const stateText = current
            ? "Current"
            : state === "done"
              ? "Done"
              : state === "skipped"
                ? "Skipped"
                : todoText[step.key];

          return (
            <li key={step.key} className="relative">
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className="absolute top-3 right-[calc(-50%+1rem)] left-[calc(50%+1rem)] h-px overflow-hidden bg-slate-200"
                >
                  <motion.span
                    className="block h-full origin-left bg-primary"
                    initial={false}
                    animate={{ scaleX: state === "todo" ? 0 : 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : 0.4,
                      ease: EASE,
                    }}
                  />
                </span>
              )}

              <button
                type="button"
                onClick={() => onOpen(step.key)}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "relative flex w-full flex-col items-center gap-1 rounded-md px-0.5 pointer-coarse:min-h-12",
                  FOCUS,
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full bg-white transition-colors duration-200",
                    state === "done"
                      ? "bg-primary text-white"
                      : state === "skipped"
                        ? "border border-dashed border-slate-400 text-slate-500"
                        : current
                          ? "text-primary ring-2 ring-primary"
                          : "text-slate-500 ring-1 ring-slate-300",
                    current && state !== "todo" && "ring-2 ring-primary/25",
                  )}
                >
                  {state === "done" ? (
                    <DrawnCheck key="done" className="size-3.5" />
                  ) : state === "skipped" ? (
                    <SkipForward className="size-3" />
                  ) : (
                    <Icon className="size-3.5" />
                  )}
                </span>
                <span
                  className={cn(
                    "text-xs",
                    current
                      ? "font-semibold text-slate-900"
                      : "font-medium text-slate-600",
                  )}
                >
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.label}
                </span>
                <span className="text-[11px] leading-none text-slate-500 max-sm:sr-only">
                  <span className="sr-only">, </span>
                  {stateText}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface StepCardProps {
  meta: StepMeta;
  number: number;
  state: StepState;
  open: boolean;
  onToggle: () => void;
  /** The step's values in one line, shown while it's closed. */
  summary?: string;
  /** Status while there is nothing to summarise, e.g. "2 of 6 filled". */
  todoText: string;
  /** Small picture of the chosen values, shown while closed and done. */
  thumb?: ReactNode;
  /** Set when a required detail in this step is missing or wrong. */
  hasError?: boolean;
  onContinue: () => void;
  continueLabel?: string;
  /** Only optional steps can be skipped. */
  onSkip?: () => void;
  children: ReactNode;
}

/** One step: a single line when closed, its fields when open. */
export function StepCard({
  meta,
  number,
  state,
  open,
  onToggle,
  summary,
  todoText,
  thumb,
  hasError,
  onContinue,
  continueLabel = "Continue",
  onSkip,
  children,
}: StepCardProps) {
  const reduceMotion = useReducedMotion();
  const done = state === "done";
  const skipped = state === "skipped";

  const status = hasError
    ? `Needs attention · ${todoText}`
    : skipped
      ? summary
        ? `Skipped · ${summary}`
        : "Skipped"
      : done
        ? summary
        : todoText;

  return (
    <div className="relative">
      {/* Marks the open step, like the active row in a list. */}
      {open && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-0.5 bg-primary"
        />
      )}

      <button
        type="button"
        id={`${meta.id}-header`}
        aria-expanded={open}
        aria-controls={`${meta.id}-body`}
        onClick={onToggle}
        className={cn(
          "flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-slate-50/80 max-sm:px-4 pointer-coarse:min-h-14",
          "outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary",
        )}
      >
        <span className="relative shrink-0">
          {!open && done && thumb ? (
            <>
              <span className="flex size-8 overflow-hidden rounded-md ring-1 ring-black/10">
                {thumb}
              </span>
              <span className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-primary text-white ring-2 ring-white">
                <DrawnCheck className="size-2.5" />
              </span>
            </>
          ) : (
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200",
                open
                  ? "bg-primary text-white"
                  : done
                    ? "bg-primary text-white"
                    : skipped
                      ? "border border-dashed border-slate-400 text-slate-500"
                      : "bg-white text-slate-600 ring-1 ring-slate-300",
              )}
            >
              {!open && done ? (
                <DrawnCheck className="size-3.5" />
              ) : !open && skipped ? (
                <SkipForward className="size-3" />
              ) : (
                number
              )}
            </span>
          )}
        </span>

        <span
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            // Closed steps read as one line on wider screens.
            !open && "@2xl:flex-row @2xl:items-center @2xl:gap-4",
          )}
        >
          {/* Inline, so on narrow screens the label follows the last word. */}
          <span className="block shrink-0 leading-5 @2xl:w-52">
            <span className="text-sm font-semibold text-slate-900">
              {meta.title}
            </span>{" "}
            <span
              className={cn(
                "ml-1 inline-block rounded-md px-1.5 align-[1px] text-[11px] leading-5 font-medium whitespace-nowrap",
                meta.optional
                  ? "bg-teal-50 text-teal-800"
                  : "bg-slate-100 text-slate-600",
              )}
            >
              {meta.optional ? "Optional" : "Required"}
            </span>
          </span>
          <span
            className={cn(
              "truncate text-[13px]",
              hasError && !open ? "text-rose-600" : "text-slate-500",
            )}
          >
            {open ? meta.description : status}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-primary">
          {!open &&
            (done || skipped
              ? "Edit"
              : todoText === "Not started"
                ? "Start"
                : "Open")}
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            id={`${meta.id}-body`}
            role="region"
            aria-labelledby={`${meta.id}-header`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, ease: EASE }}
            className="overflow-hidden"
          >
            {/* Lines up with the step title on wider screens. */}
            <div className="px-5 pb-4 max-sm:px-3 @lg:pl-[3.75rem]">
              {children}

              <div className="mt-4 flex items-center justify-end gap-2">
                {onSkip && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={onSkip}
                    className="h-9 rounded-lg px-3.5 text-[13px] font-semibold text-slate-600 pointer-coarse:h-12"
                  >
                    Skip
                  </Button>
                )}
                <Button
                  type="button"
                  id={`${meta.id}-continue`}
                  onClick={onContinue}
                  className="h-9 rounded-lg px-4 text-[13px] font-semibold max-sm:flex-1 pointer-coarse:h-12"
                >
                  {continueLabel}
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
