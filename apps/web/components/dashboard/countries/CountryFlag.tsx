import type { ReactNode } from "react";

import type { SellingCountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";

/** Points of an upright five-pointed star. */
function star(cx: number, cy: number, r: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? r * 0.382 : r;
    const angle = (Math.PI / 5) * i - Math.PI / 2;

    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

/** Horizontal stripes from top to bottom: [colour, height] on a 20-high flag. */
function stripes(...bands: [string, number][]): ReactNode {
  return bands.map(([fill, height], index) => (
    <rect
      key={index}
      y={bands.slice(0, index).reduce((sum, band) => sum + band[1], 0)}
      width="30"
      height={height}
      fill={fill}
    />
  ));
}

function alternating(first: string, second: string, count: number): ReactNode {
  return stripes(
    ...Array.from({ length: count }, (_, i): [string, number] => [
      i % 2 ? second : first,
      20 / count,
    ]),
  );
}

/** Drawn for small sizes, so fine detail such as emblems is simplified. */
const FLAGS: Record<SellingCountryCode, ReactNode> = {
  BR: (
    <>
      <rect width="30" height="20" fill="#009739" />
      <path d="M15 2 27 10 15 18 3 10Z" fill="#fedd00" />
      <circle cx="15" cy="10" r="4.2" fill="#012169" />
      <path
        d="M11 9.2q4.2-.9 7.9 2.2"
        fill="none"
        stroke="#fff"
        strokeWidth="0.9"
      />
    </>
  ),
  CN: (
    <>
      <rect width="30" height="20" fill="#ee1c25" />
      <polygon points={star(5, 5, 3)} fill="#ff0" />
      {[
        [10, 2],
        [12, 4],
        [12, 7],
        [10, 9],
      ].map(([x, y]) => (
        <polygon key={`${x}-${y}`} points={star(x!, y!, 1.1)} fill="#ff0" />
      ))}
    </>
  ),
  ES: stripes(["#aa151b", 5], ["#f1bf00", 10], ["#aa151b", 5]),
  ID: stripes(["#e70011", 10], ["#fff", 10]),
  IN: (
    <>
      {stripes(["#f93", 6.67], ["#fff", 6.66], ["#128807", 6.67])}
      <circle
        cx="15"
        cy="10"
        r="2.5"
        fill="none"
        stroke="#008"
        strokeWidth="0.6"
      />
      <path
        d="M15 7.5v5M12.5 10h5M13.2 8.2l3.6 3.6M16.8 8.2l-3.6 3.6"
        stroke="#008"
        strokeWidth="0.35"
      />
    </>
  ),
  IT: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="10" height="20" fill="#008c45" />
      <rect x="20" width="10" height="20" fill="#cd212a" />
    </>
  ),
  KH: (
    <>
      {stripes(["#032ea1", 5], ["#e00025", 10], ["#032ea1", 5])}
      <path
        d="M9 14v-1.5h1.2V10l1.1-1.6L12.4 10v1h1.2V8.6L15 6.2l1.4 2.4V11h1.2v-1l1.1-1.6 1.1 1.6v2.5H21V14Z"
        fill="#fff"
      />
    </>
  ),
  MY: (
    <>
      {alternating("#c00", "#fff", 14)}
      <rect width="15" height="11.43" fill="#006" />
      <circle cx="6" cy="5.7" r="3.7" fill="#fc0" />
      <circle cx="7.3" cy="5.7" r="3.2" fill="#006" />
      <polygon points={star(9.8, 5.7, 2.5)} fill="#fc0" />
    </>
  ),
  PH: (
    <>
      {stripes(["#0038a8", 10], ["#ce1126", 10])}
      <path d="M0 0 17.3 10 0 20Z" fill="#fff" />
      <circle cx="5.8" cy="10" r="2" fill="#fcd116" />
      <path
        d="M5.8 6.6v6.8M2.4 10h6.8M3.4 7.6l4.8 4.8M8.2 7.6l-4.8 4.8"
        stroke="#fcd116"
        strokeWidth="0.7"
      />
      {[
        [1.8, 3.4],
        [1.8, 16.6],
        [13.6, 10],
      ].map(([x, y]) => (
        <polygon key={`${x}-${y}`} points={star(x!, y!, 1.2)} fill="#fcd116" />
      ))}
    </>
  ),
  TH: stripes(
    ["#a51931", 3.33],
    ["#f4f5f8", 3.33],
    ["#2d2a4a", 6.68],
    ["#f4f5f8", 3.33],
    ["#a51931", 3.33],
  ),
  US: (
    <>
      {alternating("#b31942", "#fff", 13)}
      <rect width="12.5" height="10.77" fill="#0a3161" />
      {[2, 4.3, 6.6, 8.9].flatMap((y, row) =>
        (row % 2 ? [3.2, 6.2, 9.2] : [1.8, 4.7, 7.6, 10.5]).map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" fill="#fff" />
        )),
      )}
    </>
  ),
  VN: (
    <>
      <rect width="30" height="20" fill="#da251d" />
      <polygon points={star(15, 10.4, 6)} fill="#ff0" />
    </>
  ),
};

/** Decorative: always show the country's name next to it. */
export function CountryFlag({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 30 20"
      className={cn(
        "h-5 w-[30px] shrink-0 rounded-[4px] bg-slate-100 shadow-sm ring-1 ring-black/10",
        className,
      )}
    >
      {FLAGS[code as SellingCountryCode]}
    </svg>
  );
}
