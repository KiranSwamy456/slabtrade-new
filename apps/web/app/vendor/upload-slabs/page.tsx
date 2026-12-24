"use client";

import {
  DragEvent,
  FormEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  Anchor,
  Boxes,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CloudUpload,
  CopyPlus,
  Gem,
  Globe,
  ImagePlus,
  Images,
  Info,
  Layers,
  Maximize2,
  Package,
  Paintbrush,
  Rows3,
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
import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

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

/** Shared look for inputs and dropdown triggers: tinted, soft, glowing on focus. */
const CONTROL_CLASS =
  "h-10 w-full rounded-xl border-transparent bg-[#edf5f3] pr-3 text-sm shadow-none ring-1 ring-[#d2e5e1] transition-all hover:bg-[#e5f0ed] focus-visible:border-transparent focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:shadow-[0_0_0_4px_rgba(13,92,99,0.08)] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-primary/50 data-[state=open]:shadow-[0_0_0_4px_rgba(13,92,99,0.08)] disabled:bg-[#f3f8f7] disabled:ring-[#e2edeb]";

const ERROR_CONTROL_CLASS =
  "bg-rose-50/70 ring-rose-300 hover:bg-rose-50 aria-invalid:border-transparent aria-invalid:ring-1 aria-invalid:ring-rose-300";

const SELECT_CONTENT_CLASS =
  "rounded-2xl border-0 bg-white/95 p-1 shadow-[0_20px_50px_-20px_rgba(6,47,51,0.35)] ring-1 ring-slate-200 backdrop-blur-xl";

const SELECT_ITEM_CLASS = "rounded-xl py-2 pl-2.5 text-sm";

/** Colors for each step card's badge and header glow. */
const ACCENTS = {
  teal: {
    badge: "from-teal-500 to-emerald-500 shadow-teal-500/40",
    glow: "from-teal-100/80",
  },
  violet: {
    badge: "from-violet-500 to-fuchsia-500 shadow-violet-500/40",
    glow: "from-violet-100/70",
  },
  amber: {
    badge: "from-amber-400 to-orange-500 shadow-amber-500/40",
    glow: "from-amber-100/70",
  },
  sky: {
    badge: "from-sky-400 to-blue-500 shadow-sky-500/40",
    glow: "from-sky-100/70",
  },
  rose: {
    badge: "from-rose-400 to-pink-500 shadow-rose-500/40",
    glow: "from-rose-100/70",
  },
} as const;

type Accent = keyof typeof ACCENTS;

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

/**
 * Runs `next` once a dropdown that just closed has handed focus back to its
 * button. Radix does that in a 0ms timer; opening the next list before it
 * would let that returning focus close the new list straight away.
 */
function afterDropdownCloses(next: () => void) {
  window.setTimeout(next, 50);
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
 * Wraps a dropdown's change handler so it skips empty values. Inside a form,
 * Radix Select reports "" when its value is set (by a restored draft) before
 * its options have loaded, which would wipe the restored choice. None of
 * these lists has an empty option, so "" never comes from the vendor.
 */
function ignoreEmpty<Value extends string>(
  handler: (value: Value) => void,
): (value: string) => void {
  return (value) => {
    if (value) {
      handler(value as Value);
    }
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
  const router = useRouter();

  const [formData, setFormData] = useState<SlabFormData>(INITIAL_FORM_DATA);

  const [errors, setErrors] = useState<
    Partial<Record<keyof SlabFormData, string>>
  >({});

  const [loading, setLoading] = useState(false);
  // Which button sent the form, for its spinner.
  const [submitting, setSubmitting] = useState<"create" | "another" | null>(
    null,
  );
  const [detailsOpen, setDetailsOpen] = useState(false);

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

  // Which material dropdown is open. Picking one opens the next empty one,
  // so the vendor clicks once per field instead of twice.
  const [openField, setOpenField] = useState<CascadeField | null>(null);
  const [slabsOpen, setSlabsOpen] = useState(false);
  // Set when a slab count is picked, so the closing list sends focus to the
  // length field instead of back to its own button.
  const focusLengthNext = useRef(false);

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

    const draft = loadLot(draftStorageKey(), false);

    if (draft && !sameLot(draft, INITIAL_FORM_DATA)) {
      setFormData(draft);
      toast.info("We kept your unsaved lot", {
        description: "Everything you typed is back. Photos need adding again.",
        duration: 8000,
        action: {
          label: "Start over",
          onClick: () => setFormData(INITIAL_FORM_DATA),
        },
      });
    }

    draftReady.current = true;
  }, []);

  useEffect(() => {
    const key = draftStorageKey();

    if (!draftReady.current || !key) {
      return;
    }

    try {
      if (sameLot(formData, INITIAL_FORM_DATA)) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(formData));
      }
    } catch {
      // Storage full or blocked: the draft is a safety net, so skip it.
    }
  }, [formData]);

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

      setFormData(lotFromListing(listing));
      setErrors({});
      setQuickFillHidden(true);
      toast.success(`Copied from ${listing.materialName}`, {
        description:
          "Photos aren't copied. Check the details, add photos, and save.",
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

    if (fieldToOpen) {
      afterDropdownCloses(() => setOpenField(fieldToOpen));
    }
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

  // The slabs-per-lot dropdown lists the thickness's range, so a new
  // thickness clears a count that is outside the new range, and opens the
  // dropdown so the vendor can pick a new count straight away.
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

    if (!stillValid) {
      afterDropdownCloses(() => setSlabsOpen(true));
    }
  };

  // After the slab count, move straight on to typing the length.
  const handleSlabsPerLotChange = (slabsPerLot: string) => {
    handleChange("slabsPerLot", slabsPerLot);
    focusLengthNext.current = !formData.lengthMin;
  };

  const handleQuickFill = () => {
    if (!lastLot) {
      return;
    }

    const before = formData;

    setFormData(lastLot);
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

      const firstField = result.error.issues[0]?.path[0] as
        | keyof SlabFormData
        | undefined;

      if (firstField && FIELD_SECTION[firstField]) {
        if (FIELD_SECTION[firstField] === "upload-more") {
          setDetailsOpen(true);
        }

        document
          .getElementById(FIELD_SECTION[firstField])
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      toast.error("Please check the form", {
        description:
          result.error.issues[0]?.message ?? "Some fields need your attention.",
      });

      return false;
    }

    setErrors({});

    return true;
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM_DATA);
    setErrors({});
    setImages([]);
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

        window.setTimeout(() => {
          const price = document.getElementById("unitPrice");

          price?.scrollIntoView({ behavior: "smooth", block: "center" });
          price?.focus({ preventScroll: true });
        }, 0);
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
  const slabCountOptions = Array.from(
    { length: slabsMax - slabsMin + 1 },
    (_, index) => String(slabsMin + index),
  );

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
  const filled = (value: string) => value.trim() !== "";

  const materialChecks = [
    filled(formData.country),
    filled(formData.portOfLoading),
    filled(formData.productCategory),
    filled(formData.product),
    ...(materialOptions.length > 0 ? [filled(formData.material)] : []),
    ...(finishEnabled ? [filled(formData.finish)] : []),
  ];
  const lotChecks = [filled(formData.slabsPerLot)];
  const sizeChecks = [
    filled(formData.lengthMin),
    filled(formData.lengthMax),
    filled(formData.widthMin),
    filled(formData.widthMax),
  ];
  const priceChecks = [filled(formData.unitPrice)];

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

  const steps = [
    { id: "upload-material", label: "Material", done: materialDone },
    { id: "upload-lot", label: "Lot", done: lotDone },
    { id: "upload-size", label: "Size", done: sizeDone },
    { id: "upload-price", label: "Price", done: priceDone },
    { id: "upload-more", label: "Details", done: true },
  ];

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
        steps={steps}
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
          {lastLot && !quickFillHidden && (
            <QuickFillCard
              lot={lastLot}
              onFill={handleQuickFill}
              onDismiss={() => setQuickFillHidden(true)}
              disabled={loading}
            />
          )}

          <Panel
            id="upload-material"
            step={1}
            icon={Gem}
            accent="teal"
            title="Material"
            description="Where the stone ships from and what it is."
            complete={materialDone}
          >
            <div className="grid gap-x-4 gap-y-4 @lg:grid-cols-2 @4xl:grid-cols-3">
              <Field
                label="Country"
                icon={Globe}
                required
                error={errors.country}
              >
                <SearchableSelect
                  value={formData.country}
                  open={openField === "country"}
                  onOpenChange={(open) => handleCascadeOpen("country", open)}
                  onValueChange={(value) =>
                    handleCountryChange(value as Country)
                  }
                  options={COUNTRIES}
                  placeholder="Select a country"
                  searchPlaceholder="Search countries..."
                  disabled={loading}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.country && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>

              <Field
                label="Port of loading"
                icon={Anchor}
                required
                error={errors.portOfLoading}
              >
                <SearchableSelect
                  value={formData.portOfLoading}
                  open={openField === "portOfLoading"}
                  onOpenChange={(open) =>
                    handleCascadeOpen("portOfLoading", open)
                  }
                  onValueChange={handlePortChange}
                  options={
                    formData.country ? COUNTRY_PORTS[formData.country] : []
                  }
                  placeholder={
                    formData.country
                      ? "Select a port"
                      : "Select a country first"
                  }
                  searchPlaceholder="Search ports..."
                  disabled={loading || !formData.country}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.portOfLoading && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>

              <Field
                label="Product"
                icon={Boxes}
                required
                error={errors.productCategory}
              >
                <SearchableSelect
                  value={formData.productCategory}
                  open={openField === "productCategory"}
                  onOpenChange={(open) =>
                    handleCascadeOpen("productCategory", open)
                  }
                  onValueChange={(value) =>
                    handleProductCategoryChange(value as ProductCategory)
                  }
                  options={PRODUCT_CATEGORIES}
                  placeholder="Select a product"
                  searchPlaceholder="Search products..."
                  disabled={loading}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.productCategory && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>

              <Field
                label="Sub-product"
                icon={Layers}
                required
                error={errors.product}
              >
                <SearchableSelect
                  value={formData.product}
                  open={openField === "product"}
                  onOpenChange={(open) => handleCascadeOpen("product", open)}
                  onValueChange={handleProductChange}
                  options={
                    formData.productCategory
                      ? PRODUCT_CATALOG[formData.productCategory]
                      : []
                  }
                  placeholder={
                    formData.productCategory
                      ? "Select a sub-product"
                      : "Select a product first"
                  }
                  searchPlaceholder="Search sub-products..."
                  disabled={loading || !formData.productCategory}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.product && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>

              <Field
                label="Material"
                icon={Gem}
                required={materialOptions.length > 0}
                error={errors.material}
              >
                <SearchableSelect
                  value={formData.material}
                  open={openField === "material"}
                  onOpenChange={(open) => handleCascadeOpen("material", open)}
                  onValueChange={handleMaterialChange}
                  options={materialOptions}
                  placeholder={
                    !formData.product
                      ? "Select a sub-product first"
                      : materialOptions.length === 0
                        ? "No materials listed for this sub-product"
                        : `Select a material (${materialOptions.length})`
                  }
                  searchPlaceholder="Search materials..."
                  disabled={loading || materialOptions.length === 0}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.material && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>

              <Field
                label="Finish"
                icon={Paintbrush}
                required={finishEnabled}
                error={errors.finish}
              >
                <SearchableSelect
                  value={formData.finish}
                  open={openField === "finish"}
                  onOpenChange={(open) => handleCascadeOpen("finish", open)}
                  onValueChange={(value) => handleFinishChange(value as Finish)}
                  options={finishEnabled ? FINISHES : []}
                  placeholder={
                    !formData.productCategory
                      ? "Select a product first"
                      : finishEnabled
                        ? "Select a finish"
                        : "Not applicable for sinks"
                  }
                  searchPlaceholder="Search finishes..."
                  disabled={loading || !finishEnabled}
                  className={cn(
                    CONTROL_CLASS,
                    "pl-10",
                    errors.finish && ERROR_CONTROL_CLASS,
                  )}
                />
              </Field>
            </div>
          </Panel>

          <div className="grid gap-6 @3xl:grid-cols-2">
            <Panel
              id="upload-lot"
              step={2}
              icon={Package}
              accent="amber"
              title="Thickness & lot size"
              description="How the slabs are bundled for shipping."
              complete={lotDone}
            >
              <div className="space-y-4">
                <Field label="Thickness" icon={Rows3} required>
                  <Select
                    value={formData.thickness}
                    onValueChange={ignoreEmpty(handleThicknessChange)}
                    disabled={loading}
                  >
                    <SelectTrigger
                      className={cn(
                        CONTROL_CLASS,
                        "pl-10 data-[size=default]:h-10",
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      className={SELECT_CONTENT_CLASS}
                    >
                      {THICKNESS_OPTIONS.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className={SELECT_ITEM_CLASS}
                        >
                          <span className="font-medium">{option.value}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">{option.hint}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field
                  label="Slabs per lot"
                  icon={Package}
                  required
                  error={errors.slabsPerLot}
                >
                  <Select
                    value={formData.slabsPerLot}
                    onValueChange={ignoreEmpty(handleSlabsPerLotChange)}
                    open={slabsOpen}
                    onOpenChange={setSlabsOpen}
                    disabled={loading}
                  >
                    <SelectTrigger
                      className={cn(
                        CONTROL_CLASS,
                        "pl-10 data-[size=default]:h-10",
                        errors.slabsPerLot && ERROR_CONTROL_CLASS,
                      )}
                    >
                      <SelectValue
                        placeholder={`Select ${slabsMin}–${slabsMax} slabs`}
                      />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      className={SELECT_CONTENT_CLASS}
                      onCloseAutoFocus={(event) => {
                        if (focusLengthNext.current) {
                          focusLengthNext.current = false;
                          event.preventDefault();
                          document.getElementById("lengthMin")?.focus();
                        }
                      }}
                    >
                      {slabCountOptions.map((count) => (
                        <SelectItem
                          key={count}
                          value={count}
                          className={SELECT_ITEM_CLASS}
                        >
                          {count} slabs
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <div className="flex items-center gap-2.5 rounded-2xl bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800 ring-1 ring-amber-200/70">
                  <Info className="size-4 shrink-0" />
                  Every container holds 7 lots.
                </div>
              </div>
            </Panel>

            <Panel
              id="upload-size"
              step={3}
              icon={Ruler}
              accent="sky"
              title="Slab dimensions"
              description="Slabs in a lot vary in size. Enter the range in inches."
              complete={sizeDone}
            >
              <div className="grid gap-5 @3xl:grid-cols-2">
                <Field
                  label="Length"
                  required
                  error={errors.lengthMin ?? errors.lengthMax}
                  hint="Between 100 and 140 inches."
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
                    <span className="text-slate-300">–</span>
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
                  hint="Between 57 and 85 inches."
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
                    <span className="text-slate-300">–</span>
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

              <div
                className={cn(
                  "mt-5 flex items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition-colors",
                  areaLabel
                    ? "bg-gradient-to-r from-sky-50 via-teal-50 to-emerald-50 ring-teal-200/70"
                    : "bg-slate-50/80 ring-slate-200/70",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-xl",
                    areaLabel
                      ? "bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/30"
                      : "bg-white text-slate-400 ring-1 ring-slate-200",
                  )}
                >
                  <Sparkles className="size-4" />
                </span>
                <div className="min-w-0 text-sm">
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
                  <p className="text-xs text-slate-400">
                    Worked out for you: (length × width) ÷ 144
                  </p>
                </div>
              </div>
            </Panel>
          </div>

          <Panel
            id="upload-price"
            step={4}
            icon={Tag}
            accent="rose"
            title="Price & photos"
            description="Set your price and show buyers the actual slabs."
            complete={priceDone}
          >
            <div className="grid gap-6 @3xl:grid-cols-[260px_minmax(0,1fr)]">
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
                  <Label className="text-[13px] font-medium text-slate-700">
                    Photos
                    <span className="font-normal text-slate-400">
                      (optional)
                    </span>
                  </Label>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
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
                      "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-rose-50/40 px-6 py-7 text-center transition-colors",
                      dragging && "border-primary from-teal-50 to-emerald-50",
                    )}
                  >
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-lg shadow-rose-500/30">
                      <CloudUpload className="size-5" />
                    </span>
                    <p className="mt-3 text-sm text-slate-600">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={loading}
                        className="font-semibold text-primary hover:underline"
                      >
                        Click to upload
                      </button>{" "}
                      or drag and drop
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      JPEG, PNG or WebP · up to {MAX_IMAGE_SIZE_MB}MB each
                    </p>
                  </div>
                )}

                {imagePreviews.length > 0 && (
                  <>
                    <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @xl:grid-cols-4">
                      {imagePreviews.map((src, index) => (
                        <div
                          key={src}
                          className={cn(
                            "group relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200",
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
                              className="absolute top-2 left-2 flex items-center gap-1 rounded-lg bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 shadow-sm transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                            >
                              <Star className="size-3" />
                              Make cover
                            </button>
                          )}

                          <div className="absolute top-2 right-2 flex gap-1 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => setViewerIndex(index)}
                              aria-label={`Open photo ${index + 1} full size`}
                              className="flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm hover:bg-white"
                            >
                              <Maximize2 className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              disabled={loading}
                              aria-label={`Remove photo ${index + 1}`}
                              className="flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm hover:bg-white hover:text-rose-600"
                            >
                              <X className="size-3.5" />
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
                            "aspect-[4/3] rounded-2xl border-2 border-dashed border-slate-200 transition-colors",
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
                            <span className="text-xs font-medium">
                              Add more
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      Click a photo to see it full size. The cover photo is what
                      buyers see first.
                    </p>
                  </>
                )}
              </div>
            </div>
          </Panel>

          <MoreDetails
            open={detailsOpen}
            onToggle={() => setDetailsOpen((open) => !open)}
            summary={`${formData.colorCategory} · ${formData.veinPattern} vein`}
          >
            <div className="space-y-4">
              <Field
                label="Color category"
                required
                error={errors.colorCategory}
              >
                <Select
                  value={formData.colorCategory}
                  onValueChange={ignoreEmpty<SlabFormData["colorCategory"]>(
                    (value) => handleChange("colorCategory", value),
                  )}
                  disabled={loading}
                >
                  <SelectTrigger
                    className={cn(
                      CONTROL_CLASS,
                      "pl-3.5 data-[size=default]:h-10",
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    className={SELECT_CONTENT_CLASS}
                  >
                    {COLOR_OPTIONS.map((color) => (
                      <SelectItem
                        key={color.value}
                        value={color.value}
                        className={SELECT_ITEM_CLASS}
                      >
                        <span
                          className={cn(
                            "size-4 shrink-0 rounded-full",
                            color.swatch,
                          )}
                        />
                        {color.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Vein pattern" required error={errors.veinPattern}>
                <Select
                  value={formData.veinPattern}
                  onValueChange={ignoreEmpty<SlabFormData["veinPattern"]>(
                    (value) => handleChange("veinPattern", value),
                  )}
                  disabled={loading}
                >
                  <SelectTrigger
                    className={cn(
                      CONTROL_CLASS,
                      "pl-3.5 data-[size=default]:h-10",
                    )}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    className={SELECT_CONTENT_CLASS}
                  >
                    {VEIN_OPTIONS.map((vein) => (
                      <SelectItem
                        key={vein}
                        value={vein}
                        className={SELECT_ITEM_CLASS}
                      >
                        <VeinIllustration pattern={vein} />
                        {vein}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <StoneSwatch
                color={formData.colorCategory}
                vein={formData.veinPattern}
              />
            </div>
          </MoreDetails>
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
  steps: { id: string; label: string; done: boolean }[];
  progress: number;
  doneCount: number;
  total: number;
}

/** Dark aurora banner with step links and a progress ring. */
function UploadHero({ steps, progress, doneCount, total }: UploadHeroProps) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#052a2e] px-6 py-7 text-white shadow-[0_30px_80px_-40px_rgba(5,42,46,0.9)] sm:px-8">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-28 -left-20 size-80 rounded-full bg-teal-400/30 blur-3xl" />
        <div className="absolute top-0 right-1/3 size-64 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute -right-16 -bottom-36 size-96 rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:18px_18px]" />
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-100 ring-1 ring-white/15 backdrop-blur">
            <Sparkles className="size-3.5" />
            New listing
          </span>

          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Upload a slab lot
          </h2>
          <p className="mt-1.5 text-sm text-white/70">
            List a new lot of slab inventory for buyers to discover. The preview
            updates as you fill in each step.
          </p>

          <nav aria-label="Form steps" className="mt-5 flex flex-wrap gap-2">
            {steps.map((step, index) => (
              <a
                key={step.id}
                href={`#${step.id}`}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-xs font-medium ring-1 backdrop-blur transition-colors",
                  step.done
                    ? "bg-emerald-400/15 text-emerald-100 ring-emerald-300/30 hover:bg-emerald-400/25"
                    : "bg-white/5 text-white/75 ring-white/15 hover:bg-white/10",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full text-[10px] font-bold",
                    step.done
                      ? "bg-emerald-300 text-[#052a2e]"
                      : "bg-white/15 text-white",
                  )}
                >
                  {step.done ? (
                    <Check className="size-3" strokeWidth={3} />
                  ) : (
                    index + 1
                  )}
                </span>
                {step.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4 rounded-2xl bg-white/5 p-4 pr-6 ring-1 ring-white/10 backdrop-blur-md">
          <div className="relative size-24">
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
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="url(#upload-progress)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress / 100)}
                className="transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold">{progress}%</span>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold">
              {progress === 100 ? "Ready to upload" : "Getting there"}
            </p>
            <p className="text-xs text-white/60">
              {doneCount} of {total} required details
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

interface PanelProps {
  id: string;
  step: number;
  icon: LucideIcon;
  accent: Accent;
  title: string;
  description: string;
  /** Shows a "Done" tag once the step's required fields are filled. */
  complete?: boolean;
  children: ReactNode;
}

/** Frosted-glass step card with a colored badge and header glow. */
function Panel({
  id,
  step,
  icon: Icon,
  accent,
  title,
  description,
  complete,
  children,
}: PanelProps) {
  const styles = ACCENTS[accent];

  return (
    <section
      id={id}
      className="scroll-mt-6 rounded-3xl bg-gradient-to-br from-white via-white/70 to-white/40 p-px shadow-[0_24px_60px_-36px_rgba(6,47,51,0.4)]"
    >
      <div className="@container relative h-full overflow-hidden rounded-[calc(1.5rem-1px)] bg-white/75 p-5 backdrop-blur-xl max-sm:p-4">
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent",
            styles.glow,
          )}
        />

        <div className="relative mb-5 flex items-start gap-3">
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
              styles.badge,
            )}
          >
            <Icon className="size-5" />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Step {step}
            </p>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-0.5 text-sm text-slate-500">{description}</p>
          </div>

          {complete && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-500/20">
              <Check className="size-3.5" />
              Done
            </span>
          )}
        </div>

        <div className="relative">{children}</div>
      </div>
    </section>
  );
}

interface MoreDetailsProps {
  open: boolean;
  onToggle: () => void;
  /** Current values, shown while collapsed. */
  summary: string;
  children: ReactNode;
}

/** Collapsed card for fields that already have a preset value. */
function MoreDetails({ open, onToggle, summary, children }: MoreDetailsProps) {
  return (
    <section
      id="upload-more"
      className="scroll-mt-6 rounded-3xl bg-gradient-to-br from-white via-white/70 to-white/40 p-px shadow-[0_24px_60px_-36px_rgba(6,47,51,0.4)]"
    >
      <div className="@container relative rounded-[calc(1.5rem-1px)] bg-white/75 backdrop-blur-xl">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="upload-more-body"
          onClick={onToggle}
          className="flex w-full items-center gap-3 rounded-[inherit] p-5 text-left transition-colors hover:bg-white/50 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none max-sm:p-4"
        >
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg",
              ACCENTS.violet.badge,
            )}
          >
            <SlidersHorizontal className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Optional
            </span>
            <span className="block text-base font-semibold text-slate-900">
              More details
            </span>
            <span className="mt-0.5 block text-sm text-slate-500">
              Colour and vein are set to{" "}
              <strong className="font-medium text-slate-700">{summary}</strong>.
              {open ? "" : " Open to change them."}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-5 shrink-0 text-slate-400 transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>

        {open && (
          <div
            id="upload-more-body"
            className="px-5 pb-5 duration-200 animate-in fade-in-0 slide-in-from-top-1 max-sm:px-4 max-sm:pb-4"
          >
            {children}
          </div>
        )}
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
  hint?: string;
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
        className="gap-1 text-[13px] font-medium text-slate-700"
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
            "pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-medium text-slate-400",
            large ? "text-base" : "text-xs",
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
          prefix ? (prefix.length > 1 ? "pl-11" : "pl-7") : "pl-3.5",
          suffix && "pr-9",
          large && "h-11 text-base font-semibold md:text-base",
          invalid && ERROR_CONTROL_CLASS,
        )}
      />

      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs text-slate-400">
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
        "relative h-14 overflow-hidden rounded-xl bg-gradient-to-br ring-1 ring-slate-200/80 transition-colors duration-500",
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
          "absolute bottom-2.5 left-3 rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur",
          dark ? "bg-white/15 text-white" : "bg-white/70 text-slate-700",
        )}
      >
        {color} · {vein} vein
      </span>
    </div>
  );
}

/** Small stone tile with long or short veins, for the vein dropdown. */
function VeinIllustration({ pattern }: { pattern: "Long" | "Short" }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 24"
      className="h-5 w-8 shrink-0 rounded-md bg-gradient-to-br from-stone-100 to-stone-200 ring-1 ring-stone-300"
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
