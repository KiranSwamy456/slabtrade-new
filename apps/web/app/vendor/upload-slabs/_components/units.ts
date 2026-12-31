// US units first, metric second. Display only: saved values never change.

/** How 2 cm and 3 cm slabs are sold in the US. */
export const THICKNESS_INCHES: Record<"2cm" | "3cm", string> = {
  "2cm": "¾ in",
  "3cm": "1¼ in",
};

/** "3cm" → "3 cm". */
export function metricThickness(thickness: "2cm" | "3cm"): string {
  return thickness.replace("cm", " cm");
}

/** 130 → "10 ft 10 in", 120 → "10 ft". */
export function feetAndInches(inches: number): string {
  let feet = Math.floor(inches / 12);
  let rest = Math.round(inches - feet * 12);

  if (rest === 12) {
    feet += 1;
    rest = 0;
  }

  if (feet === 0) {
    return `${rest} in`;
  }

  return rest === 0 ? `${feet} ft` : `${feet} ft ${rest} in`;
}

export function toCentimeters(inches: number): number {
  return Math.round(inches * 2.54);
}

/**
 * "9 ft 2 in – 10 ft · 279–305 cm" for a range typed in inches, or undefined
 * while neither end is a positive number.
 */
export function describeRange(
  min: number | undefined,
  max: number | undefined,
): string | undefined {
  const low = min !== undefined && min > 0 ? min : undefined;
  const high = max !== undefined && max > 0 ? max : undefined;

  if (low === undefined && high === undefined) {
    return undefined;
  }

  if (low === undefined || high === undefined || low === high) {
    const value = (low ?? high) as number;

    return `${feetAndInches(value)} · ${toCentimeters(value)} cm`;
  }

  return `${feetAndInches(low)} – ${feetAndInches(high)} · ${toCentimeters(low)}–${toCentimeters(high)} cm`;
}
