"use client";

import {
  DragEvent,
  FormEvent,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CloudUpload,
  CopyPlus,
  Gem,
  ImagePlus,
  Images,
  Maximize2,
  Package,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { toast } from "sonner";

/* eslint-disable @next/next/no-img-element -- local blob: preview URLs aren't supported by next/image */

import { createSlabListingSchema } from "@/lib/validations/slab";
import {
  COUNTRIES,
  COUNTRY_PORTS,
  PRODUCT_CATALOG,
  PRODUCT_CATEGORIES,
  type Country,
  type ProductCategory,
  FINISHES,
  getMaterialOptions,
  hasFinish,
  type Finish,
} from "@/lib/catalog/slab-catalog";
import { slabService, type SlabListing } from "@/services/slab.service";
import { authStorage } from "@/lib/auth/auth-storage";
import { LoadError } from "@/components/dashboard/LoadError";
import { NoCountryCard } from "@/components/dashboard/countries/NoCountryCard";
import { useMyCountries } from "@/components/dashboard/countries/use-my-countries";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { ChoiceTiles, FieldGroup } from "./_components/choice-tiles";
import { InventorySummary } from "./_components/inventory-summary";
import { SlabCountStepper } from "./_components/slab-count-stepper";
import {
  StepCard,
  StepProgress,
  type StepKey,
  type StepMeta,
  type StepState,
} from "./_components/step-flow";
import {
  FinishVisual,
  ProductVisual,
  SizeDiagram,
  ThicknessEdge,
} from "./_components/stone-visuals";
import {
  THICKNESS_INCHES,
  describeRange,
  metricThickness,
} from "./_components/units";

type SlabFormData = {
  country: Country | "";
  portOfLoading: string;
  productCategory: ProductCategory | "";
  product: string;
  material: string;
  finish: Finish | "";
  thickness: "2cm" | "3cm";
  slabsPerLot: string;
  lengthMin: string;
  lengthMax: string;
  widthMin: string;
  widthMax: string;
  unitPrice: string;
  colorCategory: "Dark" | "Light" | "White";
  veinPattern: "Long" | "Short";
};

const INITIAL_FORM_DATA: SlabFormData = {
  country: "",
  portOfLoading: "",
  productCategory: "",
  product: "",
  material: "",
  finish: "",
  thickness: "3cm",
  slabsPerLot: "",
  lengthMin: "",
  lengthMax: "",
  widthMin: "",
  widthMax: "",
  unitPrice: "",
  colorCategory: "Dark",
  veinPattern: "Long",
};

/** Every field, in the order the steps show them. */
const FIELD_ORDER = Object.keys(INITIAL_FORM_DATA) as (keyof SlabFormData)[];

/** Matches the "Every container holds 7 lots" rule and the database default. */
const LOTS_PER_CONTAINER = 7;

const THICKNESS_OPTIONS: {
  value: SlabFormData["thickness"];
  hint: string;
}[] = [
  { value: "2cm", hint: "10–12 slabs per lot" },
  { value: "3cm", hint: "5–8 slabs per lot" },
];

/** Swatch shown beside each color category. */
const COLOR_OPTIONS: {
  value: SlabFormData["colorCategory"];
  swatch: string;
  /** Larger stone tile for the appearance preview. */
  tile: string;
}[] = [
  {
    value: "Dark",
    swatch: "bg-gradient-to-br from-slate-600 to-slate-950",
    tile: "from-slate-700 via-slate-800 to-slate-950",
  },
  {
    value: "Light",
    swatch: "bg-gradient-to-br from-stone-200 to-stone-400",
    tile: "from-stone-100 via-stone-200 to-stone-300",
  },
  {
    value: "White",
    swatch: "bg-gradient-to-br from-white to-slate-200 ring-1 ring-slate-300",
    tile: "from-white via-slate-50 to-slate-200",
  },
];

const VEIN_OPTIONS: SlabFormData["veinPattern"][] = ["Long", "Short"];

const MAX_IMAGES = 8;
const MAX_IMAGE_SIZE_MB = 5;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const SLABS_PER_LOT_RANGE: Record<SlabFormData["thickness"], [number, number]> =
  {
    "2cm": [10, 12],
    "3cm": [5, 8],
  };

/** Shared look for inputs: white, thin border, soft ring on focus. Text stays 16 px on phones so iOS does not zoom in. */
const CONTROL_CLASS =
  "h-9 w-full rounded-lg border border-slate-300 bg-white pr-3 shadow-xs transition-[border-color,box-shadow] hover:border-slate-400 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 disabled:bg-slate-50 pointer-coarse:h-12";

const ERROR_CONTROL_CLASS =
  "border-rose-400 bg-rose-50/40 hover:border-rose-500 aria-invalid:border-rose-400 aria-invalid:ring-rose-500/15";

/** Photo tile button: 36 px with a mouse, 48 px on touch screens. */
const PHOTO_BUTTON_CLASS =
  "group/button flex size-9 items-center justify-center rounded-full outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-primary pointer-coarse:size-12";

/** The small white circle drawn inside a photo tile button. */
const PHOTO_CIRCLE_CLASS =
  "flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm group-hover/button:bg-white pointer-coarse:size-8";

function toNumber(value: string): number | undefined {
  if (value.trim() === "") {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isNaN(parsed) ? undefined : parsed;
}

const SQ_INCHES_PER_SQ_FOOT = 144;

/** Area of one slab face in square feet, from inch dimensions. */
function squareFeet(lengthIn?: number, widthIn?: number): number | undefined {
  if (
    lengthIn === undefined ||
    widthIn === undefined ||
    lengthIn <= 0 ||
    widthIn <= 0
  ) {
    return undefined;
  }

  return (lengthIn * widthIn) / SQ_INCHES_PER_SQ_FOOT;
}

/** "100–140", "100", or undefined when neither end is filled. */
function formatRange(min: string, max: string): string | undefined {
  const low = min.trim();
  const high = max.trim();

  if (low && high) {
    return low === high ? low : `${low}–${high}`;
  }

  return low || high || undefined;
}

/** The material dropdowns, in the order a vendor fills them. */
const CASCADE = [
  "country",
  "portOfLoading",
  "productCategory",
  "product",
  "material",
  "finish",
] as const;

type CascadeField = (typeof CASCADE)[number];

function cascadeOptions(
  field: CascadeField,
  data: SlabFormData,
): readonly string[] {
  switch (field) {
    case "country":
      return COUNTRIES;
    case "portOfLoading":
      return data.country ? COUNTRY_PORTS[data.country] : [];
    case "productCategory":
      return PRODUCT_CATEGORIES;
    case "product":
      return data.productCategory ? PRODUCT_CATALOG[data.productCategory] : [];
    case "material":
      return data.product
        ? getMaterialOptions(data.product, data.country || undefined)
        : [];
    case "finish":
      return data.productCategory && hasFinish(data.productCategory)
        ? FINISHES
        : [];
  }
}

/**
 * After `after` is picked, fills each later dropdown that has only one
 * choice, and returns the next empty dropdown to open for the vendor.
 */
function advanceCascade(
  data: SlabFormData,
  after: CascadeField,
): { data: SlabFormData; next?: CascadeField } {
  let result = data;

  for (const field of CASCADE.slice(CASCADE.indexOf(after) + 1)) {
    if (result[field]) {
      continue;
    }

    const options = cascadeOptions(field, result);

    if (options.length === 1) {
      result = { ...result, [field]: options[0] } as SlabFormData;
    } else if (options.length > 1) {
      return { data: result, next: field };
    }
  }

  return { data: result };
}

/** First material choice that is empty and has something to pick. */
function firstEmptyField(data: SlabFormData): CascadeField | null {
  return (
    CASCADE.find(
      (field) => !data[field] && cascadeOptions(field, data).length > 0,
    ) ?? null
  );
}

const isCascadeField = (field: string): field is CascadeField =>
  (CASCADE as readonly string[]).includes(field);

const LAST_LOT_KEY = "slabtrade_last_lot";

/** Last lot is saved per vendor, so a shared browser doesn't mix them up. */
function lastLotStorageKey(): string | null {
  const user = authStorage.getUser();

  return user ? `${LAST_LOT_KEY}:${user.id}` : null;
}

const pickOneOf = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T | "",
): T | "" =>
  typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;

const asText = (value: unknown): string =>
  typeof value === "string" ? value : "";

const DRAFT_KEY = "slabtrade_upload_draft";

/** The lot being typed, saved per vendor so a refresh or error loses nothing. */
function draftStorageKey(): string | null {
  const user = authStorage.getUser();

  return user ? `${DRAFT_KEY}:${user.id}` : null;
}

function sameLot(a: SlabFormData, b: SlabFormData): boolean {
  return (Object.keys(a) as (keyof SlabFormData)[]).every(
    (key) => a[key] === b[key],
  );
}

/** A new lot. With one allowed country there is nothing to pick, so it's set. */
function emptyLot(allowed: readonly Country[]): SlabFormData {
  return {
    ...INITIAL_FORM_DATA,
    country: allowed.length === 1 ? (allowed[0] ?? "") : "",
  };
}

/**
 * Drops a country the vendor can't use, and what depends on it. Drafts, the
 * last lot and copies can all be older than the vendor's current access.
 */
function toAllowedLot(
  lot: SlabFormData,
  allowed: readonly Country[],
): SlabFormData {
  if (lot.country && allowed.includes(lot.country)) {
    return lot;
  }

  const { country } = emptyLot(allowed);

  return lot.country
    ? { ...lot, country, portOfLoading: "", material: "" }
    : { ...lot, country };
}

/** Builds form values from saved data, ignoring anything malformed. */
function toLot(saved: Record<string, unknown>): SlabFormData {
  return {
    country: pickOneOf(saved.country, COUNTRIES, ""),
    portOfLoading: asText(saved.portOfLoading),
    productCategory: pickOneOf(saved.productCategory, PRODUCT_CATEGORIES, ""),
    product: asText(saved.product),
    material: asText(saved.material),
    finish: pickOneOf(saved.finish, FINISHES, ""),
    thickness:
      pickOneOf(saved.thickness, ["2cm", "3cm"] as const, "3cm") || "3cm",
    slabsPerLot: asText(saved.slabsPerLot),
    lengthMin: asText(saved.lengthMin),
    lengthMax: asText(saved.lengthMax),
    widthMin: asText(saved.widthMin),
    widthMax: asText(saved.widthMax),
    unitPrice: asText(saved.unitPrice),
    colorCategory:
      pickOneOf(
        saved.colorCategory,
        ["Dark", "Light", "White"] as const,
        "Dark",
      ) || "Dark",
    veinPattern:
      pickOneOf(saved.veinPattern, ["Long", "Short"] as const, "Long") ||
      "Long",
  };
}

/**
 * Reads a saved lot. The last-lot quick fill needs a country and product;
 * a draft can be partly filled in.
 */
function loadLot(
  key: string | null,
  requireComplete: boolean,
): SlabFormData | null {
  if (!key) {
    return null;
  }

  try {
    const raw = localStorage.getItem(key);

    if (!raw) {
      return null;
    }

    const lot = toLot(JSON.parse(raw) as Record<string, unknown>);

    return !requireComplete || (lot.country && lot.product) ? lot : null;
  } catch {
    return null;
  }
}

/** Form values copied from an existing listing, for "Duplicate". */
function lotFromListing(listing: SlabListing): SlabFormData {
  const lot = toLot({
    ...listing,
    material: listing.materialName,
    slabsPerLot: String(listing.slabsPerLot),
    lengthMin: String(listing.lengthMin),
    lengthMax: String(listing.lengthMax),
    widthMin: String(listing.widthMin),
    widthMax: String(listing.widthMax),
    unitPrice: String(listing.unitPrice),
  });

  // Older listings store the sub-product as the material name.
  const materials = lot.product
    ? getMaterialOptions(lot.product, lot.country || undefined)
    : [];

  return {
    ...lot,
    material: materials.includes(lot.material) ? lot.material : "",
  };
}

/** The form values as the validation schema expects them. */
function toPayload(formData: SlabFormData) {
  return {
    country: formData.country || undefined,
    productCategory: formData.productCategory || undefined,
    product: formData.product || undefined,
    material: formData.material || undefined,
    finish: formData.finish || undefined,
    thickness: formData.thickness,
    slabsPerLot: toNumber(formData.slabsPerLot),
    lengthMin: toNumber(formData.lengthMin),
    lengthMax: toNumber(formData.lengthMax),
    widthMin: toNumber(formData.widthMin),
    widthMax: toNumber(formData.widthMax),
    unitPrice: toNumber(formData.unitPrice),
    colorCategory: formData.colorCategory,
    veinPattern: formData.veinPattern,
    portOfLoading: formData.portOfLoading || undefined,
  };
}

/** Which step card holds each field, to scroll to the first error. */
const FIELD_SECTION: Record<keyof SlabFormData, string> = {
  productCategory: "upload-material",
  product: "upload-material",
  material: "upload-material",
  country: "upload-material",
  portOfLoading: "upload-material",
  finish: "upload-material",
  thickness: "upload-lot",
  slabsPerLot: "upload-lot",
  lengthMin: "upload-size",
  lengthMax: "upload-size",
  widthMin: "upload-size",
  widthMax: "upload-size",
  unitPrice: "upload-price",
  colorCategory: "upload-more",
  veinPattern: "upload-more",
};

/** The steps, in order. Ids match the top card's step links. */
const STEPS: readonly StepMeta[] = [
  {
    key: "material",
    id: "upload-material",
    label: "Material",
    title: "Material",
    description: "Where the stone ships from and what it is.",
    icon: Gem,
    optional: false,
  },
  {
    key: "lot",
    id: "upload-lot",
    label: "Lot",
    title: "Thickness & lot size",
    description: "How thick the slabs are and how many make up one lot.",
    icon: Package,
    optional: false,
  },
  {
    key: "size",
    id: "upload-size",
    label: "Size",
    title: "Slab size",
    description: "Slabs in a lot vary in size. Enter the range in inches.",
    icon: Ruler,
    optional: false,
  },
  {
    key: "price",
    id: "upload-price",
    label: "Price",
    title: "Price & photos",
    description: "Set your price and show buyers the actual slabs.",
    icon: Tag,
    optional: false,
  },
  {
    key: "details",
    id: "upload-more",
    label: "Details",
    title: "Color & vein",
    description:
      "Helps buyers find the look they want. Change these if the preset doesn't match your slabs.",
    icon: SlidersHorizontal,
    optional: true,
  },
];

const STEP_BY_KEY = Object.fromEntries(
  STEPS.map((step) => [step.key, step]),
) as Record<StepKey, StepMeta>;

/**
 * Which required details of each step are filled in. Drives the top card's
 * ring, the step states and the preview's progress bar.
 */
function stepChecks(data: SlabFormData) {
  const filled = (value: string) => value.trim() !== "";
  const materialOptions = data.product
    ? getMaterialOptions(data.product, data.country || undefined)
    : [];
  const finishEnabled =
    !!data.productCategory && hasFinish(data.productCategory);

  return {
    material: [
      filled(data.country),
      filled(data.portOfLoading),
      filled(data.productCategory),
      filled(data.product),
      ...(materialOptions.length > 0 ? [filled(data.material)] : []),
      ...(finishEnabled ? [filled(data.finish)] : []),
    ],
    lot: [filled(data.slabsPerLot)],
    size: [
      filled(data.lengthMin),
      filled(data.lengthMax),
      filled(data.widthMin),
      filled(data.widthMax),
    ],
    price: [filled(data.unitPrice)],
  };
}

/** First required step that isn't filled in yet. */
function firstIncompleteStep(data: SlabFormData): StepKey | undefined {
  const checks = stepChecks(data);

  return (["material", "lot", "size", "price"] as const).find(
    (key) => !checks[key].every(Boolean),
  );
}

/**
 * Valid values for every field. One step is checked by putting its fields
 * into these, because the schema's rules that compare fields (material,
 * finish, min ≤ max, slab count) only run once everything else is valid.
 */
const VALID_LOT: ReturnType<typeof toPayload> = {
  country: "India",
  portOfLoading: "Mundra",
  productCategory: "Sinks",
  product: "Stainless Steel",
  material: undefined,
  finish: undefined,
  thickness: "3cm",
  slabsPerLot: 6,
  lengthMin: 110,
  lengthMax: 110,
  widthMin: 60,
  widthMax: 60,
  unitPrice: 1,
  colorCategory: "Dark",
  veinPattern: "Long",
};

/** Problems with one step's fields, using the same schema as the upload. */
function stepErrors(
  data: SlabFormData,
  stepId: string,
): Partial<Record<keyof SlabFormData, string>> {
  const fields = FIELD_ORDER.filter((field) => FIELD_SECTION[field] === stepId);
  const payload = toPayload(data);
  const result = createSlabListingSchema.safeParse({
    ...VALID_LOT,
    ...Object.fromEntries(fields.map((field) => [field, payload[field]])),
  });
  const found: Partial<Record<keyof SlabFormData, string>> = {};

  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof SlabFormData;

      if (fields.includes(field) && !found[field]) {
        found[field] = issue.message;
      }
    }
  }

  return found;
}

