import type { OutfitPieces } from "@/types/outfit";
import { OCCASIONS, type Garment, type Occasion } from "@/types/wardrobe";
import type { AvatarSlot } from "./layers";

const SLOTS: AvatarSlot[] = ["top", "bottom", "onePiece", "outerwear", "footwear"];

/** Garment id per slot: what the avatar has on. */
export type WornSlots = Partial<Record<AvatarSlot, string>>;

/**
 * The outfit on the avatar, kept between visits. Stores ids only, so edits
 * to a garment (color, pattern) show up the next time it is drawn.
 */
export interface WornOutfit {
  slots: WornSlots;
  occasion: Occasion;
  /** Local calendar day it was put on, YYYY-MM-DD. */
  day: string;
  origin: "recommendation" | "manual";
}

export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function slotsFromPieces(pieces: Partial<OutfitPieces>): WornSlots {
  const slots: WornSlots = {};
  for (const slot of SLOTS) {
    const g = pieces[slot];
    if (g) slots[slot] = g.id;
  }
  return slots;
}

/** Same format as `outfitKey`: sorted garment ids joined with "+". */
export function wornKey(slots: WornSlots): string {
  return Object.values(slots)
    .filter((id): id is string => !!id)
    .sort()
    .join("+");
}

/**
 * Garments for each slot, read from the current wardrobe. Returns null when
 * nothing is worn or a garment was deleted since: a half-remembered outfit
 * would be misleading.
 */
export function resolveWorn(worn: WornOutfit | null, garments: Garment[]): Partial<OutfitPieces> | null {
  if (!worn) return null;
  const byId = new Map(garments.map((g) => [g.id, g]));
  const pieces: Partial<OutfitPieces> = {};
  let count = 0;
  for (const slot of SLOTS) {
    const id = worn.slots[slot];
    if (!id) continue;
    const g = byId.get(id);
    if (!g || g.category !== slot) return null;
    pieces[slot] = g;
    count++;
  }
  return count > 0 ? pieces : null;
}

/**
 * Puts a garment on in its category's slot. A dress replaces top and
 * bottom, and a top or bottom replaces a dress, so the avatar never wears
 * both. Picking the garment that is already on takes it off.
 */
export function toggleGarment(slots: WornSlots, garment: Garment): WornSlots {
  const slot = garment.category;
  if (slots[slot] === garment.id) {
    const next = { ...slots };
    delete next[slot];
    return next;
  }
  const next: WornSlots = { ...slots, [slot]: garment.id };
  if (slot === "onePiece") {
    delete next.top;
    delete next.bottom;
  }
  if (slot === "top" || slot === "bottom") delete next.onePiece;
  return next;
}

/** A wearable outfit: shoes, and either a one-piece or a top with a bottom. */
export function isCompleteOutfit(pieces: Partial<OutfitPieces> | null): pieces is OutfitPieces {
  if (!pieces?.footwear) return false;
  return !!pieces.onePiece || (!!pieces.top && !!pieces.bottom);
}

export function isWornOutfit(value: unknown): value is WornOutfit | null {
  if (value === null) return true;
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (!v.slots || typeof v.slots !== "object") return false;
  const slotsOk = Object.entries(v.slots as Record<string, unknown>).every(
    ([k, id]) => (SLOTS as string[]).includes(k) && typeof id === "string",
  );
  return (
    slotsOk &&
    typeof v.day === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
    (v.origin === "recommendation" || v.origin === "manual") &&
    (OCCASIONS as readonly unknown[]).includes(v.occasion)
  );
}
