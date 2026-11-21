// Keep in sync with apps/api/src/modules/slabs/slab.catalog.ts.

import materials from "./materials.json";

export const COUNTRY_PORTS = {
  India: [
    "Mundra",
    "Kandla",
    "Nhava Sheva (JNPT)",
    "Chennai",
    "Kolkata",
    "Krishnapatnam",
    "Visakhapatnam",
    "Tuticorin",
  ],
  Brazil: [
    "Vitória",
    "Santos",
    "Rio de Janeiro",
    "Salvador",
    "Itajaí",
    "Paranaguá",
  ],
  Italy: [
    "Genoa",
    "La Spezia",
    "Livorno",
    "Marina di Carrara",
    "Venice",
    "Naples",
  ],
  Spain: ["Valencia", "Barcelona", "Algeciras", "Cartagena", "Bilbao"],
  Thailand: ["Laem Chabang", "Bangkok"],
  Vietnam: ["Ho Chi Minh City (Cat Lai)", "Hai Phong", "Da Nang", "Quy Nhon"],
  Indonesia: [
    "Jakarta (Tanjung Priok)",
    "Surabaya (Tanjung Perak)",
    "Semarang",
    "Belawan",
  ],
  Malaysia: ["Port Klang", "Tanjung Pelepas", "Penang"],
  Philippines: ["Manila", "Cebu", "Subic Bay"],
  Cambodia: ["Sihanoukville", "Phnom Penh"],
  China: ["Xiamen", "Shanghai", "Ningbo", "Qingdao", "Shenzhen"],
  USA: [
    "New York/New Jersey",
    "Savannah",
    "Houston",
    "Baltimore",
    "Long Beach",
  ],
} as const satisfies Record<string, readonly string[]>;

export type Country = keyof typeof COUNTRY_PORTS;

export const COUNTRIES = Object.keys(COUNTRY_PORTS) as [Country, ...Country[]];

export const PRODUCT_CATALOG = {
  "Natural Stone": ["Granite", "Quartzite", "Dolomite", "Marble", "Pegmatite"],
  "Engineered Products": ["Quartz", "Zero Silica Quartz", "Printed Quartz"],
  Sinks: ["Stainless Steel", "Handmade Stainless Steel", "Ceramic"],
} as const satisfies Record<string, readonly string[]>;

export type ProductCategory = keyof typeof PRODUCT_CATALOG;

// Surface finishes seen in the manager's materials list. Sinks have none.
export const FINISHES = [
  "Polished",
  "Honed",
  "Leathered",
  "Brushed",
  "Flamed",
  "Velvet",
  "Dual Finish",
] as const;

export type Finish = (typeof FINISHES)[number];

export function hasFinish(productCategory: string): boolean {
  return productCategory !== "Sinks";
}

export const PRODUCT_CATEGORIES = Object.keys(PRODUCT_CATALOG) as [
  ProductCategory,
  ...ProductCategory[],
];

// Generated from the manager's "MATERIALS LIST - ORIGINS" sheet:
// p = sub-product, n = material name, o = origin countries (empty = unknown).
type MaterialEntry = { p: string; n: string; o: string[] };

const MATERIALS = materials as MaterialEntry[];

/**
 * Materials for a sub-product, limited to a country when one is given.
 * Materials with no recorded origin are offered for every country.
 */
export function getMaterialOptions(
  product: string,
  country?: string,
): string[] {
  return MATERIALS.filter(
    (material) =>
      material.p === product &&
      (!country || material.o.length === 0 || material.o.includes(country)),
  ).map((material) => material.n);
}