/** The control to focus for a field with a problem. */
function fieldSelector(field: keyof SlabFormData): string {
  if (isCascadeField(field)) {
    return `#pick-${field}-toggle`;
  }

  return field === "slabsPerLot" ? "#slabsPerLot-more" : `#${field}`;
}

function saveLastLot(lot: SlabFormData) {
  const key = lastLotStorageKey();

  if (!key) {
    return;
  }

  try {
    localStorage.setItem(key, JSON.stringify(lot));
  } catch {
    // Storage full or blocked: the quick fill is a convenience, so skip it.
  }
}

export default function UploadSlabsPage() {
  const { data, failed, reload } = useMyCountries();
  // Same array until the countries really change, so the form's effects don't
  // run again after every poll.
  const key = data?.countries.map((item) => item.catalogName).join("|");
  const allowed = useMemo(
    () => (key ? (key.split("|") as Country[]) : []),
    [key],
  );

  if (!data) {
    return failed ? (
      <LoadError
        message="Couldn't load the countries you can sell from."
        onRetry={reload}
      />
    ) : (
      <div className="mx-auto max-w-7xl space-y-6" aria-label="Loading">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return allowed.length === 0 ? (
    <NoCountryCard />
  ) : (
    <UploadSlabsForm allowed={allowed} />
  );
}

/** `allowed`: the countries this vendor can sell from, never empty. */
function UploadSlabsForm({ allowed }: { allowed: readonly Country[] }) {
  const router = useRouter();
  const startField: CascadeField =
    allowed.length === 1 ? "portOfLoading" : "country";

  const [formData, setFormData] = useState<SlabFormData>(() =>
    emptyLot(allowed),
  );

  const [errors, setErrors] = useState<
    Partial<Record<keyof SlabFormData, string>>
  >({});

  const [loading, setLoading] = useState(false);
  // Which button sent the form, for its spinner.
  const [submitting, setSubmitting] = useState<"create" | "another" | null>(
    null,
  );
  // Which step is open; only one at a time.
  const [openStep, setOpenStep] = useState<StepKey | null>("material");
  // Color and vein always have a value, so this records whether the vendor
  // went through that step or skipped it.
  const [detailsState, setDetailsState] = useState<StepState>("todo");
  const reduceMotion = useReducedMotion();
  // The vendor's own listings, for the top card. Null while loading.
  const [myListings, setMyListings] = useState<SlabListing[] | null>(null);
  const [listingsFailed, setListingsFailed] = useState(false);
  // Bumped to load the listings again, e.g. after an upload.
  const [listingsVersion, setListingsVersion] = useState(0);

  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [images]);

  const handleAddImages = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) {
      return;
    }

    const incoming = Array.from(fileList);
    const accepted: File[] = [];

    for (const file of incoming) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error("Unsupported file type", {
          description: `${file.name} must be a JPEG, PNG, or WebP image.`,
        });
        continue;
      }

      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        toast.error("Image too large", {
          description: `${file.name} must be smaller than ${MAX_IMAGE_SIZE_MB}MB.`,
        });
        continue;
      }

      accepted.push(file);
    }

    setImages((previous) => {
      const combined = [...previous, ...accepted];

      if (combined.length > MAX_IMAGES) {
        toast.error("Too many images", {
          description: `You can upload up to ${MAX_IMAGES} images per lot.`,
        });
      }

      return combined.slice(0, MAX_IMAGES);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Which photo is open in the full-screen viewer, and which one the live
  // preview card is showing.
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);

  const handleRemoveImage = (index: number) => {
    const remaining = images.length - 1;

    setImages((previous) => previous.filter((_, i) => i !== index));
    setViewerIndex((current) =>
      current === null || remaining <= 0
        ? null
        : Math.min(current, remaining - 1),
    );
  };

  // The first photo is the listing's cover, so moving one to the front
  // makes it the cover.
  const handleMakeCover = (index: number) => {
    setImages((previous) => {
      const chosen = previous[index];

      return chosen
        ? [chosen, ...previous.filter((_, i) => i !== index)]
        : previous;
    });
    setPreviewIndex(0);
    setViewerIndex((current) => (current === null ? null : 0));
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    if (!loading) {
      setDragging(true);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);

    if (!loading) {
      handleAddImages(event.dataTransfer.files);
    }
  };

  const handleChange = <Field extends keyof SlabFormData>(
    field: Field,
    value: SlabFormData[Field],
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  };

  // Which material choice is open. Picking one opens the next empty one,
  // so the vendor clicks once per field.
  const [openField, setOpenField] = useState<CascadeField | null>(startField);

  /**
   * Focuses an element once React has drawn it, and scrolls it up when it
   * sits low on the screen or off it, after the step has slid open.
   */
  const focusAndReveal = (
    selector: string,
    block: ScrollLogicalPosition = "start",
  ) => {
    window.setTimeout(() => {
      const element = document.querySelector<HTMLElement>(selector);

      element?.focus({ preventScroll: true });
      window.setTimeout(
        () => {
          if (!element?.isConnected) {
            return;
          }

          const { top, bottom } = element.getBoundingClientRect();

          if (top < 16 || bottom > window.innerHeight * 0.75) {
            element.scrollIntoView({
              behavior: reduceMotion ? "auto" : "smooth",
              block,
            });
          }
        },
        reduceMotion ? 0 : 280,
      );
    }, 30);
  };

  /** Opens a step on its own, Material with its first empty choice. */
  const openStepAt = (key: StepKey) => {
    setOpenStep(key);

    if (key === "material" && openField === null) {
      setOpenField(firstEmptyField(formData));
    }

    focusAndReveal(`#${STEP_BY_KEY[key].id}-header`);
  };

  /** Opens a saved, copied or quick-filled lot at its first missing step. */
  const openLot = (lot: SlabFormData) => {
    setOpenStep(firstIncompleteStep(lot) ?? "price");
    setOpenField(firstEmptyField(lot));
  };

  // The vendor's last uploaded lot, offered as a one-click fill.
  const [lastLot, setLastLot] = useState<SlabFormData | null>(null);
  const [quickFillHidden, setQuickFillHidden] = useState(false);

  // Set once a draft or duplicated lot has been loaded, so the first empty
  // render doesn't overwrite the saved draft.
  const draftReady = useRef(false);
  const startedUp = useRef(false);

  useEffect(() => {
    if (startedUp.current) {
      return;
    }

    startedUp.current = true;
    setLastLot(loadLot(lastLotStorageKey(), true));

    const duplicateId = new URLSearchParams(window.location.search).get(
      "duplicate",
    );

    if (duplicateId) {
      window.history.replaceState(null, "", window.location.pathname);
      void copyFromListing(duplicateId).finally(() => {
        draftReady.current = true;
      });

      return;
    }

    const saved = loadLot(draftStorageKey(), false);
    const draft = saved && toAllowedLot(saved, allowed);

    if (draft && !sameLot(draft, emptyLot(allowed))) {
      setFormData(draft);
      openLot(draft);
      toast.info("We kept your unsaved lot", {
        description: "Everything you typed is back. Photos need adding again.",
        duration: 8000,
        action: {
          label: "Start over",
          onClick: () => {
            setFormData(emptyLot(allowed));
            setOpenStep("material");
            setOpenField(startField);
          },
        },
      });
    }

    draftReady.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start-up only; later access changes are handled below
  }, []);

  // The vendor's own listings, for the counts in the top card.
  useEffect(() => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    let cancelled = false;

    slabService
      .getMySlabListings(accessToken)
      .then((response) => {
        if (!cancelled) {
          setMyListings(response.data);
        }
      })
      .catch(() => {
        // The top card offers a retry.
        if (!cancelled) {
          setListingsFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [listingsVersion]);

  const reloadListings = () => {
    setListingsFailed(false);
    setMyListings(null);
    setListingsVersion((version) => version + 1);
  };

  useEffect(() => {
    const key = draftStorageKey();

    if (!draftReady.current || !key) {
      return;
    }

    try {
      if (sameLot(formData, emptyLot(allowed))) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(formData));
      }
    } catch {
      // Storage full or blocked: the draft is a safety net, so skip it.
    }
  }, [formData, allowed]);

  // An admin approved or revoked a country while this page was open.
  const usedAllowed = useRef(allowed);

  useEffect(() => {
    if (usedAllowed.current === allowed) {
      return;
    }

    usedAllowed.current = allowed;

    if (formData.country && !allowed.includes(formData.country)) {
      toast.warning(`You can't sell from ${formData.country} any more`, {
        description: "Pick another country. The rest of the lot is kept.",
      });
      setFormData(toAllowedLot(formData, allowed));
      setOpenStep("material");
      setOpenField(startField);
    }
  }, [allowed, formData, startField]);

  const copyFromListing = async (id: string) => {
    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return;
    }

    try {
      const response = await slabService.getMySlabListings(accessToken);
      const listing = response.data.find((item) => item.id === id);

      if (!listing) {
        toast.error("Couldn't find that slab to copy", {
          description: "It may have been removed. Start a new lot instead.",
        });
        return;
      }

      const copied = lotFromListing(listing);
      const lot = toAllowedLot(copied, allowed);

      setFormData(lot);
      // Same as openLot, written out so this function only uses setters.
      setOpenStep(firstIncompleteStep(lot) ?? "price");
      setOpenField(firstEmptyField(lot));
      setErrors({});
      setQuickFillHidden(true);
      toast.success(`Copied from ${listing.materialName}`, {
        description:
          copied.country && lot.country !== copied.country
            ? `You can't sell from ${copied.country}, so check the country and port.`
            : "Photos aren't copied. Check the details, add photos, and save.",
      });
    } catch (error) {
      toast.error("Couldn't load the slab to copy", {
        description:
          error instanceof Error ? error.message : "Something went wrong.",
      });
    }
  };

  const handleCascadeOpen = (field: CascadeField, open: boolean) => {
    setOpenField((current) =>
      open ? field : current === field ? null : current,
    );
  };

  // Applies a pick in the material dropdowns: fills single-choice dropdowns
  // after it, clears errors on what changed, and opens the next empty one.
  const applyCascade = (data: SlabFormData, after: CascadeField) => {
    const { data: next, next: fieldToOpen } = advanceCascade(data, after);

    setFormData(next);
    setErrors((previous) => {
      const cleared = { ...previous, [after]: undefined };

      for (const field of CASCADE) {
        if (next[field] !== formData[field]) {
          cleared[field] = undefined;
        }
      }

      return cleared;
    });

    // Open the next empty choice. With none left, Material is complete, so
    // point at its Continue button. The picked tile closes, so focus moves.
    setOpenField(fieldToOpen ?? null);
    focusAndReveal(
      fieldToOpen ? `#pick-${fieldToOpen}-toggle` : "#upload-material-continue",
    );
  };

  // Changing a parent dropdown clears the child, since its options change.
  // Materials depend on the country too, so a new country clears the material.
  const handleCountryChange = (country: Country) => {
    applyCascade(
      { ...formData, country, portOfLoading: "", material: "" },
      "country",
    );
  };

  const handleProductCategoryChange = (productCategory: ProductCategory) => {
    applyCascade(
      {
        ...formData,
        productCategory,
        product: "",
        material: "",
        finish: hasFinish(productCategory) ? formData.finish : "",
      },
      "productCategory",
    );
  };

  const handleProductChange = (product: string) => {
    applyCascade({ ...formData, product, material: "" }, "product");
  };

  const handleMaterialChange = (material: string) => {
    applyCascade({ ...formData, material }, "material");
  };

  const handlePortChange = (portOfLoading: string) => {
    applyCascade({ ...formData, portOfLoading }, "portOfLoading");
  };

  const handleFinishChange = (finish: Finish) => {
    applyCascade({ ...formData, finish }, "finish");
  };

  // Each thickness has its own slab-count range, so a new thickness clears
  // a count that is outside the new range.
  const handleThicknessChange = (thickness: SlabFormData["thickness"]) => {
    const [min, max] = SLABS_PER_LOT_RANGE[thickness];
    const count = toNumber(formData.slabsPerLot);
    const stillValid = count !== undefined && count >= min && count <= max;

    setFormData((previous) => ({
      ...previous,
      thickness,
      slabsPerLot: stillValid ? previous.slabsPerLot : "",
    }));
    setErrors((previous) => ({
      ...previous,
      thickness: undefined,
      slabsPerLot: undefined,
    }));
  };

  const handleQuickFill = () => {
    if (!lastLot) {
      return;
    }

    const before = formData;

    setFormData(lastLot);
    openLot(lastLot);
    setErrors({});
    setQuickFillHidden(true);

    toast.success("Filled in from your last lot", {
      description: "Change anything that's different, add photos, and upload.",
      action: {
        label: "Undo",
        onClick: () => {
          setFormData(before);
          setQuickFillHidden(false);
        },
      },
    });
  };

  const materialOptions = formData.product
    ? getMaterialOptions(formData.product, formData.country || undefined)
    : [];

  const finishEnabled =
    !!formData.productCategory && hasFinish(formData.productCategory);

  // Checks one typed field when the vendor leaves it, without flagging
  // fields they haven't reached yet.
  const validateField = (field: keyof SlabFormData) => {
    if (!formData[field]) {
      return;
    }

    const result = createSlabListingSchema.safeParse(toPayload(formData));
    const issue = result.success
      ? undefined
      : result.error.issues.find((item) => item.path[0] === field);

    setErrors((previous) => ({ ...previous, [field]: issue?.message }));
  };

  const validateForm = (): boolean => {
    const result = createSlabListingSchema.safeParse(toPayload(formData));

    if (!result.success) {
      const fieldErrors: Partial<Record<keyof SlabFormData, string>> = {};

      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof SlabFormData;

        if (field && !fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      });

      setErrors(fieldErrors);

      // Open the step with the first problem, in the order the steps show
      // them, and point at it.
      const firstField = FIELD_ORDER.find((field) => fieldErrors[field]);
      const step = firstField
        ? STEPS.find((item) => item.id === FIELD_SECTION[firstField])
        : undefined;

      if (firstField && step) {
        setOpenStep(step.key);

        if (isCascadeField(firstField)) {
          setOpenField(firstField);
        }

        focusAndReveal(fieldSelector(firstField), "center");
      }

      toast.error("Please check the form", {
        description:
          (firstField && fieldErrors[firstField]) ??
          "Some fields need your attention.",
      });

      return false;
    }

    setErrors({});

    return true;
  };

  const handleReset = () => {
    setFormData(emptyLot(allowed));
    setErrors({});
    setImages([]);
    setOpenStep("material");
    setOpenField(startField);
    setDetailsState("todo");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const submitter = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const addAnother = submitter?.value === "another";

    setLoading(true);
    setSubmitting(addAnother ? "another" : "create");

    try {
      if (!validateForm()) {
        return;
      }

      const accessToken = authStorage.getAccessToken();

      if (!accessToken) {
        toast.error("Authentication required", {
          description: "Please sign in again.",
        });

        return;
      }

      const response = await slabService.createSlabListing(
        {
          country: formData.country as Country,
          productCategory: formData.productCategory as ProductCategory,
          product: formData.product,
          material: formData.material || undefined,
          finish: formData.finish || undefined,
          thickness: formData.thickness,
          slabsPerLot: Number(formData.slabsPerLot),
          lengthMin: Number(formData.lengthMin),
          lengthMax: Number(formData.lengthMax),
          widthMin: Number(formData.widthMin),
          widthMax: Number(formData.widthMax),
          unitPrice: Number(formData.unitPrice),
          colorCategory: formData.colorCategory,
          veinPattern: formData.veinPattern,
          portOfLoading: formData.portOfLoading,
          images,
        },
        accessToken,
      );

      // Offer this lot as the quick fill for the next upload.
      saveLastLot(formData);
      setLastLot(formData);
      // The top card's counts include the new lot.
      setListingsVersion((version) => version + 1);

      const viewMySlabs = {
        label: "View my slabs",
        onClick: () => router.push("/vendor/my-slabs"),
      };

      if (addAnother) {
        // Keep everything that is usually the same for the next lot;
        // only the price and photos change.
        setFormData((previous) => ({ ...previous, unitPrice: "" }));
        setImages([]);
        setErrors({});
        setQuickFillHidden(true);

        toast.success("Saved. Ready for the next lot", {
          description: `${response.data.materialName} is waiting for admin approval. Product, material and size are kept; add the price and photos.`,
          action: viewMySlabs,
        });

        setOpenStep("price");
        focusAndReveal("#unitPrice", "center");
      } else {
        toast.success("Slab lot uploaded", {
          description: `${response.data.materialName} is waiting for admin approval, then buyers will see it.`,
          action: viewMySlabs,
        });
        setQuickFillHidden(false);
        handleReset();
      }
    } catch (error) {
      // Nothing is cleared on an error, so the vendor can fix and resend.
      toast.error("Failed to upload slab lot", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong while uploading.",
      });
    } finally {
      setLoading(false);
      setSubmitting(null);
    }
  };

  const [slabsMin, slabsMax] = SLABS_PER_LOT_RANGE[formData.thickness];

  const areaMin = squareFeet(
    toNumber(formData.lengthMin),
    toNumber(formData.widthMin),
  );
  const areaMax = squareFeet(
    toNumber(formData.lengthMax),
    toNumber(formData.widthMax),
  );
  const areaLabel =
    areaMin !== undefined && areaMax !== undefined
      ? areaMin.toFixed(1) === areaMax.toFixed(1)
        ? `${areaMin.toFixed(1)} sq ft`
        : `${areaMin.toFixed(1)}–${areaMax.toFixed(1)} sq ft`
      : undefined;

  // Progress for the banner ring, step links and preview.
  const {
    material: materialChecks,
    lot: lotChecks,
    size: sizeChecks,
    price: priceChecks,
  } = stepChecks(formData);

  const allChecks = [
    ...materialChecks,
    ...lotChecks,
    ...sizeChecks,
    ...priceChecks,
  ];
  const doneCount = allChecks.filter(Boolean).length;
  const progress = Math.round((doneCount / allChecks.length) * 100);

  const materialDone = materialChecks.every(Boolean);
  const lotDone = lotChecks.every(Boolean);
  const sizeDone = sizeChecks.every(Boolean);
  const priceDone = priceChecks.every(Boolean);

  const lengthLabel = formatRange(formData.lengthMin, formData.lengthMax);
  const widthLabel = formatRange(formData.widthMin, formData.widthMax);
  const sizeLabel =
    lengthLabel || widthLabel
      ? `${lengthLabel ?? "—"} × ${widthLabel ?? "—"} in`
      : undefined;

  const priceValue = toNumber(formData.unitPrice);
  const priceLabel =
    priceValue !== undefined && priceValue > 0
      ? `$${priceValue.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : undefined;

  const previewTitle = formData.material || formData.product || "New slab lot";
  const previewSubtitle = [
    formData.finish,
    formData.colorCategory,
    `${formData.veinPattern} vein`,
  ]
    .filter(Boolean)
    .join(" · ");

  const lengthText = describeRange(
    toNumber(formData.lengthMin),
    toNumber(formData.lengthMax),
  );
  const widthText = describeRange(
    toNumber(formData.widthMin),
    toNumber(formData.widthMax),
  );

  // Step states for the progress bar and step headers.
  const stepStates: Record<StepKey, StepState> = {
    material: materialDone ? "done" : "todo",
    lot: lotDone ? "done" : "todo",
    size: sizeDone ? "done" : "todo",
    price: priceDone ? "done" : "todo",
    details: detailsState,
  };

  const countText = (checks: boolean[]) => {
    const count = checks.filter(Boolean).length;

    return count === 0 ? "Not started" : `${count} of ${checks.length} filled`;
  };

  const todoText: Record<StepKey, string> = {
    material: countText(materialChecks),
    lot: countText(lotChecks),
    size: countText(sizeChecks),
    price: countText(priceChecks),
    details: "Optional",
  };

  const photoCount = images.length;
  const summaries: Record<StepKey, string | undefined> = {
    material:
      [
        formData.material || formData.product,
        formData.finish,
        formData.country &&
          [formData.country, formData.portOfLoading]
            .filter(Boolean)
            .join(" · "),
      ]
        .filter(Boolean)
        .join(" · ") || undefined,
    lot: [
      `${THICKNESS_INCHES[formData.thickness]} (${metricThickness(formData.thickness)})`,
      formData.slabsPerLot && `${formData.slabsPerLot} slabs per lot`,
    ]
      .filter(Boolean)
      .join(" · "),
    size: [sizeLabel, areaLabel].filter(Boolean).join(" · ") || undefined,
    price: [
      priceLabel,
      photoCount > 0
        ? `${photoCount} ${photoCount === 1 ? "photo" : "photos"}`
        : "No photos",
    ]
      .filter(Boolean)
      .join(" · "),
    details: `${formData.colorCategory} · ${formData.veinPattern} vein`,
  };

  const stepHasError = (stepId: string) =>
    FIELD_ORDER.some(
      (field) => errors[field] && FIELD_SECTION[field] === stepId,
    );

  const toggleStep = (key: StepKey) => {
    if (openStep === key) {
      setOpenStep(null);
    } else {
      openStepAt(key);
    }
  };

  /** The next step still to do after this one, going round to the start. */
  const nextStepAfter = (from: StepKey): StepKey | undefined => {
    const order = STEPS.map((step) => step.key);
    const at = order.indexOf(from);

    return [...order.slice(at + 1), ...order.slice(0, at)].find(
      (key) => stepStates[key] === "todo",
    );
  };

  // Says where the button goes, e.g. "Next: Slab size". "Done" when every
  // step is finished, since the button then points at Upload.
  const continueLabel = (from: StepKey) => {
    const next = nextStepAfter(from);

    return next ? `Next: ${STEP_BY_KEY[next].title}` : "Done";
  };

  /** Opens the next step still to do, or points at Upload when none is left. */
  const goToNextStep = (from: StepKey) => {
    const next = nextStepAfter(from);

    if (next) {
      openStepAt(next);
      return;
    }

    setOpenStep(null);
    focusAndReveal("form aside button[value='create']", "center");
  };

  // Required steps check their own fields with the upload's rules before
  // moving on. The optional step never blocks.
  const handleContinue = (key: StepKey) => {
    if (key === "details") {
      setDetailsState("done");
    } else {
      const found = stepErrors(formData, STEP_BY_KEY[key].id);
      const first = FIELD_ORDER.find((field) => found[field]);

      if (first) {
        setErrors((previous) => ({ ...previous, ...found }));

        if (isCascadeField(first)) {
          setOpenField(first);
        }

        focusAndReveal(fieldSelector(first), "center");
        return;
      }
    }

    goToNextStep(key);
  };

  const handleSkipDetails = () => {
    setDetailsState("skipped");
    goToNextStep("details");
  };

  // Tiles report every click. Picking the current value again only closes
  // its list, so it doesn't clear the choices that depend on it.
  const pickOnce =
    (current: string, handler: (value: string) => void) => (value: string) => {
      if (value === current) {
        setOpenField(null);
        return;
      }

      handler(value);
    };

  const tileColumns = "grid-cols-2 @lg:grid-cols-3 @3xl:grid-cols-4";

  const stepBodies: Record<StepKey, ReactNode> = {
    material: (
      <>
        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <FieldGroup
            id="pick-country"
            label="Country"
            required
            value={formData.country}
            // With one country there is nothing to pick: shown as plain text.
            unavailable={allowed.length === 1 ? allowed[0] : undefined}
            expanded={openField === "country"}
            onToggle={(open) => handleCascadeOpen("country", open)}
            error={errors.country}
          >
            <ChoiceTiles
              label="Country"
              noun="countries"
              size="sm"
              className={tileColumns}
              choices={allowed.map((country) => ({
                value: country,
                label: country,
                hint: `${COUNTRY_PORTS[country].length} ports`,
              }))}
              value={formData.country}
              onSelect={pickOnce(formData.country, (value) =>
                handleCountryChange(value as Country),
              )}
              disabled={loading}
              inputClassName={CONTROL_CLASS}
            />
          </FieldGroup>

          <FieldGroup
            id="pick-portOfLoading"
            label="Port of loading"
            required
            value={formData.portOfLoading}
            unavailable={formData.country ? undefined : "Pick a country first"}
            expanded={openField === "portOfLoading"}
            onToggle={(open) => handleCascadeOpen("portOfLoading", open)}
            error={errors.portOfLoading}
          >
            <ChoiceTiles
              label="Port of loading"
              noun="ports"
              size="sm"
              className={tileColumns}
              choices={(formData.country
                ? COUNTRY_PORTS[formData.country]
                : []
              ).map((port) => ({ value: port, label: port }))}
              value={formData.portOfLoading}
              onSelect={pickOnce(formData.portOfLoading, handlePortChange)}
              disabled={loading}
              inputClassName={CONTROL_CLASS}
            />
          </FieldGroup>

          <FieldGroup
            id="pick-productCategory"
            label="Product"
            required
            value={formData.productCategory}
            thumb={
              formData.productCategory ? (
                <ProductVisual category={formData.productCategory} />
              ) : undefined
            }
            expanded={openField === "productCategory"}
            onToggle={(open) => handleCascadeOpen("productCategory", open)}
            error={errors.productCategory}
          >
            <ChoiceTiles
              label="Product"
              noun="products"
              size="lg"
              className="grid-cols-2 @3xl:grid-cols-3"
              choices={PRODUCT_CATEGORIES.map((category) => ({
                value: category,
                label: category,
                hint: PRODUCT_CATALOG[category].join(", "),
                visual: <ProductVisual category={category} />,
              }))}
              value={formData.productCategory}
              onSelect={pickOnce(formData.productCategory, (value) =>
                handleProductCategoryChange(value as ProductCategory),
              )}
              disabled={loading}
            />
          </FieldGroup>

          <FieldGroup
            id="pick-product"
            label="Sub-product"
            required
            value={formData.product}
            unavailable={
              formData.productCategory ? undefined : "Pick a product first"
            }
            expanded={openField === "product"}
            onToggle={(open) => handleCascadeOpen("product", open)}
            error={errors.product}
          >
            <ChoiceTiles
              label="Sub-product"
              noun="sub-products"
              size="md"
              className="grid-cols-2 @3xl:grid-cols-3"
              choices={(formData.productCategory
                ? PRODUCT_CATALOG[formData.productCategory]
                : []
              ).map((product) => {
                const count = getMaterialOptions(
                  product,
                  formData.country || undefined,
                ).length;

                return {
                  value: product,
                  label: product,
                  hint:
                    count > 0
                      ? `${count.toLocaleString("en-US")} materials`
                      : undefined,
                };
              })}
              value={formData.product}
              onSelect={pickOnce(formData.product, handleProductChange)}
              disabled={loading}
            />
          </FieldGroup>

          <FieldGroup
            id="pick-material"
            label="Material"
            required={materialOptions.length > 0}
            value={formData.material}
            unavailable={
              !formData.product
                ? "Pick a sub-product first"
                : materialOptions.length === 0
                  ? `Not needed. No materials are listed for ${formData.product}.`
                  : undefined
            }
            expanded={openField === "material"}
            onToggle={(open) => handleCascadeOpen("material", open)}
            error={errors.material}
          >
            <ChoiceTiles
              label="Material"
              noun="materials"
              size="sm"
              className={tileColumns}
              choices={materialOptions.map((material) => ({
                value: material,
                label: material,
              }))}
              value={formData.material}
              onSelect={pickOnce(formData.material, handleMaterialChange)}
              disabled={loading}
              inputClassName={CONTROL_CLASS}
            />
          </FieldGroup>

          <FieldGroup
            id="pick-finish"
            label="Finish"
            required={finishEnabled}
            value={formData.finish}
            thumb={
              formData.finish ? (
                <FinishVisual finish={formData.finish} />
              ) : undefined
            }
            unavailable={
              !formData.productCategory
                ? "Pick a product first"
                : !finishEnabled
                  ? "Not needed for sinks"
                  : undefined
            }
            expanded={openField === "finish"}
            onToggle={(open) => handleCascadeOpen("finish", open)}
            error={errors.finish}
          >
            <ChoiceTiles
              label="Finish"
              noun="finishes"
              size="md"
              className="grid-cols-2 @lg:grid-cols-3 @3xl:grid-cols-4"
              choices={FINISHES.map((finish) => ({
                value: finish,
                label: finish,
                visual: <FinishVisual finish={finish} />,
              }))}
              value={formData.finish}
              onSelect={pickOnce(formData.finish, (value) =>
                handleFinishChange(value as Finish),
              )}
              disabled={loading}
            />
          </FieldGroup>
        </div>
        <p className="mt-2.5 text-[13px] text-slate-600">
          Selling from somewhere else?{" "}
          <Link
            href="/vendor/countries"
            className="font-semibold text-primary underline-offset-4 hover:underline pointer-coarse:inline-flex pointer-coarse:min-h-12 pointer-coarse:items-center"
          >
            Request another country
          </Link>
        </p>
      </>
    ),
    lot: (
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-slate-800">
            Thickness
          </p>
          <ChoiceTiles
            label="Thickness"
            size="md"
            className="grid-cols-2 @3xl:max-w-xl"
            visualClassName="@lg:w-14"
            choices={THICKNESS_OPTIONS.map((option) => ({
              value: option.value,
              label: `${THICKNESS_INCHES[option.value]} · ${metricThickness(option.value)}`,
              hint: option.hint,
              visual: (
                // Close-up of the slab edge, so the difference is easy to see.
                <span className="flex size-full items-center justify-center overflow-hidden bg-slate-50 @lg:justify-end">
                  <span className="w-24 shrink-0">
                    <ThicknessEdge thickness={option.value} />
                  </span>
                </span>
              ),
            }))}
            value={formData.thickness}
            onSelect={(value) => {
              if (value !== formData.thickness) {
                handleThicknessChange(value as SlabFormData["thickness"]);
              }
            }}
            disabled={loading}
          />
        </div>

        <div>
          <p
            id="slabsPerLot-label"
            className="mb-1.5 flex items-center gap-1 text-[13px] font-medium text-slate-800"
          >
            Slabs per lot
            <span aria-hidden className="text-rose-500">
              *
            </span>
            <span className="sr-only">(required)</span>
          </p>
          <SlabCountStepper
            id="slabsPerLot"
            labelledBy="slabsPerLot-label"
            value={formData.slabsPerLot}
            min={slabsMin}
            max={slabsMax}
            onChange={(value) => handleChange("slabsPerLot", value)}
            thickness={formData.thickness}
            lotsPerContainer={LOTS_PER_CONTAINER}
            disabled={loading}
            invalid={!!errors.slabsPerLot}
          />
          {errors.slabsPerLot && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-600">
              <CircleAlert className="size-3.5 shrink-0" />
              {errors.slabsPerLot}
            </p>
          )}
        </div>
      </div>
    ),
    size: (
      <>
        <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_220px]">
          <div className="space-y-4">
            <Field
              label="Length"
              required
              error={errors.lengthMin ?? errors.lengthMax}
              hint={
                <>
                  Between 100 and 140 in (8 ft 4 in – 11 ft 8 in).
                  {lengthText && (
                    <span className="mt-0.5 block font-medium text-slate-700">
                      Entered: {lengthText}
                    </span>
                  )}
                </>
              }
            >
              <div className="flex items-center gap-2">
                <UnitInput
                  id="lengthMin"
                  prefix="Min"
                  suffix="in"
                  placeholder="100"
                  value={formData.lengthMin}
                  onChange={(value) => handleChange("lengthMin", value)}
                  onBlur={() => validateField("lengthMin")}
                  disabled={loading}
                  invalid={!!errors.lengthMin}
                />
                <span className="text-slate-400">–</span>
                <UnitInput
                  id="lengthMax"
                  prefix="Max"
                  suffix="in"
                  placeholder="140"
                  value={formData.lengthMax}
                  onChange={(value) => handleChange("lengthMax", value)}
                  onBlur={() => validateField("lengthMax")}
                  disabled={loading}
                  invalid={!!errors.lengthMax}
                />
              </div>
            </Field>

            <Field
              label="Width"
              required
              error={errors.widthMin ?? errors.widthMax}
              hint={
                <>
                  Between 57 and 85 in (4 ft 9 in – 7 ft 1 in).
                  {widthText && (
                    <span className="mt-0.5 block font-medium text-slate-700">
                      Entered: {widthText}
                    </span>
                  )}
                </>
              }
            >
              <div className="flex items-center gap-2">
                <UnitInput
                  id="widthMin"
                  prefix="Min"
                  suffix="in"
                  placeholder="57"
                  value={formData.widthMin}
                  onChange={(value) => handleChange("widthMin", value)}
                  onBlur={() => validateField("widthMin")}
                  disabled={loading}
                  invalid={!!errors.widthMin}
                />
                <span className="text-slate-400">–</span>
                <UnitInput
                  id="widthMax"
                  prefix="Max"
                  suffix="in"
                  placeholder="85"
                  value={formData.widthMax}
                  onChange={(value) => handleChange("widthMax", value)}
                  onBlur={() => validateField("widthMax")}
                  disabled={loading}
                  invalid={!!errors.widthMax}
                />
              </div>
            </Field>
          </div>

          <figure className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 @max-3xl:max-w-sm">
            <SizeDiagram
              lengthMin={toNumber(formData.lengthMin)}
              lengthMax={toNumber(formData.lengthMax)}
              widthMin={toNumber(formData.widthMin)}
              widthMax={toNumber(formData.widthMax)}
            />
            <figcaption>
              <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-sm bg-teal-500/30 ring-1 ring-primary"
                  />
                  Smallest slab: {formData.lengthMin || "—"} ×{" "}
                  {formData.widthMin || "—"} in
                </li>
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-sm bg-teal-500/10 ring-1 ring-primary"
                  />
                  Largest slab: {formData.lengthMax || "—"} ×{" "}
                  {formData.widthMax || "—"} in
                </li>
                <li className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-sm border border-dashed border-slate-400"
                  />
                  Largest size allowed: 140 × 85 in
                </li>
              </ul>
              <p className="mt-1.5 text-[11px] text-slate-500">
                Drawn to scale.
              </p>
            </figcaption>
          </figure>
        </div>

        <div
          className={cn(
            "mt-4 flex items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors",
            areaLabel
              ? "border-teal-200 bg-teal-50/60"
              : "border-slate-200 bg-slate-50/60",
          )}
        >
          <Sparkles
            aria-hidden
            className={cn(
              "size-4 shrink-0",
              areaLabel ? "text-primary" : "text-slate-400",
            )}
          />
          <div className="min-w-0 text-[13px]">
            {areaLabel ? (
              <p className="text-slate-700">
                Approx.{" "}
                <strong className="font-semibold text-slate-900">
                  {areaLabel}
                </strong>{" "}
                per slab
              </p>
            ) : (
              <p className="text-slate-500">
                Enter length and width to see the area per slab.
              </p>
            )}
            <p className="text-xs text-slate-500">
              Worked out for you: (length × width) ÷ 144
            </p>
          </div>
        </div>
      </>
    ),
    price: (
      <div className="grid gap-5 @3xl:grid-cols-[220px_minmax(0,1fr)]">
        <Field
          label="Unit price"
          required
          error={errors.unitPrice}
          htmlFor="unitPrice"
        >
          <UnitInput
            id="unitPrice"
            prefix="$"
            placeholder="0.00"
            value={formData.unitPrice}
            onChange={(value) => handleChange("unitPrice", value)}
            onBlur={() => validateField("unitPrice")}
            disabled={loading}
            invalid={!!errors.unitPrice}
            large
          />
        </Field>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-[13px] font-medium text-slate-800">
              Photos
              <span className="rounded-md bg-teal-50 px-1.5 text-[11px] leading-5 font-medium text-teal-800">
                Optional
              </span>
            </Label>
            <span className="text-xs text-slate-500 tabular-nums">
              {images.length} / {MAX_IMAGES}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(event) => handleAddImages(event.target.files)}
            disabled={loading}
          />

          {images.length === 0 && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center transition-colors hover:border-slate-400",
                dragging && "border-primary bg-teal-50/60",
              )}
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-white text-slate-600 shadow-xs ring-1 ring-slate-200">
                <CloudUpload className="size-4" />
              </span>
              <p className="mt-2 text-[13px] text-slate-600">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                  // The click area covers the whole box, so it is easy to hit.
                  className="rounded font-semibold text-primary outline-hidden after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="pointer-coarse:hidden">Click to upload</span>
                  <span className="hidden pointer-coarse:inline">
                    Tap to add photos
                  </span>
                </button>
                <span className="pointer-coarse:hidden"> or drag and drop</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                JPEG, PNG or WebP · up to {MAX_IMAGE_SIZE_MB}MB each
              </p>
            </div>
          )}

          {imagePreviews.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-2 @lg:grid-cols-3 @xl:grid-cols-4">
                {imagePreviews.map((src, index) => (
                  <div
                    key={src}
                    className={cn(
                      "group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200",
                      index === 0 && "ring-2 ring-primary",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setViewerIndex(index)}
                      aria-label={`View photo ${index + 1}`}
                      className="block size-full cursor-zoom-in"
                    >
                      <img
                        src={src}
                        alt={`Slab photo ${index + 1}`}
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>

                    {index === 0 ? (
                      <span className="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-lg bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                        <Star className="size-3 fill-current" />
                        Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMakeCover(index)}
                        disabled={loading}
                        className="group/cover absolute top-1 left-1 flex rounded-lg p-1 transition-opacity outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-primary pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100 pointer-coarse:top-auto pointer-coarse:bottom-0 pointer-coarse:left-0 pointer-coarse:min-h-12 pointer-coarse:items-end pointer-coarse:p-2"
                      >
                        <span className="flex items-center gap-1 rounded-lg bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm group-hover/cover:bg-white pointer-coarse:py-1 pointer-coarse:text-xs">
                          <Star className="size-3" />
                          Make cover
                        </span>
                      </button>
                    )}

                    <div className="absolute top-1 right-1 flex transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-within:opacity-100 pointer-coarse:top-0 pointer-coarse:right-0">
                      {/* On touch screens a tap on the photo already opens it full size. */}
                      <button
                        type="button"
                        onClick={() => setViewerIndex(index)}
                        aria-label={`Open photo ${index + 1} full size`}
                        className={cn(
                          PHOTO_BUTTON_CLASS,
                          "pointer-coarse:hidden",
                        )}
                      >
                        <span className={PHOTO_CIRCLE_CLASS}>
                          <Maximize2 className="size-3.5" />
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(index)}
                        disabled={loading}
                        aria-label={`Remove photo ${index + 1}`}
                        className={PHOTO_BUTTON_CLASS}
                      >
                        <span
                          className={cn(
                            PHOTO_CIRCLE_CLASS,
                            "group-hover/button:text-rose-600",
                          )}
                        >
                          <X className="size-3.5" />
                        </span>
                      </button>
                    </div>
                  </div>
                ))}

                {images.length < MAX_IMAGES && (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={cn(
                      "aspect-[4/3] rounded-lg border border-dashed border-slate-300 transition-colors",
                      dragging && "border-primary bg-primary/5",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={loading}
                      className="flex size-full flex-col items-center justify-center gap-1 text-slate-400 transition-colors hover:text-primary"
                    >
                      <ImagePlus className="size-5" />
                      <span className="text-xs font-medium">Add more</span>
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs text-slate-500">
                <span className="pointer-coarse:hidden">Click</span>
                <span className="hidden pointer-coarse:inline">Tap</span> a
                photo to see it full size. The cover photo is what buyers see
                first.
              </p>
            </>
          )}
        </div>
      </div>
    ),
    details: (
      <>
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-slate-800">
              Color
            </p>
            <ChoiceTiles
              label="Color"
              size="sm"
              className="grid-cols-3 @lg:max-w-md"
              visualClassName="size-5 rounded-full"
              choices={COLOR_OPTIONS.map((color) => ({
                value: color.value,
                label: color.value,
                visual: (
                  <span
                    className={cn("size-full bg-gradient-to-br", color.tile)}
                  />
                ),
              }))}
              value={formData.colorCategory}
              onSelect={(value) => {
                handleChange(
                  "colorCategory",
                  value as SlabFormData["colorCategory"],
                );
                setDetailsState("done");
              }}
              disabled={loading}
            />
          </div>

          <div>
            <p className="mb-1.5 text-[13px] font-medium text-slate-800">
              Vein pattern
            </p>
            <ChoiceTiles
              label="Vein pattern"
              size="md"
              className="grid-cols-2 @lg:max-w-xl"
              choices={VEIN_OPTIONS.map((vein) => ({
                value: vein,
                label: `${vein} vein`,
                hint:
                  vein === "Long"
                    ? "Lines run along the slab"
                    : "Short, broken lines",
                visual: (
                  <VeinIllustration
                    pattern={vein}
                    className="size-full rounded-none ring-0"
                  />
                ),
              }))}
              value={formData.veinPattern}
              onSelect={(value) => {
                handleChange(
                  "veinPattern",
                  value as SlabFormData["veinPattern"],
                );
                setDetailsState("done");
              }}
              disabled={loading}
            />
          </div>
        </div>

        <div className="mt-4">
          <StoneSwatch
            color={formData.colorCategory}
            vein={formData.veinPattern}
          />
        </div>
      </>
    ),
  };

  return (
    <div className="relative isolate mx-auto max-w-7xl space-y-6">
      {/* Soft color behind the glass cards */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute top-72 -left-24 size-[28rem] rounded-full bg-teal-300/25 blur-3xl" />
        <div className="absolute top-[38rem] right-0 size-[26rem] rounded-full bg-violet-300/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 size-[24rem] rounded-full bg-sky-300/20 blur-3xl" />
      </div>

      <UploadHero
        inventory={
          <InventorySummary
            listings={myListings}
            failed={listingsFailed}
            onRetry={reloadListings}
          />
        }
        progress={progress}
        doneCount={doneCount}
        total={allChecks.length}
      />

      <form
        onSubmit={handleSubmit}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}
        className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start"
      >
        <div className="@container space-y-6">
          {lastLot &&
            !quickFillHidden &&
            lastLot.country &&
            allowed.includes(lastLot.country) && (
              <QuickFillCard
                lot={lastLot}
                onFill={handleQuickFill}
                onDismiss={() => setQuickFillHidden(true)}
                disabled={loading}
              />
            )}

          <section
            aria-labelledby="lot-steps-title"
            className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-16px_rgba(15,23,42,0.12)]"
          >
            <div className="@container">
              <div className="px-5 pt-4 pb-3 max-sm:px-4">
                <h3
                  id="lot-steps-title"
                  className="text-[15px] font-semibold text-slate-900"
                >
                  Lot details
                </h3>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Fill in steps 1–4 to list your lot. Photos and details are
                  optional, but help buyers decide.
                </p>

                <StepProgress
                  steps={STEPS}
                  states={stepStates}
                  todoText={todoText}
                  openKey={openStep}
                  onOpen={openStepAt}
                />
              </div>

              <ol className="divide-y divide-slate-200 border-t border-slate-200">
                {STEPS.map((meta, index) => (
                  <li key={meta.key} id={meta.id} className="scroll-mt-6">
                    <StepCard
                      meta={meta}
                      number={index + 1}
                      state={stepStates[meta.key]}
                      open={openStep === meta.key}
                      onToggle={() => toggleStep(meta.key)}
                      summary={summaries[meta.key]}
                      todoText={
                        meta.key === "details"
                          ? `Preset: ${summaries.details}`
                          : todoText[meta.key]
                      }
                      hasError={stepHasError(meta.id)}
                      onContinue={() => handleContinue(meta.key)}
                      continueLabel={continueLabel(meta.key)}
                      onSkip={meta.optional ? handleSkipDetails : undefined}
                    >
                      {stepBodies[meta.key]}
                    </StepCard>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </div>

        <aside className="xl:sticky xl:top-6">
          <LivePreview
            photos={imagePreviews}
            shownIndex={Math.min(
              previewIndex,
              Math.max(imagePreviews.length - 1, 0),
            )}
            onShow={setPreviewIndex}
            onOpenPhoto={setViewerIndex}
            thickness={formData.thickness}
            title={previewTitle}
            subtitle={previewSubtitle}
            rows={[
              {
                label: "Origin",
                value: formData.country
                  ? [formData.country, formData.portOfLoading]
                      .filter(Boolean)
                      .join(" · ")
                  : undefined,
              },
              {
                label: "Product",
                value:
                  [formData.productCategory, formData.product]
                    .filter(Boolean)
                    .join(" · ") || undefined,
              },
              {
                label: "Lot",
                value: formData.slabsPerLot
                  ? `${formData.slabsPerLot} slabs`
                  : undefined,
              },
              { label: "Slab size", value: sizeLabel },
              { label: "Area", value: areaLabel },
            ]}
            price={priceLabel}
            progress={progress}
            doneCount={doneCount}
            total={allChecks.length}
            loading={loading}
            submitting={submitting}
            onReset={handleReset}
          />
        </aside>
      </form>

      <PhotoViewer
        photos={imagePreviews}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
        onMakeCover={handleMakeCover}
        onRemove={handleRemoveImage}
        disabled={loading}
      />
    </div>
  );
}

interface UploadHeroProps {
  /** The vendor's lots at a glance. */
  inventory: ReactNode;
  progress: number;
  doneCount: number;
  total: number;
}

/** Dark aurora banner with the vendor's inventory and a progress ring. */
function UploadHero({
  inventory,
  progress,
  doneCount,
  total,
}: UploadHeroProps) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#052a2e] px-5 py-4 text-white shadow-[0_20px_50px_-36px_rgba(5,42,46,0.9)] sm:px-6">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-16 size-64 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="absolute top-0 right-1/3 size-48 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="absolute -right-12 -bottom-28 size-72 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.12)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:18px_18px]" />
      </div>

      {/* Phones: small ring beside the title. Wider: progress on the right. */}
      <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 sm:gap-x-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="text-xl font-bold tracking-tight">
              Upload a slab lot
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-medium text-teal-100 ring-1 ring-white/15">
              <Sparkles className="size-3" />
              New listing
            </span>
          </div>
        </div>

        <div className="col-start-2 row-start-1 flex items-center gap-3 self-start rounded-xl bg-white/5 p-1.5 ring-1 ring-white/10 backdrop-blur-md sm:row-span-2 sm:self-center sm:py-2 sm:pr-4 sm:pl-2">
          <div className="relative size-12">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90">
              <defs>
                <linearGradient
                  id="upload-progress"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#5eead4" />
                  <stop offset="100%" stopColor="#6ee7b7" />
                </linearGradient>
              </defs>
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="url(#upload-progress)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress / 100)}
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-bold tabular-nums">
                {progress}%
              </span>
            </div>
          </div>
          <div className="max-sm:sr-only">
            <p className="text-[13px] font-semibold">
              {progress === 100 ? "Ready to upload" : "Getting there"}
            </p>
            <p className="text-xs text-white/60">
              {doneCount} of {total} required details
            </p>
          </div>
        </div>

        <div className="col-span-2 min-w-0 sm:col-span-1">
          <p className="mt-0.5 text-[13px] text-white/70">
            List a new lot of slab inventory for buyers to discover.
            {/* On phones the preview sits at the end of the page. */}
            <span className="max-sm:hidden">
              {" "}
              The preview updates as you fill in each step.
            </span>
          </p>

          {inventory}
        </div>
      </div>
    </section>
  );
}

interface FieldProps {
  label: string;
  /** Shown inside the left edge of the control. */
  icon?: LucideIcon;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}

function Field({
  label,
  icon: Icon,
  required,
  error,
  hint,
  htmlFor,
  children,
}: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label
        htmlFor={htmlFor}
        className="gap-1 text-[13px] font-medium text-slate-800"
      >
        {label}
        {required && <span className="text-rose-500">*</span>}
      </Label>

      {Icon ? (
        <div className="group relative">
          <Icon className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" />
          {children}
        </div>
      ) : (
        children
      )}

      {error ? (
        <p className="flex items-center gap-1.5 text-xs text-rose-600">
          <CircleAlert className="size-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

interface UnitInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  /** Short text inside the left edge, e.g. "Min" or "$". */
  prefix?: string;
  /** Unit inside the right edge, e.g. "in". */
  suffix?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Bigger text, for the price. */
  large?: boolean;
}

/** A number input with an inline label and unit. */
function UnitInput({
  id,
  value,
  onChange,
  onBlur,
  placeholder,
  prefix,
  suffix,
  disabled,
  invalid,
  large,
}: UnitInputProps) {
  return (
    <div className="relative w-full">
      {prefix && (
        <span
          className={cn(
            "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-medium text-slate-500",
            large ? "text-[15px]" : "text-xs",
          )}
        >
          {prefix}
        </span>
      )}

      <Input
        id={id}
        type="number"
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cn(
          CONTROL_CLASS,
          "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          prefix ? (prefix.length > 1 ? "pl-10" : "pl-6") : "pl-3",
          suffix && "pr-8",
          large && "h-10 font-semibold md:text-[15px]",
          invalid && ERROR_CONTROL_CLASS,
        )}
      />

      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-500">
          {suffix}
        </span>
      )}
    </div>
  );
}

interface LivePreviewProps {
  photos: string[];
  /** Which photo is shown large; the strip below switches it. */
  shownIndex: number;
  onShow: (index: number) => void;
  onOpenPhoto: (index: number) => void;
  thickness: string;
  title: string;
  subtitle: string;
  rows: { label: string; value?: string }[];
  price?: string;
  progress: number;
  doneCount: number;
  total: number;
  loading: boolean;
  /** Which submit button is busy. */
  submitting: "create" | "another" | null;
  onReset: () => void;
}

/** Dark card showing the listing as it will look, plus the form actions. */
function LivePreview({
  photos,
  shownIndex,
  onShow,
  onOpenPhoto,
  thickness,
  title,
  subtitle,
  rows,
  price,
  progress,
  doneCount,
  total,
  loading,
  submitting,
  onReset,
}: LivePreviewProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#052a2e] p-2 text-white shadow-[0_30px_80px_-40px_rgba(5,42,46,0.9)]">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -right-16 size-64 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="absolute -bottom-24 -left-10 size-64 rounded-full bg-emerald-400/20 blur-3xl" />
      </div>

      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-[#0b4a50] via-[#0d5c63] to-[#14786f]">
        {photos.length > 0 ? (
          <>
            <button
              type="button"
              onClick={() => onOpenPhoto(shownIndex)}
              aria-label="Open photo full size"
              className="group block size-full cursor-zoom-in"
            >
              <img
                src={photos[shownIndex]}
                alt={shownIndex === 0 ? "Cover photo" : "Slab photo"}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/25 group-hover:opacity-100">
                <span className="flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow">
                  <Maximize2 className="size-3.5" />
                  View full size
                </span>
              </span>
            </button>

            <span className="pointer-events-none absolute top-3 right-3 flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
              <Images className="size-3.5" />
              {shownIndex + 1} / {photos.length}
            </span>

            {photos.length > 1 && (
              <div className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] gap-1.5 overflow-x-auto rounded-xl bg-black/30 p-1.5 backdrop-blur-md">
                {photos.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => onShow(index)}
                    aria-label={`Show photo ${index + 1}`}
                    className={cn(
                      "size-9 shrink-0 overflow-hidden rounded-lg ring-2 transition-all",
                      index === shownIndex
                        ? "ring-white"
                        : "opacity-60 ring-transparent hover:opacity-100",
                    )}
                  >
                    <img src={src} alt="" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <MarbleVeins />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/70">
              <ImagePlus className="size-6" />
              <span className="text-xs font-medium">
                Your cover photo shows here
              </span>
            </div>
          </>
        )}

        <span className="absolute top-3 left-3 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">
          {thickness}
        </span>
      </div>

      <div className="relative p-4">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-teal-200/90 uppercase">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-300" />
          </span>
          Live preview
        </p>
        <h3 className="mt-1.5 truncate text-xl font-semibold">{title}</h3>
        <p className="mt-0.5 truncate text-sm text-white/60">{subtitle}</p>

        <dl className="mt-4 divide-y divide-white/10 text-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <dt className="shrink-0 text-white/50">{row.label}</dt>
              <dd
                className={cn(
                  "truncate text-right",
                  row.value ? "font-medium text-white" : "text-white/25",
                )}
              >
                {row.value ?? "—"}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 flex items-end justify-between rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
          <span className="text-xs text-white/50">Unit price</span>
          <span
            className={cn(
              "text-2xl font-bold tracking-tight",
              price ? "text-white" : "text-white/25",
            )}
          >
            {price ?? "$—"}
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/70">
              {progress === 100 ? "Ready to upload" : "Required details"}
            </span>
            <span className="text-white/50">
              {doneCount} of {total}
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-300 to-emerald-300 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-1.5">
          <LoadingButton
            type="submit"
            name="intent"
            value="create"
            className="h-11 w-full rounded-xl bg-gradient-to-r from-teal-300 to-emerald-300 text-sm font-semibold text-[#052a2e] shadow-[0_12px_32px_-12px_rgba(94,234,212,0.7)] hover:brightness-105"
            loading={submitting === "create"}
            disabled={loading}
            loadingText="Uploading..."
          >
            <CloudUpload className="size-4" />
            Upload lot
          </LoadingButton>
          <LoadingButton
            type="submit"
            name="intent"
            value="another"
            variant="outline"
            className="h-10 w-full rounded-xl border-white/15 bg-white/5 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
            loading={submitting === "another"}
            disabled={loading}
            loadingText="Saving..."
          >
            <CopyPlus className="size-4" />
            Save &amp; add another
          </LoadingButton>
          <Button
            type="button"
            variant="ghost"
            className="h-10 w-full rounded-2xl text-white/60 hover:bg-white/5 hover:text-white"
            onClick={onReset}
            disabled={loading}
          >
            Reset form
          </Button>
          <p className="text-center text-[11px] text-white/40">
            Tip: press{" "}
            <kbd className="rounded border border-white/15 bg-white/5 px-1 font-sans">
              Ctrl
            </kbd>{" "}
            +{" "}
            <kbd className="rounded border border-white/15 bg-white/5 px-1 font-sans">
              Enter
            </kbd>{" "}
            to upload
          </p>
        </div>
      </div>
    </div>
  );
}

/** A stone tile in the chosen color and vein, so the pick is easy to see. */
function StoneSwatch({
  color,
  vein,
}: {
  color: SlabFormData["colorCategory"];
  vein: SlabFormData["veinPattern"];
}) {
  const tile =
    COLOR_OPTIONS.find((option) => option.value === color)?.tile ?? "";
  const dark = color === "Dark";
  const stroke = dark ? "rgba(255,255,255,0.45)" : "rgba(120,113,108,0.55)";

  return (
    <div
      className={cn(
        "relative h-11 overflow-hidden rounded-lg bg-gradient-to-br ring-1 ring-slate-200/80 transition-colors duration-500",
        tile,
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 400 80"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        {vein === "Long" ? (
          <g fill="none" stroke={stroke} strokeLinecap="round">
            <path
              d="M-10 62 C 80 30, 160 78, 260 36 S 380 10, 410 22"
              strokeWidth="1.6"
            />
            <path
              d="M-10 30 C 90 8, 200 52, 300 18 S 390 4, 410 6"
              strokeWidth="0.9"
            />
            <path
              d="M120 90 C 170 60, 220 70, 280 40 S 360 20, 410 40"
              strokeWidth="0.6"
            />
          </g>
        ) : (
          <g
            fill="none"
            stroke={stroke}
            strokeLinecap="round"
            strokeWidth="1.4"
          >
            <path d="M30 20 l18 8" />
            <path d="M90 52 l14 -10" />
            <path d="M140 18 l12 12" />
            <path d="M200 58 l20 4" />
            <path d="M250 24 l16 -6" />
            <path d="M300 50 l12 -12" />
            <path d="M350 22 l18 10" />
            <path d="M60 64 l10 -6" />
          </g>
        )}
      </svg>

      <span
        className={cn(
          "absolute top-1/2 left-2.5 -translate-y-1/2 rounded-md px-2 py-0.5 text-[11px] font-medium backdrop-blur",
          dark ? "bg-white/15 text-white" : "bg-white/70 text-slate-700",
        )}
      >
        {color} · {vein} vein
      </span>
    </div>
  );
}

/** Small stone tile with long or short veins, for the vein choice. */
function VeinIllustration({
  pattern,
  className,
}: {
  pattern: "Long" | "Short";
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 24"
      preserveAspectRatio="xMidYMid slice"
      className={cn(
        "h-5 w-8 shrink-0 rounded-md bg-gradient-to-br from-stone-100 to-stone-200 ring-1 ring-stone-300",
        className,
      )}
    >
      {pattern === "Long" ? (
        <g fill="none" stroke="#78716c" strokeLinecap="round">
          <path d="M-2 18 C 10 10, 20 20, 42 6" strokeWidth="1.4" />
          <path d="M-2 8 C 12 3, 24 12, 42 1" strokeWidth="0.8" />
        </g>
      ) : (
        <g fill="none" stroke="#78716c" strokeLinecap="round" strokeWidth="1.2">
          <path d="M5 6 l5 3" />
          <path d="M18 4 l4 4" />
          <path d="M28 8 l6 -2" />
          <path d="M8 17 l4 -3" />
          <path d="M20 18 l5 2" />
          <path d="M30 19 l4 -4" />
        </g>
      )}
    </svg>
  );
}

interface QuickFillCardProps {
  lot: SlabFormData;
  onFill: () => void;
  onDismiss: () => void;
  disabled: boolean;
}

/** One-click fill from the vendor's last uploaded lot. */
function QuickFillCard({
  lot,
  onFill,
  onDismiss,
  disabled,
}: QuickFillCardProps) {
  const summary = [
    lot.material || lot.product,
    [lot.country, lot.portOfLoading].filter(Boolean).join(" → "),
    lot.thickness,
    lot.slabsPerLot && `${lot.slabsPerLot} slabs`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="rounded-3xl bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400 p-px shadow-[0_18px_40px_-24px_rgba(13,92,99,0.6)]">
      <div className="flex flex-wrap items-center gap-4 rounded-[calc(1.5rem-1px)] bg-white/90 px-5 py-4 backdrop-blur-xl">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-500/30">
          <Zap className="size-5" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            Same as your last lot?
          </p>
          <p className="truncate text-sm text-slate-500">{summary}</p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            onClick={onFill}
            disabled={disabled}
            className="h-10 rounded-xl px-4 font-semibold"
          >
            <Zap className="size-4" />
            Fill in all details
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onDismiss}
            aria-label="Hide this suggestion"
            className="size-10 rounded-xl text-slate-400 hover:text-slate-700"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface PhotoViewerProps {
  photos: string[];
  /** Open photo, or null when the viewer is closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onMakeCover: (index: number) => void;
  onRemove: (index: number) => void;
  disabled: boolean;
}

/** Full-screen photo viewer with arrows, thumbnails and cover/remove. */
function PhotoViewer({
  photos,
  index,
  onIndexChange,
  onClose,
  onMakeCover,
  onRemove,
  disabled,
}: PhotoViewerProps) {
  const open = index !== null && photos.length > 0;
  const current = index ?? 0;
  const count = photos.length;

  const go = (step: number) => {
    if (count > 1) {
      onIndexChange((current + step + count) % count);
    }
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              event.preventDefault();
              go(1);
            } else if (event.key === "ArrowLeft") {
              event.preventDefault();
              go(-1);
            }
          }}
          className="fixed inset-0 z-50 flex flex-col text-white outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">
            Slab photo {current + 1} of {count}
          </DialogPrimitive.Title>

          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold">
                {current + 1} / {count}
              </span>
              {current === 0 && (
                <span className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold">
                  <Star className="size-3 fill-current" />
                  Cover
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {current !== 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onMakeCover(current)}
                  disabled={disabled}
                  className="h-9 rounded-xl text-white hover:bg-white/10 hover:text-white"
                >
                  <Star className="size-4" />
                  Make cover
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() => onRemove(current)}
                disabled={disabled}
                className="h-9 rounded-xl text-white hover:bg-rose-500/20 hover:text-rose-200"
              >
                <Trash2 className="size-4" />
                Remove
              </Button>
              <DialogPrimitive.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close"
                  className="size-9 rounded-xl text-white hover:bg-white/10 hover:text-white"
                >
                  <X className="size-5" />
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
            {photos[current] && (
              <img
                key={photos[current]}
                src={photos[current]}
                alt={`Slab photo ${current + 1}`}
                className="max-h-full max-w-full animate-in rounded-2xl object-contain shadow-2xl fade-in-0"
              />
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-3 flex size-11 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-white/20 sm:left-6"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-3 flex size-11 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-white/20 sm:right-6"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>

          {count > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4">
              {photos.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => onIndexChange(i)}
                  aria-label={`Show photo ${i + 1}`}
                  className={cn(
                    "relative size-14 shrink-0 overflow-hidden rounded-xl ring-2 transition-all",
                    i === current
                      ? "ring-white"
                      : "opacity-50 ring-transparent hover:opacity-100",
                  )}
                >
                  <img src={src} alt="" className="size-full object-cover" />
                  {i === 0 && (
                    <Star className="absolute top-1 left-1 size-3 fill-white text-white drop-shadow" />
                  )}
                </button>
              ))}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Faint marble veins behind the empty cover photo. */
function MarbleVeins() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 300"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full opacity-25"
    >
      <path
        d="M-20 240 C 80 180, 160 270, 260 190 S 380 110, 420 140"
        fill="none"
        stroke="white"
        strokeWidth="1.2"
      />
      <path
        d="M-20 110 C 90 60, 180 150, 290 90 S 380 30, 420 50"
        fill="none"
        stroke="white"
        strokeWidth="0.6"
      />
      <path
        d="M180 320 C 220 240, 260 250, 300 170 S 360 60, 400 0"
        fill="none"
        stroke="white"
        strokeWidth="0.8"
      />
    </svg>
  );
}
