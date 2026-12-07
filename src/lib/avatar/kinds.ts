import type { GarmentCategory, GarmentKind } from "@/types/wardrobe";

export const KINDS_BY_CATEGORY: Record<GarmentCategory, GarmentKind[]> = {
  top: ["tshirt", "shirt", "sweater"],
  bottom: ["pants", "jeans", "skirt", "shorts"],
  outerwear: ["jacket", "blazer", "coat", "raincoat"],
  footwear: ["sneakers", "boots", "loafers", "heels"],
  onePiece: ["dress"],
};

export const DEFAULT_KIND: Record<GarmentCategory, GarmentKind> = {
  top: "tshirt",
  bottom: "pants",
  outerwear: "jacket",
  footwear: "sneakers",
  onePiece: "dress",
};

/**
 * The kind to draw for a garment. Older garments may have no kind, and a
 * kind that does not belong to the category (edited data) falls back to the
 * category default so the drawing always matches the slot.
 */
export function resolveKind(category: GarmentCategory, kind: GarmentKind | undefined): GarmentKind {
  return kind && KINDS_BY_CATEGORY[category].includes(kind) ? kind : DEFAULT_KIND[category];
}
