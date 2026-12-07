import type { OutfitPieces } from "@/types/outfit";
import type { ColorId, Garment, GarmentKind, GarmentPattern } from "@/types/wardrobe";
import { resolveKind } from "./kinds";

export type AvatarSlot = keyof OutfitPieces;

export interface AvatarLayer {
  slot: AvatarSlot;
  garmentId: string;
  kind: GarmentKind;
  color: ColorId;
  pattern?: GarmentPattern;
}

/**
 * Drawing order, back to front: bottoms, shoes (boots go over trouser
 * hems), tops over the waistband, a dress, then the outer layer.
 */
const ORDER: AvatarSlot[] = ["bottom", "footwear", "top", "onePiece", "outerwear"];

export function avatarLayers(
  pieces: Partial<OutfitPieces> | null,
  { showOuterwear = true }: { showOuterwear?: boolean } = {},
): AvatarLayer[] {
  if (!pieces) return [];
  // A dress covers both halves; never draw a top or bottom under it.
  const hasDress = !!pieces.onePiece;
  return ORDER.flatMap((slot) => {
    const g: Garment | undefined = pieces[slot];
    if (!g) return [];
    if (hasDress && (slot === "top" || slot === "bottom")) return [];
    if (slot === "outerwear" && !showOuterwear) return [];
    return [{ slot, garmentId: g.id, kind: resolveKind(g.category, g.kind), color: g.color, pattern: g.pattern }];
  });
}

/**
 * Saved outfits keep a flat list of garments. Each category maps to the
 * slot of the same name; the first garment per category wins.
 */
export function piecesFromGarments(garments: Garment[]): Partial<OutfitPieces> {
  const pieces: Partial<OutfitPieces> = {};
  for (const g of garments) pieces[g.category] ??= g;
  return pieces;
}
