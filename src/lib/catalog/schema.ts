import { z } from "zod";
import {
  COLOR_IDS,
  GARMENT_CATEGORIES,
  GARMENT_KINDS,
  OCCASIONS,
  PATTERNS,
  WARMTH_LEVELS,
  type ColorId,
  type Formality,
  type GarmentCategory,
  type GarmentKind,
  type GarmentPattern,
  type Occasion,
  type Warmth,
} from "@/types/wardrobe";
import type { ImageSize } from "./jpeg";

/** Bounding box as returned by the model: absolute pixels, top-left origin. */
const ModelBoxSchema = z.object({
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
});

export const CatalogItemSchema = z.object({
  name: z.string(),
  category: z.enum(GARMENT_CATEGORIES),
  kind: z.enum(GARMENT_KINDS),
  color: z.enum(COLOR_IDS),
  pattern: z.enum(PATTERNS),
  warmth: z.enum(WARMTH_LEVELS),
  formality: z.number().int(),
  occasions: z.array(z.enum(OCCASIONS)),
  rainFriendly: z.boolean(),
  box: ModelBoxSchema,
});

/** A missing or unknown pattern is not worth dropping the item: it is drawn solid. */
const LenientItemSchema = CatalogItemSchema.extend({
  pattern: z.enum(PATTERNS).optional().catch(undefined),
});

/**
 * Shape the model must return (structured outputs): every clothing item it
 * can see. Loose on numbers and cross-field rules; `normalizeCatalogOutput`
 * enforces those afterwards.
 */
export const CatalogOutputSchema = z.object({
  items: z.array(CatalogItemSchema),
});

/** Crop rectangle in pixels of the image that was sent. */
export interface PixelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What the client receives: fields ready to drop into a garment draft. */
export interface CatalogSuggestion {
  name: string;
  category: GarmentCategory;
  kind?: GarmentKind;
  color: ColorId;
  pattern?: GarmentPattern;
  warmth: Warmth;
  formality: Formality;
  occasions: Occasion[];
  rainFriendly: boolean;
  /** Missing when the model's box was unusable; the UI then uses the drawing. */
  box?: PixelBox;
}

/** Kinds that make sense for each category (mirrors the form's choices). */
export const KINDS_FOR_CATEGORY: Record<GarmentCategory, readonly GarmentKind[]> = {
  top: ["tshirt", "shirt", "sweater"],
  bottom: ["pants", "jeans", "skirt", "shorts"],
  outerwear: ["jacket", "blazer", "coat", "raincoat"],
  footwear: ["sneakers", "boots", "loafers", "heels"],
  onePiece: ["dress"],
};

export const MAX_ITEMS = 8;
const MAX_NAME_LENGTH = 60;
/** Boxes smaller than this (px) are not worth a thumbnail. */
const MIN_BOX_SIDE = 24;

export function normalizeBox(
  box: { x1: number; y1: number; x2: number; y2: number },
  size: ImageSize,
): PixelBox | undefined {
  const values = [box.x1, box.y1, box.x2, box.y2];
  if (!values.every(Number.isFinite)) return undefined;
  const clampX = (v: number) => Math.min(size.width, Math.max(0, v));
  const clampY = (v: number) => Math.min(size.height, Math.max(0, v));
  const left = Math.round(clampX(Math.min(box.x1, box.x2)));
  const right = Math.round(clampX(Math.max(box.x1, box.x2)));
  const top = Math.round(clampY(Math.min(box.y1, box.y2)));
  const bottom = Math.round(clampY(Math.max(box.y1, box.y2)));
  const width = right - left;
  const height = bottom - top;
  if (width < MIN_BOX_SIDE || height < MIN_BOX_SIDE) return undefined;
  return { x: left, y: top, width, height };
}

function normalizeItem(raw: unknown, size: ImageSize): CatalogSuggestion | null {
  const parsed = LenientItemSchema.safeParse(raw);
  if (!parsed.success) return null;
  const o = parsed.data;
  const name = o.name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
  if (!name) return null;
  return {
    name,
    category: o.category,
    kind: KINDS_FOR_CATEGORY[o.category].includes(o.kind) ? o.kind : undefined,
    color: o.color,
    pattern: o.pattern,
    warmth: o.warmth,
    formality: Math.min(5, Math.max(1, Math.round(o.formality))) as Formality,
    occasions: [...new Set(o.occasions)],
    rainFriendly: o.rainFriendly,
    box: normalizeBox(o.box, size),
  };
}

/**
 * Validates the model output item by item: one bad item is dropped instead
 * of discarding the whole photo. Returns an empty list when nothing usable
 * was found, so the caller can tell the user no garment was recognized.
 */
export function normalizeCatalogOutput(raw: unknown, size: ImageSize): CatalogSuggestion[] {
  if (typeof raw !== "object" || raw === null || !Array.isArray((raw as { items?: unknown }).items)) {
    return [];
  }
  return (raw as { items: unknown[] }).items
    .map((item) => normalizeItem(item, size))
    .filter((item): item is CatalogSuggestion => item !== null)
    .slice(0, MAX_ITEMS);
}

/** The item that best represents a single-garment photo: the largest box. */
export function mainItem(items: CatalogSuggestion[]): CatalogSuggestion | undefined {
  const area = (i: CatalogSuggestion) => (i.box ? i.box.width * i.box.height : 0);
  return [...items].sort((a, b) => area(b) - area(a))[0];
}
